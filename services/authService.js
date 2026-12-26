const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const akunModel = require('../models/akunModel');
const AppError = require('../utils/appError');
const { petakanPeranPublik } = require('../utils/peran');
const {
  ambilTeks,
  ambilPassword,
  wajibIsi,
  validasiAtauLempar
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

const buatToken = ({ uname, peran }, tipe, rahasia, masaBerlaku) => {
  return jwt.sign({ uname, peran, tipe }, rahasia, { expiresIn: masaBerlaku });
};

const login = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const password = ambilPassword(tubuh.password);

  validasiAtauLempar({
    uname: wajibIsi(uname, 'Uname'),
    password: wajibIsi(password, 'Password')
  });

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
    access_token: buatToken(profil, 'access', process.env.JWT_SECRET, process.env.JWT_ACCESS_EXPIRES),
    refresh_token: buatToken(profil, 'refresh', process.env.JWT_REFRESH_SECRET, process.env.JWT_REFRESH_EXPIRES),
    uname: profil.uname,
    nama: profil.nama,
    peran: profil.peran
  };
};

const refresh = async (tubuh = {}) => {
  const teksToken = ambilTeks(tubuh.refresh_token);

  validasiAtauLempar({
    refresh_token: wajibIsi(teksToken, 'Refresh token')
  });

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
    access_token: buatToken(profil, 'access', process.env.JWT_SECRET, process.env.JWT_ACCESS_EXPIRES)
  };
};

module.exports = {
  login,
  refresh
};
