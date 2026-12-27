const { denganTransaksi } = require('../config/db');
const logModel = require('../models/logModel');
const AppError = require('../utils/appError');
const {
  batasBulanLaluWIB,
  batasDuaBelasBulanLaluWIB,
  batasDuaPuluhEmpatBulanLaluWIB,
  sudahBerusiaDuaBelasBulan
} = require('../utils/waktu');
const { ambilTeks } = require('../utils/validasi');

const MAKS_HAPUS_BANYAK = 500;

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

const hapusBanyakLog = async (tubuh = {}) => {
  const mentah = tubuh.id_log;
  if (!Array.isArray(mentah) || mentah.length === 0) {
    throw new AppError(400, 'Data tidak valid', {
      id_log: 'Pilih minimal satu log yang valid untuk dihapus'
    });
  }

  const daftarId = [];
  for (const item of mentah) {
    const idLog = parseIdPositif(String(item));
    if (!idLog) {
      throw new AppError(400, 'Data tidak valid', {
        id_log: 'Pilih minimal satu log yang valid untuk dihapus'
      });
    }
    daftarId.push(idLog);
  }

  const daftarIdUnik = [...new Set(daftarId)];
  if (daftarIdUnik.length > MAKS_HAPUS_BANYAK) {
    throw new AppError(400, 'Data tidak valid', {
      id_log: `Maksimal ${MAKS_HAPUS_BANYAK} log dapat dihapus dalam satu permintaan`
    });
  }

  return denganTransaksi(async (koneksi) => {
    const daftarAda = await logModel.daftarByIds(daftarIdUnik, koneksi);
    if (daftarAda.length === 0) {
      throw new AppError(404, 'Log broadcast tidak ditemukan');
    }

    const adaBelumSetahun = daftarAda.some(
      (item) => !sudahBerusiaDuaBelasBulan(item.waktu_kirim)
    );
    if (adaBelumSetahun) {
      throw new AppError(
        422,
        'Terdapat log berusia kurang dari 12 bulan yang tidak dapat dihapus'
      );
    }

    const jumlahTerhapus = await logModel.hapusByIds(
      daftarAda.map((item) => item.id_log),
      koneksi
    );

    return { jumlah_terhapus: jumlahTerhapus };
  });
};

const hapusLogLamaOtomatis = async () => {
  const batasWaktu = batasDuaPuluhEmpatBulanLaluWIB();
  const jumlahTerhapus = await logModel.hapusLogSebelum(batasWaktu);
  return { batasWaktu, jumlahTerhapus };
};

module.exports = {
  daftarLog,
  hapusLog,
  hapusBanyakLog,
  hapusLogLamaOtomatis
};
