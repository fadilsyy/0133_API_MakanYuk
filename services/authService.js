const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const akunModel = require('../models/akunModel');
const AppError = require('../utils/appError');
const { petakanPeranPublik } = require('../utils/peran');
const {
  ambilTeks,
  ambilPassword,
  wajibIsi,
  kumpulkanKesalahan
} = require('../utils/validasi');

const ambilProfilDariBaris = (baris) => {
  if (!baris) {
    return null;
  }

  if (baris.peran_admin) {
    return {
      uname: baris.uname,
      nama: baris.nama_admin,
      peran: baris.peran_admin
    };
  }

  if (baris.nama_asisten !== null && baris.peran_asisten) {
    if (baris.status_asisten && baris.status_asisten !== 'Aktif') {
      return null;
    }

    return {
      uname: baris.uname,
      nama: baris.nama_asisten,
      peran: petakanPeranPublik(baris.peran_asisten)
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

const login = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const password = ambilPassword(tubuh.password);

  const hasilValidasi = kumpulkanKesalahan({
    uname: wajibIsi(uname, 'Uname'),
    password: wajibIsi(password, 'Password')
  });

  if (!hasilValidasi.valid) {
    throw new AppError(400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const baris = await akunModel.cariProfilLogin(uname);
  const profil = ambilProfilDariBaris(baris);
  if (!profil) {
    throw new AppError(401, 'Uname atau password salah');
  }

  const cocok = await bcrypt.compare(password, baris.pass);
  if (!cocok) {
    throw new AppError(401, 'Uname atau password salah');
  }

  return {
    access_token: buatAccessToken(profil),
    refresh_token: buatRefreshToken(profil),
    uname: profil.uname,
    nama: profil.nama,
    peran: profil.peran
  };
};

const refresh = async (tubuh = {}) => {
  const teksToken = ambilTeks(tubuh.refresh_token);

  const hasilValidasi = kumpulkanKesalahan({
    refresh_token: wajibIsi(teksToken, 'Refresh token')
  });

  if (!hasilValidasi.valid) {
    throw new AppError(400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  let payload;
  try {
    payload = jwt.verify(teksToken, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError(401, 'Refresh token telah kedaluwarsa');
    }

    throw new AppError(401, 'Refresh token tidak valid');
  }

  // Tolak selain refresh token (misalnya access token yang dipakai di /auth/refresh)
  if (!payload || payload.tipe !== 'refresh' || !payload.uname) {
    throw new AppError(401, 'Refresh token tidak valid');
  }

  const baris = await akunModel.cariProfilTanpaPass(payload.uname);
  const profil = ambilProfilDariBaris(baris);
  if (!profil) {
    throw new AppError(401, 'Akun tidak ditemukan atau tidak aktif');
  }

  return {
    access_token: buatAccessToken(profil)
  };
};

module.exports = {
  login,
  refresh
};
