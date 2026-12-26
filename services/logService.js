const personModel = require('../models/personModel');
const logModel = require('../models/logModel');
const AppError = require('../utils/appError');
const {
  batasBulanLaluWIB,
  batasDuaPuluhEmpatBulanLaluWIB,
  sudahBerusiaDuaBelasBulan
} = require('../utils/waktu');
const {
  ambilTeks,
  validasiUname,
  validasiWaktuKirim,
  validasiKeterangan,
  validasiAtauLempar
} = require('../utils/validasi');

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

  if (bulan !== undefined && bulan !== '') {
    const teksBulan = typeof bulan === 'string' ? bulan.trim() : '';
    const angkaBulan = /^\d+$/.test(teksBulan) ? Number(teksBulan) : 0;
    if (angkaBulan < 1 || angkaBulan > 24) {
      throw new AppError(400, 'Data tidak valid', {
        bulan: 'Parameter bulan harus berupa angka antara 1 sampai 24'
      });
    }

    batasWaktu = batasBulanLaluWIB(angkaBulan);
  }

  return logModel.daftarLog({ batasWaktu, q: ambilTeks(query.q) });
};

const tambahLog = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const waktuKirim = ambilTeks(tubuh.waktu_kirim);
  const hasilKet = validasiKeterangan(tubuh.keterangan);

  validasiAtauLempar({
    uname: validasiUname(uname),
    waktu_kirim: validasiWaktuKirim(waktuKirim),
    keterangan: hasilKet.pesan
  });

  const anggota = await personModel.cariPenerimaByUname(uname);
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
    personId: anggota.person_id,
    waktuKirim,
    keterangan: hasilKet.nilai
  });

  return {
    id_log: idLog,
    person_id: anggota.person_id,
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
    person_id: logAda.person_id,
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
  tambahLog,
  ubahLog,
  hapusLog,
  hapusLogLamaOtomatis
};
