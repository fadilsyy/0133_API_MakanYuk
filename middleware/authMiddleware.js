const jwt = require('jsonwebtoken');

const personModel = require('../models/personModel');
const { petakanPeranPublik } = require('../utils/peran');
const { gagal } = require('../utils/respons');
const {
  apakahJtiDicabut,
  apakahSesiDicabut,
  cocokFingerprintPassword
} = require('../utils/token');

const autentikasi = async (req, res, next) => {
  const headerOtorisasi = req.headers.authorization;
  if (typeof headerOtorisasi !== 'string' || !headerOtorisasi.startsWith('Bearer ')) {
    return gagal(res, 401, 'Sesi tidak ditemukan, silakan masuk kembali');
  }

  const token = headerOtorisasi.slice(7).trim();
  if (!token) {
    return gagal(res, 401, 'Sesi tidak ditemukan, silakan masuk kembali');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return gagal(res, 401, 'Sesi telah berakhir, silakan masuk kembali');
    }

    return gagal(res, 401, 'Sesi tidak valid, silakan masuk kembali');
  }

  // Tolak selain access token lengkap (termasuk token lama tanpa jti/sid/pwd_fp)
  if (
    !payload ||
    payload.tipe !== 'access' ||
    !payload.uname ||
    !payload.peran ||
    !payload.jti ||
    !payload.sid ||
    !payload.pwd_fp
  ) {
    return gagal(res, 401, 'Sesi tidak valid, silakan masuk kembali');
  }

  if (apakahJtiDicabut(payload.jti) || apakahSesiDicabut(payload.sid)) {
    return gagal(res, 401, 'Sesi telah berakhir, silakan masuk kembali');
  }

  try {
    const baris = await personModel.cariLoginByUname(payload.uname);
    if (!baris || baris.status !== 'Aktif') {
      return gagal(res, 401, 'Akun tidak ditemukan atau tidak aktif');
    }

    if (!cocokFingerprintPassword(baris.pass, payload.pwd_fp)) {
      return gagal(res, 401, 'Sesi tidak lagi berlaku, silakan masuk kembali');
    }

    req.pengguna = {
      person_id: baris.person_id,
      uname: baris.uname,
      peran: petakanPeranPublik(baris.jenis_personel)
    };
    req.tokenInfo = {
      jti: payload.jti,
      sid: payload.sid,
      exp: payload.exp
    };

    return next();
  } catch (err) {
    return next(err);
  }
};

const izinkanPeran = (...peranDiizinkan) => {
  const daftarPeran = peranDiizinkan.flat();

  return (req, res, next) => {
    if (!req.pengguna || !req.pengguna.peran) {
      return gagal(res, 401, 'Silakan masuk terlebih dahulu');
    }

    if (!daftarPeran.includes(req.pengguna.peran)) {
      return gagal(res, 403, 'Anda tidak memiliki hak akses untuk fitur ini');
    }

    return next();
  };
};

module.exports = {
  autentikasi,
  izinkanPeran
};
