const asistenModel = require('../models/asistenModel');
const logModel = require('../models/logModel');
const AppError = require('../utils/appError');
const {
  waktuSekarangWIB,
  batasTigaBulanLaluWIB,
  sudahBerusiaTigaBulan
} = require('../utils/waktu');
const {
  ambilTeks,
  validasiUname,
  validasiWaktuKirim,
  validasiKeterangan,
  kumpulkanKesalahan
} = require('../utils/validasi');

const parseIdPositif = (nilai) => {
  const teks = ambilTeks(nilai);
  if (!/^\d+$/.test(teks)) {
    return null;
  }

  const angka = Number(teks);
  return angka > 0 ? angka : null;
};

const hitungBatasBulanLaluWIB = (jumlahBulan) => {
  if (jumlahBulan === 3) {
    return batasTigaBulanLaluWIB();
  }

  const sekarang = waktuSekarangWIB();
  const tahunSekarang = Number(sekarang.slice(0, 4));
  const bulanSekarang = Number(sekarang.slice(5, 7)) - 1;
  const tanggalSekarang = Number(sekarang.slice(8, 10));
  const waktuTeks = sekarang.slice(11);

  const totalBulan = tahunSekarang * 12 + bulanSekarang - jumlahBulan;
  const tahun = Math.floor(totalBulan / 12);
  const bulanIndex = ((totalBulan % 12) + 12) % 12;

  const hariTerakhir = new Date(Date.UTC(tahun, bulanIndex + 1, 0)).getUTCDate();
  const tanggal = Math.min(tanggalSekarang, hariTerakhir);

  const bulanTeks = String(bulanIndex + 1).padStart(2, '0');
  const tanggalTeks = String(tanggal).padStart(2, '0');
  return `${tahun}-${bulanTeks}-${tanggalTeks} ${waktuTeks}`;
};

const daftarLog = async (query = {}) => {
  const { bulan } = query;
  let batasWaktu = null;

  if (bulan !== undefined && bulan !== '') {
    const teksBulan = typeof bulan === 'string' ? bulan.trim() : '';
    if (!['1', '2', '3'].includes(teksBulan)) {
      throw new AppError(400, 'Data tidak valid', {
        bulan: 'Parameter bulan harus bernilai 1, 2, atau 3'
      });
    }

    batasWaktu = hitungBatasBulanLaluWIB(Number(teksBulan));
  }

  const q = ambilTeks(query.q);
  return logModel.daftarLog({ batasWaktu, q });
};

const tambahLog = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const waktuKirim = ambilTeks(tubuh.waktu_kirim);
  const hasilKet = validasiKeterangan(tubuh.keterangan);

  const hasilValidasi = kumpulkanKesalahan({
    uname: validasiUname(uname),
    waktu_kirim: validasiWaktuKirim(waktuKirim),
    keterangan: hasilKet.pesan
  });

  if (!hasilValidasi.valid) {
    throw new AppError(400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const anggota = await asistenModel.cariAnggotaByUname(uname);
  if (!anggota) {
    throw new AppError(400, 'Data tidak valid', {
      uname: 'Uname bukan Asisten atau Instruktur yang terdaftar'
    });
  }

  if (anggota.status !== 'Aktif') {
    throw new AppError(400, 'Data tidak valid', {
      uname: 'Akun Asisten atau Instruktur tidak aktif'
    });
  }

  const idLog = await logModel.tambahLog({
    uname: anggota.uname,
    waktuKirim,
    keterangan: hasilKet.nilai
  });

  return {
    id_log: idLog,
    uname: anggota.uname,
    nama: anggota.nama,
    waktu_kirim: waktuKirim,
    keterangan: hasilKet.nilai
  };
};

const ubahLog = async (idInput, tubuh = {}) => {
  const idLog = parseIdPositif(idInput);
  if (!idLog) {
    throw new AppError(404, 'Log broadcast tidak ditemukan');
  }

  const logAda = await logModel.cariDetailById(idLog);
  if (!logAda) {
    throw new AppError(404, 'Log broadcast tidak ditemukan');
  }

  const hasilKet = validasiKeterangan(tubuh.keterangan);
  if (hasilKet.pesan) {
    throw new AppError(400, 'Data tidak valid', {
      keterangan: hasilKet.pesan
    });
  }

  await logModel.ubahKeterangan(idLog, hasilKet.nilai);

  return {
    id_log: logAda.id_log,
    uname: logAda.uname,
    nama: logAda.nama,
    waktu_kirim: logAda.waktu_kirim,
    keterangan: hasilKet.nilai
  };
};

const hapusLog = async (idInput) => {
  const idLog = parseIdPositif(idInput);
  if (!idLog) {
    throw new AppError(404, 'Log broadcast tidak ditemukan');
  }

  const logAda = await logModel.cariById(idLog);
  if (!logAda) {
    throw new AppError(404, 'Log broadcast tidak ditemukan');
  }

  if (sudahBerusiaTigaBulan(logAda.waktu_kirim)) {
    throw new AppError(422, 'Log berusia 3 bulan atau lebih tidak dapat dihapus');
  }

  await logModel.hapusById(idLog);
};

const hapusLogLamaOtomatis = async () => {
  const batasWaktu = batasTigaBulanLaluWIB();
  const jumlahTerhapus = await logModel.hapusLogSebelum(batasWaktu);
  return { batasWaktu, jumlahTerhapus };
};

module.exports = {
  daftarLog,
  tambahLog,
  ubahLog,
  hapusLog,
  hapusLogLamaOtomatis
};
