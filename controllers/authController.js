const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const pool = require('../config/db');
const { sukses, gagal } = require('../utils/respons');
const { bersihkanTeks, wajibIsi, kumpulkanKesalahan } = require('../utils/validasi');

const ambilProfilDariBaris = (baris) => {
  if (baris.peran_admin) {
    return {
      uname: baris.uname,
      nama: baris.nama_admin,
      peran: baris.peran_admin
    };
  }

  if (baris.nama_asisten !== null) {
    return {
      uname: baris.uname,
      nama: baris.nama_asisten,
      peran: 'Asisten'
    };
  }

  if (baris.nama_instruktur !== null) {
    return {
      uname: baris.uname,
      nama: baris.nama_instruktur,
      peran: 'Instruktur'
    };
  }

  return null;
};

const buatAccessToken = ({ uname, peran }) => {
  return jwt.sign(
    { uname, peran, tipe: 'access' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES }
  );
};

const buatRefreshToken = ({ uname, peran }) => {
  return jwt.sign(
    { uname, peran, tipe: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES }
  );
};

const login = async (req, res) => {
  const { uname, password } = req.body || {};
  const teksUname = typeof uname === 'string' ? bersihkanTeks(uname) : '';
  const teksPassword = typeof password === 'string' ? password : '';

  const hasilValidasi = kumpulkanKesalahan({
    uname: wajibIsi(teksUname, 'Uname'),
    password: wajibIsi(teksPassword, 'Password')
  });

  if (!hasilValidasi.valid) {
    return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const [baris] = await pool.query(
    `SELECT
      a.uname,
      a.pass,
      adm.nama_admin,
      adm.peran AS peran_admin,
      ast.nama AS nama_asisten,
      ins.nama AS nama_instruktur
    FROM akun a
    LEFT JOIN admin adm ON adm.uname = a.uname
    LEFT JOIN asisten ast ON ast.uname = a.uname
    LEFT JOIN instruktur ins ON ins.uname = a.uname
    WHERE a.uname = ?
    LIMIT 1`,
    [teksUname]
  );

  if (baris.length === 0) {
    return gagal(res, 401, 'Uname atau password salah');
  }

  const profil = ambilProfilDariBaris(baris[0]);
  if (!profil) {
    return gagal(res, 401, 'Uname atau password salah');
  }

  const cocok = await bcrypt.compare(teksPassword, baris[0].pass);
  if (!cocok) {
    return gagal(res, 401, 'Uname atau password salah');
  }

  const accessToken = buatAccessToken(profil);
  const refreshToken = buatRefreshToken(profil);

  return sukses(res, 200, 'Login berhasil', {
    access_token: accessToken,
    refresh_token: refreshToken,
    uname: profil.uname,
    nama: profil.nama,
    peran: profil.peran
  });
};

const refresh = async (req, res) => {
  const { refresh_token: refreshToken } = req.body || {};
  const teksToken = typeof refreshToken === 'string' ? bersihkanTeks(refreshToken) : '';

  const hasilValidasi = kumpulkanKesalahan({
    refresh_token: wajibIsi(teksToken, 'Refresh token')
  });

  if (!hasilValidasi.valid) {
    return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  let payload;
  try {
    payload = jwt.verify(teksToken, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return gagal(res, 401, 'Refresh token telah kedaluwarsa');
    }

    return gagal(res, 401, 'Refresh token tidak valid');
  }

  // Tolak selain refresh token (misalnya access token yang dipakai di /auth/refresh)
  if (!payload || payload.tipe !== 'refresh' || !payload.uname) {
    return gagal(res, 401, 'Refresh token tidak valid');
  }

  const [baris] = await pool.query(
    `SELECT
      a.uname,
      adm.nama_admin,
      adm.peran AS peran_admin,
      ast.nama AS nama_asisten,
      ins.nama AS nama_instruktur
    FROM akun a
    LEFT JOIN admin adm ON adm.uname = a.uname
    LEFT JOIN asisten ast ON ast.uname = a.uname
    LEFT JOIN instruktur ins ON ins.uname = a.uname
    WHERE a.uname = ?
    LIMIT 1`,
    [payload.uname]
  );

  if (baris.length === 0) {
    return gagal(res, 401, 'Akun tidak ditemukan atau tidak aktif');
  }

  const profil = ambilProfilDariBaris(baris[0]);
  if (!profil) {
    return gagal(res, 401, 'Akun tidak ditemukan atau tidak aktif');
  }

  const accessToken = buatAccessToken(profil);

  return sukses(res, 200, 'Token berhasil diperbarui', {
    access_token: accessToken
  });
};

module.exports = {
  login,
  refresh
};
