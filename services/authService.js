const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const personModel = require('../models/personModel');
const AppError = require('../utils/appError');
const { petakanPeranPublik } = require('../utils/peran');
const {
  buatPasanganToken,
  buatPasanganTokenRotasi,
  cocokFingerprintPassword,
  apakahJtiDicabut,
  apakahSesiDicabut,
  cabutJti,
  cabutPasanganDariRefreshJti,
  cabutSesi
} = require('../utils/token');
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

const login = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const password = ambilPassword(tubuh.password);

  validasiAtauLempar({
    uname: wajibIsi(uname, 'Username'),
    password: wajibIsi(password, 'Password')
  });

  const baris = await personModel.cariLoginByUname(uname);
  const profil = ambilProfilDariBaris(baris);
  if (!profil) {
    throw new AppError(401, 'Username atau password salah');
  }

  const cocok = await bcrypt.compare(password, baris.pass);
  if (!cocok) {
    throw new AppError(401, 'Username atau password salah');
  }

  const { access_token, refresh_token } = buatPasanganToken(profil, baris.pass);

  return {
    access_token,
    refresh_token,
    uname: profil.uname,
    nama: profil.nama,
    peran: profil.peran
  };
};

const refresh = async (tubuh = {}, headerOtorisasi = '') => {
  const teksToken = ambilTeks(tubuh.refresh_token);

  validasiAtauLempar({
    refresh_token: wajibIsi(teksToken, 'Sesi')
  });

  let payload;
  try {
    payload = jwt.verify(teksToken, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError(401, 'Sesi telah berakhir, silakan masuk kembali');
    }

    throw new AppError(401, 'Sesi tidak valid, silakan masuk kembali');
  }

  // Tolak selain refresh token lengkap (termasuk token lama tanpa jti/sid/pwd_fp)
  if (
    !payload ||
    payload.tipe !== 'refresh' ||
    !payload.uname ||
    !payload.jti ||
    !payload.sid ||
    !payload.pwd_fp ||
    !Number.isFinite(Number(payload.exp))
  ) {
    throw new AppError(401, 'Sesi tidak valid, silakan masuk kembali');
  }

  // Deteksi replay: refresh token yang sudah dicabut akan mencabut seluruh sesi
  if (apakahJtiDicabut(payload.jti)) {
    cabutSesi(payload.sid, payload.exp);
    throw new AppError(401, 'Sesi telah berakhir, silakan masuk kembali');
  }

  if (apakahSesiDicabut(payload.sid)) {
    throw new AppError(401, 'Sesi telah berakhir, silakan masuk kembali');
  }

  const baris = await personModel.cariLoginByUname(payload.uname);
  const profil = ambilProfilDariBaris(baris);
  if (!profil) {
    throw new AppError(401, 'Akun tidak ditemukan atau tidak aktif');
  }

  if (!cocokFingerprintPassword(baris.pass, payload.pwd_fp)) {
    throw new AppError(401, 'Sesi tidak lagi berlaku, silakan masuk kembali');
  }

  cabutJti(payload.jti, payload.exp);
  cabutPasanganDariRefreshJti(payload.jti);

  if (typeof headerOtorisasi === 'string' && headerOtorisasi.startsWith('Bearer ')) {
    const accessTokenLama = headerOtorisasi.slice(7).trim();
    if (accessTokenLama) {
      try {
        const accessPayload = jwt.verify(accessTokenLama, process.env.JWT_SECRET);
        if (
          accessPayload &&
          accessPayload.tipe === 'access' &&
          accessPayload.uname === payload.uname &&
          accessPayload.jti
        ) {
          cabutJti(accessPayload.jti, accessPayload.exp);
        }
      } catch (_err) {
        // Abaikan access token yang sudah kedaluwarsa atau tidak valid saat rotasi
      }
    }
  }

  const pasanganBaru = buatPasanganTokenRotasi(profil, baris.pass, {
    sid: payload.sid,
    batasRefreshExp: payload.exp
  });
  if (!pasanganBaru) {
    throw new AppError(401, 'Refresh token telah kedaluwarsa');
  }

  return pasanganBaru;
};

const logout = async (pengguna, tokenInfo, tubuh = {}) => {
  if (tokenInfo && tokenInfo.jti) {
    cabutJti(tokenInfo.jti, tokenInfo.exp);
  }
  if (tokenInfo && tokenInfo.sid) {
    cabutSesi(tokenInfo.sid, tokenInfo.exp);
  }

  const teksRefresh = ambilTeks(tubuh.refresh_token);
  if (!teksRefresh) {
    return;
  }

  try {
    const payload = jwt.verify(teksRefresh, process.env.JWT_REFRESH_SECRET);
    if (
      payload &&
      payload.tipe === 'refresh' &&
      payload.uname === pengguna.uname &&
      payload.jti
    ) {
      cabutJti(payload.jti, payload.exp);
      cabutPasanganDariRefreshJti(payload.jti);
      if (payload.sid) {
        cabutSesi(payload.sid, payload.exp);
      }
    }
  } catch (_err) {
    // Abaikan refresh token yang sudah kedaluwarsa atau tidak valid saat logout
  }
};

module.exports = {
  login,
  refresh,
  logout
};
