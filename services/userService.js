const bcrypt = require('bcryptjs');

const pool = require('../config/db');
const akunModel = require('../models/akunModel');
const adminModel = require('../models/adminModel');
const asistenModel = require('../models/asistenModel');
const periodeModel = require('../models/periodeModel');
const jadwalModel = require('../models/jadwalModel');
const pengambilanModel = require('../models/pengambilanModel');
const logModel = require('../models/logModel');
const AppError = require('../utils/appError');
const { KONFIGURASI_ANGGOTA, petakanPeranPublik } = require('../utils/peran');
const { namaHariWIB, tanggalHariIniWIB } = require('../utils/waktu');
const {
  ambilTeks,
  ambilPassword,
  wajibIsi,
  validasiUname,
  validasiPassword,
  validasiNama,
  validasiNoTlpn,
  validasiAlamat,
  validasiIdTele,
  validasiStatus,
  kumpulkanKesalahan
} = require('../utils/validasi');

const daftarAdmin = async (qInput) => {
  const q = ambilTeks(qInput);
  return adminModel.daftarAdmin(q);
};

const tambahAdmin = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const password = ambilPassword(tubuh.password);
  const namaAdmin = ambilTeks(tubuh.nama_admin);
  const noTlpn = ambilTeks(tubuh.no_tlpn);
  const alamat = ambilTeks(tubuh.alamat);

  const hasilValidasi = kumpulkanKesalahan({
    uname: validasiUname(uname),
    password: validasiPassword(password),
    nama_admin: validasiNama(namaAdmin, 'Nama admin'),
    no_tlpn: validasiNoTlpn(noTlpn),
    alamat: validasiAlamat(alamat)
  });

  if (!hasilValidasi.valid) {
    throw new AppError(400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const [akunAda, teleponAda] = await Promise.all([
    akunModel.cekUnameAda(uname),
    adminModel.cekNoTlpnAda(noTlpn)
  ]);

  const kesalahanDuplikat = {};
  if (akunAda) {
    kesalahanDuplikat.uname = 'Uname sudah digunakan';
  }
  if (teleponAda) {
    kesalahanDuplikat.no_tlpn = 'Nomor telepon sudah digunakan';
  }

  if (Object.keys(kesalahanDuplikat).length > 0) {
    throw new AppError(409, 'Data sudah digunakan', kesalahanDuplikat);
  }

  const hashPassword = await bcrypt.hash(password, 10);
  const koneksi = await pool.getConnection();

  try {
    await koneksi.beginTransaction();
    await akunModel.tambahAkun(uname, hashPassword, koneksi);
    await adminModel.tambahAdmin(
      { uname, namaAdmin, noTlpn, alamat, peran: 'Admin' },
      koneksi
    );
    await koneksi.commit();
  } catch (err) {
    await koneksi.rollback();

    if (err.code === 'ER_DUP_ENTRY') {
      const konflik = err.message.includes('uq_admin_no_tlpn')
        ? { no_tlpn: 'Nomor telepon sudah digunakan' }
        : { uname: 'Uname sudah digunakan' };
      throw new AppError(409, 'Data sudah digunakan', konflik);
    }

    throw err;
  } finally {
    koneksi.release();
  }

  return {
    uname,
    nama_admin: namaAdmin,
    no_tlpn: noTlpn,
    alamat,
    peran: 'Admin'
  };
};

const ubahAdmin = async (unameInput, tubuh = {}) => {
  const unameParam = ambilTeks(unameInput);
  const adminAda = await adminModel.cariAdminByUname(unameParam);

  if (!adminAda) {
    throw new AppError(404, 'Admin tidak ditemukan');
  }

  const unameAsli = adminAda.uname;
  const namaAdmin = ambilTeks(tubuh.nama_admin);
  const noTlpn = ambilTeks(tubuh.no_tlpn);
  const alamat = ambilTeks(tubuh.alamat);

  const hasilValidasi = kumpulkanKesalahan({
    nama_admin: validasiNama(namaAdmin, 'Nama admin'),
    no_tlpn: validasiNoTlpn(noTlpn),
    alamat: validasiAlamat(alamat)
  });

  if (!hasilValidasi.valid) {
    throw new AppError(400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const teleponBentrok = await adminModel.cekNoTlpnAda(noTlpn, unameAsli);
  if (teleponBentrok) {
    throw new AppError(409, 'Data sudah digunakan', {
      no_tlpn: 'Nomor telepon sudah digunakan'
    });
  }

  try {
    await adminModel.ubahAdmin(unameAsli, { namaAdmin, noTlpn, alamat });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'Data sudah digunakan', {
        no_tlpn: 'Nomor telepon sudah digunakan'
      });
    }

    throw err;
  }

  return {
    uname: unameAsli,
    nama_admin: namaAdmin,
    no_tlpn: noTlpn,
    alamat,
    peran: 'Admin'
  };
};

const hapusAdmin = async (unameInput) => {
  const unameParam = ambilTeks(unameInput);
  const koneksi = await pool.getConnection();

  try {
    await koneksi.beginTransaction();

    const adminAda = await adminModel.cariAdminByUname(unameParam, koneksi);
    if (!adminAda) {
      await koneksi.rollback();
      throw new AppError(404, 'Admin tidak ditemukan');
    }

    const unameAsli = adminAda.uname;
    await akunModel.hapusPerangkatByUname(unameAsli, koneksi);
    await logModel.hapusByUname(unameAsli, koneksi);
    await adminModel.hapusAdmin(unameAsli, koneksi);
    await akunModel.hapusAkun(unameAsli, koneksi);

    await koneksi.commit();
  } catch (err) {
    await koneksi.rollback();
    throw err;
  } finally {
    koneksi.release();
  }
};

const ambilKonfigurasi = (jenis) => {
  return KONFIGURASI_ANGGOTA[jenis];
};

const daftarAnggota = async (jenis, qInput) => {
  const { peranDb } = ambilKonfigurasi(jenis);
  const q = ambilTeks(qInput);
  return asistenModel.daftarByPeran(peranDb, q);
};

const tambahAnggota = async (jenis, tubuh = {}) => {
  const { peranDb } = ambilKonfigurasi(jenis);
  const uname = ambilTeks(tubuh.uname);
  const password = ambilPassword(tubuh.password);
  const nama = ambilTeks(tubuh.nama);
  const idTele = ambilTeks(tubuh.id_tele);

  const hasilValidasi = kumpulkanKesalahan({
    uname: validasiUname(uname),
    password: validasiPassword(password),
    nama: validasiNama(nama),
    id_tele: validasiIdTele(idTele)
  });

  if (!hasilValidasi.valid) {
    throw new AppError(400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const [akunAda, teleAda] = await Promise.all([
    akunModel.cekUnameAda(uname),
    asistenModel.cekIdTeleAda(idTele)
  ]);

  const kesalahanDuplikat = {};
  if (akunAda) {
    kesalahanDuplikat.uname = 'Uname sudah digunakan';
  }
  if (teleAda) {
    kesalahanDuplikat.id_tele = 'ID Telegram sudah digunakan';
  }

  if (Object.keys(kesalahanDuplikat).length > 0) {
    throw new AppError(409, 'Data sudah digunakan', kesalahanDuplikat);
  }

  const hashPassword = await bcrypt.hash(password, 10);
  const koneksi = await pool.getConnection();

  try {
    await koneksi.beginTransaction();
    await akunModel.tambahAkun(uname, hashPassword, koneksi);
    await asistenModel.tambahAnggota(
      { uname, nama, idTele, peranDb, status: 'Aktif' },
      koneksi
    );
    await koneksi.commit();
  } catch (err) {
    await koneksi.rollback();

    if (err.code === 'ER_DUP_ENTRY') {
      const konflik = err.message.includes('id_tele')
        ? { id_tele: 'ID Telegram sudah digunakan' }
        : { uname: 'Uname sudah digunakan' };
      throw new AppError(409, 'Data sudah digunakan', konflik);
    }

    throw err;
  } finally {
    koneksi.release();
  }

  return {
    uname,
    nama,
    id_tele: idTele,
    status: 'Aktif'
  };
};

const ubahAnggota = async (jenis, unameInput, tubuh = {}) => {
  const { peranDb, label } = ambilKonfigurasi(jenis);
  const unameParam = ambilTeks(unameInput);
  const anggotaAda = await asistenModel.cariByUnameDanPeran(unameParam, peranDb);

  if (!anggotaAda) {
    throw new AppError(404, `${label} tidak ditemukan`);
  }

  const unameAsli = anggotaAda.uname;
  const nama = ambilTeks(tubuh.nama);
  const idTele = ambilTeks(tubuh.id_tele);
  const statusInput =
    tubuh.status !== undefined && tubuh.status !== null
      ? ambilTeks(tubuh.status)
      : '';

  const hasilValidasi = kumpulkanKesalahan({
    nama: validasiNama(nama),
    id_tele: validasiIdTele(idTele),
    status:
      tubuh.status !== undefined && tubuh.status !== null && statusInput === ''
        ? 'Status harus bernilai Aktif atau Nonaktif'
        : validasiStatus(statusInput)
  });

  if (!hasilValidasi.valid) {
    throw new AppError(400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const statusFinal = statusInput || anggotaAda.status;
  const teleBentrok = await asistenModel.cekIdTeleAda(idTele, unameAsli);

  if (teleBentrok) {
    throw new AppError(409, 'Data sudah digunakan', {
      id_tele: 'ID Telegram sudah digunakan'
    });
  }

  try {
    await asistenModel.ubahAnggota(unameAsli, peranDb, {
      nama,
      idTele,
      status: statusFinal
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'Data sudah digunakan', {
        id_tele: 'ID Telegram sudah digunakan'
      });
    }

    throw err;
  }

  return {
    uname: unameAsli,
    nama,
    id_tele: idTele,
    status: statusFinal
  };
};

const hapusAnggota = async (jenis, unameInput) => {
  const { peranDb, label } = ambilKonfigurasi(jenis);
  const unameParam = ambilTeks(unameInput);
  const koneksi = await pool.getConnection();

  try {
    await koneksi.beginTransaction();

    const anggotaAda = await asistenModel.cariByUnameDanPeran(
      unameParam,
      peranDb,
      koneksi
    );
    if (!anggotaAda) {
      await koneksi.rollback();
      throw new AppError(404, `${label} tidak ditemukan`);
    }

    const unameAsli = anggotaAda.uname;
    const jumlahPeriode = await jadwalModel.hitungJumlahPeriode(unameAsli, koneksi);

    if (jumlahPeriode >= 2) {
      await koneksi.rollback();
      throw new AppError(
        422,
        'Data penerima sudah memiliki riwayat 2 semester atau lebih dan tidak dapat dihapus'
      );
    }

    await pengambilanModel.hapusByUname(unameAsli, koneksi);
    await jadwalModel.hapusByUname(unameAsli, koneksi);
    await akunModel.hapusPerangkatByUname(unameAsli, koneksi);
    await logModel.hapusByUname(unameAsli, koneksi);
    await asistenModel.hapusAnggota(unameAsli, peranDb, koneksi);
    await akunModel.hapusAkun(unameAsli, koneksi);

    await koneksi.commit();
  } catch (err) {
    await koneksi.rollback();
    throw err;
  } finally {
    koneksi.release();
  }
};

const resetPasswordAnggota = async (jenis, unameInput, tubuh = {}) => {
  const { peranDb, label } = ambilKonfigurasi(jenis);
  const unameParam = ambilTeks(unameInput);
  const anggotaAda = await asistenModel.cariByUnameDanPeran(unameParam, peranDb);

  if (!anggotaAda) {
    throw new AppError(404, `${label} tidak ditemukan`);
  }

  const passwordBaru = ambilPassword(tubuh.password_baru);
  const hasilValidasi = kumpulkanKesalahan({
    password_baru: validasiPassword(passwordBaru, 'Password baru')
  });

  if (!hasilValidasi.valid) {
    throw new AppError(400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const hashPassword = await bcrypt.hash(passwordBaru, 10);
  await akunModel.ubahPassword(anggotaAda.uname, hashPassword);
};

const informasiSaya = async (uname) => {
  const profil = await asistenModel.cariAnggotaByUname(uname);
  if (!profil || profil.status !== 'Aktif') {
    throw new AppError(404, 'Akun tidak ditemukan');
  }

  const periodeAktif = await periodeModel.ambilPeriodeAktif();
  const daftarHari = periodeAktif
    ? await jadwalModel.daftarHariMengajar(profil.uname, periodeAktif.periode_id)
    : [];

  const hariIni = namaHariWIB();
  const tanggalHariIni = tanggalHariIniWIB();
  const sudahMengambil = await pengambilanModel.sudahMengambilPadaTanggal(
    profil.uname,
    tanggalHariIni
  );

  return {
    uname: profil.uname,
    nama: profil.nama,
    jenis: petakanPeranPublik(profil.peran),
    id_tele: profil.id_tele,
    hari: daftarHari,
    hari_ini: hariIni,
    berjadwal_hari_ini: daftarHari.includes(hariIni),
    sudah_mengambil: sudahMengambil
  };
};

const gantiPasswordSaya = async (uname, tubuh = {}) => {
  const passwordLama = ambilPassword(tubuh.password_lama);
  const passwordBaru = ambilPassword(tubuh.password_baru);

  const hasilValidasi = kumpulkanKesalahan({
    password_lama: wajibIsi(passwordLama, 'Password lama'),
    password_baru: validasiPassword(passwordBaru, 'Password baru')
  });

  if (!hasilValidasi.valid) {
    throw new AppError(400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const akun = await akunModel.cariAkunUntukGantiPassword(uname);
  if (!akun) {
    throw new AppError(404, 'Akun tidak ditemukan');
  }

  const cocok = await bcrypt.compare(passwordLama, akun.pass);
  if (!cocok) {
    throw new AppError(400, 'Data tidak valid', {
      password_lama: 'Password lama salah'
    });
  }

  const hashBaru = await bcrypt.hash(passwordBaru, 10);
  await akunModel.ubahPassword(akun.uname, hashBaru);
};

module.exports = {
  daftarAdmin,
  tambahAdmin,
  ubahAdmin,
  hapusAdmin,
  daftarAnggota,
  tambahAnggota,
  ubahAnggota,
  hapusAnggota,
  resetPasswordAnggota,
  informasiSaya,
  gantiPasswordSaya
};
