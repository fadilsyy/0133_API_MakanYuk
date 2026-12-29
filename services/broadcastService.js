const { fcmTersedia, ambilMessaging } = require('../config/firebase');
const personModel = require('../models/personModel');
const periodeModel = require('../models/periodeModel');
const perangkatModel = require('../models/perangkatModel');
const logModel = require('../models/logModel');
const AppError = require('../utils/appError');
const { ambilTeks } = require('../utils/validasi');
const {
  ambilJendelaQrAktifWIB,
  formatWaktuWIB,
  msMenujuBatasSelesaiQrWIB,
  parseWaktuWIB,
  waktuSekarangWIB
} = require('../utils/waktu');

const DEFAULT_INTERVAL_MS = 60 * 60 * 1000;
const BATAS_BATCH_FCM = 500;
const POLA_FCM_TOKEN = /^[A-Za-z0-9:_-]{20,255}$/;
const KODE_TOKEN_MATI = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token'
]);

let sesiAktif = null;

const ambilIntervalMs = () => {
  const nilai = Number(process.env.BROADCAST_INTERVAL_MS);
  return Number.isFinite(nilai) && nilai >= 5000 ? nilai : DEFAULT_INTERVAL_MS;
};

const validasiFcmToken = (nilai) => {
  const token = ambilTeks(nilai);
  if (!POLA_FCM_TOKEN.test(token)) {
    throw new AppError(400, 'Data tidak valid', {
      fcm_token: 'Format token perangkat tidak valid'
    });
  }

  return token;
};

const hentikanSesiBroadcast = () => {
  if (!sesiAktif) return;
  if (sesiAktif.timerInterval) clearInterval(sesiAktif.timerInterval);
  if (sesiAktif.timerBatasAkhir) clearTimeout(sesiAktif.timerBatasAkhir);
  sesiAktif = null;
};

const sinkronkanSesiDenganJendela = (jendela) => {
  if (sesiAktif && (!jendela || sesiAktif.tanggal !== jendela.tanggal)) {
    hentikanSesiBroadcast();
  }
};

const hitungJadwalBerikutnya = (waktuSekarangTeks, intervalMs, sisaMs) => {
  if (intervalMs >= sisaMs) return null;
  const acuan = parseWaktuWIB(waktuSekarangTeks);
  if (!acuan) return null;
  return formatWaktuWIB(new Date(acuan.getTime() + intervalMs));
};

const daftarPerangkat = async (uname, tubuh = {}) => {
  const fcmToken = validasiFcmToken(tubuh.fcm_token);
  const penerima = await personModel.cariPenerimaByUname(uname);
  if (!penerima || penerima.status !== 'Aktif') {
    throw new AppError(403, 'Akun Asisten atau Instruktur tidak aktif atau tidak terdaftar');
  }

  await perangkatModel.simpanToken({ fcmToken, personId: penerima.person_id });
};

const hapusPerangkat = async (uname, tubuh = {}) => {
  const fcmToken = validasiFcmToken(tubuh.fcm_token);
  const penerima = await personModel.cariPenerimaByUname(uname);
  if (!penerima) return;

  await perangkatModel.hapusTokenMilik({ fcmToken, personId: penerima.person_id });
};

const eksekusiPutaran = async (jendela, periodeId, nomorPutaran) => {
  const target = await perangkatModel.daftarTargetBroadcast({
    hari: jendela.hari,
    tanggal: jendela.tanggal,
    periodeId
  });
  if (target.length === 0) {
    return { totalTarget: 0, jumlahTerkirim: 0 };
  }

  const pasangan = [];
  for (const orang of target) {
    for (const token of orang.tokens) {
      pasangan.push({ token, personId: orang.person_id });
    }
  }
  if (pasangan.length === 0) {
    return { totalTarget: target.length, jumlahTerkirim: 0 };
  }

  const messaging = ambilMessaging();
  const personBerhasil = new Set();
  const tokenMati = [];

  for (let i = 0; i < pasangan.length; i += BATAS_BATCH_FCM) {
    const batch = pasangan.slice(i, i + BATAS_BATCH_FCM);
    const hasil = await messaging.sendEachForMulticast({
      tokens: batch.map((item) => item.token),
      notification: {
        title: 'Makan Siang Sudah Tersedia',
        body: 'Makan siang sudah tersedia. Silakan scan QR harian untuk mengambil jatah Anda.'
      },
      data: {
        tipe: 'broadcast_makan_siang',
        tanggal: jendela.tanggal,
        putaran: String(nomorPutaran)
      },
      android: {
        priority: 'high',
        notification: { channelId: 'makan_siang' }
      }
    });

    hasil.responses.forEach((resp, idx) => {
      if (resp.success) {
        personBerhasil.add(batch[idx].personId);
      } else if (resp.error && KODE_TOKEN_MATI.has(resp.error.code)) {
        tokenMati.push(batch[idx].token);
      }
    });
  }

  if (tokenMati.length > 0) {
    await perangkatModel.hapusBanyakToken(tokenMati).catch((err) => {
      console.warn('[broadcast] Gagal menghapus token FCM mati:', err.message);
    });
  }

  const waktuKirim = waktuSekarangWIB();
  const keterangan = `Broadcast makan siang (pengiriman #${nomorPutaran})`;
  for (const personId of personBerhasil) {
    await logModel.tambahLog({ personId, waktuKirim, keterangan });
  }

  return { totalTarget: target.length, jumlahTerkirim: personBerhasil.size };
};

const ambilStatusBroadcast = async () => {
  const jendela = ambilJendelaQrAktifWIB();
  sinkronkanSesiDenganJendela(jendela);

  const periodeAktif = await periodeModel.ambilPeriodeAktif();
  let sisaPenerima = 0;
  let penerimaPunyaPerangkat = 0;

  if (jendela && periodeAktif) {
    const target = await perangkatModel.daftarTargetBroadcast({
      hari: jendela.hari,
      tanggal: jendela.tanggal,
      periodeId: periodeAktif.periode_id
    });
    sisaPenerima = target.length;
    penerimaPunyaPerangkat = target.filter((item) => item.tokens.length > 0).length;
    if (sesiAktif && sisaPenerima === 0) {
      hentikanSesiBroadcast();
    }
  }

  return {
    aktif: Boolean(sesiAktif),
    fcm_tersedia: fcmTersedia(),
    dalam_jam_operasional: Boolean(jendela),
    tanggal: jendela ? jendela.tanggal : null,
    hari: jendela ? jendela.hari : null,
    berlaku_hingga: jendela ? jendela.berlaku_hingga : null,
    dimulai_pada: sesiAktif ? sesiAktif.dimulaiPada : null,
    terakhir_kirim: sesiAktif ? sesiAktif.terakhirKirim : null,
    putaran: sesiAktif ? sesiAktif.putaran : 0,
    jadwal_berikutnya: sesiAktif ? sesiAktif.jadwalBerikutnya : null,
    sisa_penerima: sisaPenerima,
    penerima_punya_perangkat: penerimaPunyaPerangkat
  };
};

const kirimBroadcast = async () => {
  if (!fcmTersedia()) {
    throw new AppError(503, 'Layanan notifikasi Firebase belum dikonfigurasi');
  }

  const jendela = ambilJendelaQrAktifWIB();
  sinkronkanSesiDenganJendela(jendela);

  if (!jendela) {
    throw new AppError(
      422,
      'Broadcast hanya dapat dikirim pukul 07.00–19.00 WIB pada hari Senin sampai Sabtu'
    );
  }

  if (sesiAktif) {
    throw new AppError(409, 'Broadcast makan siang hari ini sudah berjalan');
  }

  const periodeAktif = await periodeModel.ambilPeriodeAktif();
  if (!periodeAktif) {
    throw new AppError(422, 'Periode akademik aktif belum tersedia');
  }

  const hasilPutaran = await eksekusiPutaran(jendela, periodeAktif.periode_id, 1);
  if (hasilPutaran.totalTarget === 0) {
    throw new AppError(
      422,
      'Tidak ada Asisten atau Instruktur yang belum mengambil makan siang hari ini'
    );
  }

  const intervalMs = ambilIntervalMs();
  const sisaMs = msMenujuBatasSelesaiQrWIB();
  const sekarang = waktuSekarangWIB();

  const sesi = {
    tanggal: jendela.tanggal,
    hari: jendela.hari,
    periodeId: periodeAktif.periode_id,
    dimulaiPada: sekarang,
    terakhirKirim: sekarang,
    putaran: 1,
    jadwalBerikutnya: hitungJadwalBerikutnya(sekarang, intervalMs, sisaMs),
    timerInterval: null,
    timerBatasAkhir: null
  };

  if (sisaMs > 0 && intervalMs < sisaMs) {
    sesi.timerInterval = setInterval(async () => {
      try {
        const jendelaKini = ambilJendelaQrAktifWIB();
        if (!jendelaKini || jendelaKini.tanggal !== sesi.tanggal || !fcmTersedia()) {
          hentikanSesiBroadcast();
          return;
        }

        const periodeKini = await periodeModel.ambilPeriodeAktif();
        if (!periodeKini) {
          hentikanSesiBroadcast();
          return;
        }

        const putaranBaru = sesi.putaran + 1;
        const hasil = await eksekusiPutaran(jendelaKini, periodeKini.periode_id, putaranBaru);
        if (hasil.totalTarget === 0) {
          hentikanSesiBroadcast();
          return;
        }

        const waktuTick = waktuSekarangWIB();
        sesi.putaran = putaranBaru;
        sesi.terakhirKirim = waktuTick;
        sesi.jadwalBerikutnya = hitungJadwalBerikutnya(
          waktuTick,
          intervalMs,
          msMenujuBatasSelesaiQrWIB()
        );
      } catch (err) {
        console.error('[broadcast] Gagal mengirim pengingat berkala:', err.message);
      }
    }, intervalMs);
  }

  if (sisaMs > 0) {
    sesi.timerBatasAkhir = setTimeout(() => {
      hentikanSesiBroadcast();
    }, sisaMs);
  }

  sesiAktif = sesi;

  const status = await ambilStatusBroadcast();
  return {
    ...status,
    jumlah_terkirim: hasilPutaran.jumlahTerkirim
  };
};

module.exports = {
  daftarPerangkat,
  hapusPerangkat,
  ambilStatusBroadcast,
  kirimBroadcast,
  hentikanSesiBroadcast
};
