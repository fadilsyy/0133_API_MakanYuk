const crypto = require('crypto');

const { denganTransaksi } = require('../config/db');
const personModel = require('../models/personModel');
const periodeModel = require('../models/periodeModel');
const jadwalModel = require('../models/jadwalModel');
const pengambilanModel = require('../models/pengambilanModel');
const AppError = require('../utils/appError');
const { ambilTeks } = require('../utils/validasi');
const { ambilJendelaQrAktifWIB, waktuSekarangWIB } = require('../utils/waktu');

const AWALAN_QR = 'MYK';
const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const POLA_HMAC_HEX = /^[a-f0-9]{64}$/i;

const ambilRahasiaHmac = () => {
  const rahasia = process.env.QR_HMAC_SECRET;
  if (!rahasia || String(rahasia).trim() === '') {
    throw new AppError(500, 'Konfigurasi QR server belum lengkap');
  }

  return String(rahasia);
};

const buatTandaTangan = (tanggal) => {
  return crypto
    .createHmac('sha256', ambilRahasiaHmac())
    .update(tanggal)
    .digest('hex');
};

const buatKodeQr = (tanggal) => {
  return `${AWALAN_QR}|${tanggal}|${buatTandaTangan(tanggal)}`;
};

const verifikasiKodeQr = (kodeQrInput, tanggalAktif) => {
  if (typeof kodeQrInput !== 'string') {
    return false;
  }

  const bersih = kodeQrInput.trim();
  if (!bersih || bersih.length > 255) {
    return false;
  }

  const bagian = bersih.split('|');
  if (bagian.length !== 3) {
    return false;
  }

  const [awalan, tanggal, tandaTangan] = bagian;
  if (
    awalan !== AWALAN_QR ||
    !POLA_TANGGAL.test(tanggal) ||
    !POLA_HMAC_HEX.test(tandaTangan) ||
    tanggal !== tanggalAktif
  ) {
    return false;
  }

  const bufMasuk = Buffer.from(tandaTangan.toLowerCase(), 'hex');
  const bufBenar = Buffer.from(buatTandaTangan(tanggal), 'hex');
  if (bufMasuk.length !== bufBenar.length) {
    return false;
  }

  return crypto.timingSafeEqual(bufMasuk, bufBenar);
};

const ambilQrHarian = async (referensi = new Date()) => {
  const jendela = ambilJendelaQrAktifWIB(referensi);
  if (!jendela) {
    throw new AppError(404, 'Tidak ada QR aktif hari ini');
  }

  const periodeAktif = await periodeModel.ambilPeriodeAktif();
  const jumlahMakanSiang = periodeAktif
    ? await jadwalModel.hitungRingkasanHariIni({
        hari: jendela.hari,
        periodeId: periodeAktif.periode_id
      })
    : 0;

  return {
    kode_qr: buatKodeQr(jendela.tanggal),
    tanggal: jendela.tanggal,
    hari: jendela.hari,
    dibuat_pada: jendela.dibuat_pada,
    berlaku_hingga: jendela.berlaku_hingga,
    jumlah_makan_siang: jumlahMakanSiang
  };
};

const scanQr = async (uname, tubuh = {}) => {
  const kodeQr = ambilTeks(tubuh.kode_qr);
  const jendela = ambilJendelaQrAktifWIB();

  if (!jendela || !verifikasiKodeQr(kodeQr, jendela.tanggal)) {
    throw new AppError(400, 'QR tidak valid');
  }

  const [anggota, periodeAktif] = await Promise.all([
    personModel.cariPenerimaByUname(uname),
    periodeModel.ambilPeriodeAktif()
  ]);

  if (!anggota || anggota.status !== 'Aktif') {
    throw new AppError(
      403,
      'Akun Asisten atau Instruktur tidak aktif atau tidak terdaftar'
    );
  }

  if (!periodeAktif) {
    throw new AppError(422, 'Periode akademik aktif belum tersedia');
  }

  const daftarHari = await jadwalModel.daftarHariMengajar(
    anggota.person_id,
    periodeAktif.periode_id
  );
  if (!daftarHari.includes(jendela.hari)) {
    throw new AppError(403, 'Hari ini bukan jadwal Anda');
  }

  const waktuAmbil = waktuSekarangWIB().slice(11, 19);
  let pengambilanId;

  try {
    await denganTransaksi(async (koneksi) => {
      const sudahMengambil = await pengambilanModel.sudahMengambilPadaTanggal(
        anggota.person_id,
        jendela.tanggal,
        koneksi
      );
      if (sudahMengambil) {
        throw new AppError(409, 'Anda sudah mengambil makan siang hari ini');
      }

      const nomorBaru = await pengambilanModel.ambilNomorIdBerikutnya(koneksi);
      if (nomorBaru > 999) {
        throw new AppError(422, 'Kapasitas pengambilan_id sudah penuh');
      }

      pengambilanId = `PG-${String(nomorBaru).padStart(3, '0')}`;
      await pengambilanModel.catatPengambilan(
        {
          pengambilanId,
          personId: anggota.person_id,
          periodeId: periodeAktif.periode_id,
          tanggal: jendela.tanggal,
          waktuAmbil
        },
        koneksi
      );
    });
  } catch (err) {
    if (
      err &&
      (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) &&
      String(err.message || '').includes('uq_pengambilan_person_tanggal')
    ) {
      throw new AppError(409, 'Anda sudah mengambil makan siang hari ini');
    }

    throw err;
  }

  return {
    pengambilan_id: pengambilanId,
    tanggal: jendela.tanggal,
    hari: jendela.hari,
    waktu_ambil: waktuAmbil,
    sudah_mengambil: true
  };
};

module.exports = {
  ambilQrHarian,
  scanQr
};
