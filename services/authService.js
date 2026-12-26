const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const personModel = require('../models/personModel');
const AppError = require('../utils/appError');
const { petakanPeranPublik } = require('../utils/peran');
const {
  ambilTeks,
  ambilPassword,
  wajibIsi,
  validasiAtauLempar
} = require('../utils/validasi');

const ambilProfilDariBaris = (baris) => {
  if (!baris || baris.status !== 'Aktif') {
    return null;
  }

  return {
    person_id: baris.person_id,
    uname: baris.uname,
    nama: baris.nama,
    peran: petakanPeranPublik(baris.jenis_personel)
  };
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

  const baris = await personModel.cariLoginByUname(uname);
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

  const baris = await personModel.cariProfilByUname(payload.uname);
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
