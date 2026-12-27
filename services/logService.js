const logModel = require('../models/logModel');
const AppError = require('../utils/appError');
const {
  batasBulanLaluWIB,
  batasDuaBelasBulanLaluWIB,
  batasDuaPuluhEmpatBulanLaluWIB,
  sudahBerusiaDuaBelasBulan
} = require('../utils/waktu');
const { ambilTeks } = require('../utils/validasi');

const parseIdPositif = (nilai) => {
  const teks = ambilTeks(nilai);
  if (!/^\d+$/.test(teks)) {
    return null;
  }

  const angka = Number(teks);
  return angka > 0 ? angka : null;
};

const daftarLog = async (query = {}) => {
  const { bulan } = query;
  let batasWaktu = null;
  let batasMaksWaktu = null;

  if (bulan !== undefined && bulan !== '') {
    const teksBulan = typeof bulan === 'string' ? bulan.trim() : '';
    if (teksBulan === 'lebih_12') {
      batasMaksWaktu = batasDuaBelasBulanLaluWIB();
    } else {
      const angkaBulan = /^\d+$/.test(teksBulan) ? Number(teksBulan) : 0;
      if (angkaBulan < 1 || angkaBulan > 12) {
        throw new AppError(400, 'Data tidak valid', {
          bulan: 'Parameter bulan harus berupa angka 1 sampai 12 atau lebih_12'
        });
      }

      batasWaktu = batasBulanLaluWIB(angkaBulan);
    }
  }

  const daftar = await logModel.daftarLog({
    batasWaktu,
    batasMaksWaktu,
    q: ambilTeks(query.q)
  });

  return daftar.map((item) => ({
    ...item,
    boleh_hapus: sudahBerusiaDuaBelasBulan(item.waktu_kirim)
  }));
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

  if (!sudahBerusiaDuaBelasBulan(logAda.waktu_kirim)) {
    throw new AppError(422, 'Log berusia kurang dari 12 bulan tidak dapat dihapus');
  }

  await logModel.hapusById(idLog);
};

const hapusLogLamaOtomatis = async () => {
  const batasWaktu = batasDuaPuluhEmpatBulanLaluWIB();
  const jumlahTerhapus = await logModel.hapusLogSebelum(batasWaktu);
  return { batasWaktu, jumlahTerhapus };
};

module.exports = {
  daftarLog,
  hapusLog,
  hapusLogLamaOtomatis
};
