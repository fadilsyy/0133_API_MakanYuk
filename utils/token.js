const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const POLA_FINGERPRINT_HEX = /^[a-f0-9]{16}$/i;
const BATAS_PRUNE_REVOKASI = 500;
const tokenDicabut = new Map();

const buatFingerprintPassword = (hashPassword) => {
  return crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(String(hashPassword))
    .digest('hex')
    .slice(0, 16);
};

const cocokFingerprintPassword = (hashPassword, fp) => {
  if (typeof fp !== 'string' || !POLA_FINGERPRINT_HEX.test(fp)) {
    return false;
  }

  const bufMasuk = Buffer.from(fp.toLowerCase(), 'hex');
  const bufBenar = Buffer.from(buatFingerprintPassword(hashPassword), 'hex');
  if (bufMasuk.length !== bufBenar.length) {
    return false;
  }

  return crypto.timingSafeEqual(bufMasuk, bufBenar);
};

const buatToken = ({ uname, peran }, hashPassword, tipe, rahasia, masaBerlaku) => {
  const payload = {
    uname,
    peran,
    tipe,
    jti: crypto.randomUUID(),
    pwd_fp: buatFingerprintPassword(hashPassword)
  };

  return jwt.sign(payload, rahasia, { expiresIn: masaBerlaku });
};

const buatAccessToken = (profil, hashPassword) => {
  return buatToken(
    profil,
    hashPassword,
    'access',
    process.env.JWT_SECRET,
    process.env.JWT_ACCESS_EXPIRES
  );
};

const buatPasanganToken = (profil, hashPassword) => {
  return {
    access_token: buatAccessToken(profil, hashPassword),
    refresh_token: buatToken(
      profil,
      hashPassword,
      'refresh',
      process.env.JWT_REFRESH_SECRET,
      process.env.JWT_REFRESH_EXPIRES
    )
  };
};

const bersihkanTokenKedaluwarsa = (sekarangMs = Date.now()) => {
  for (const [jti, expMs] of tokenDicabut.entries()) {
    if (expMs <= sekarangMs) {
      tokenDicabut.delete(jti);
    }
  }
};

const cabutJti = (jti, expDetik) => {
  if (typeof jti !== 'string' || jti.trim() === '') {
    return;
  }

  const expMs = Number(expDetik) * 1000;
  const sekarangMs = Date.now();
  if (!Number.isFinite(expMs) || expMs <= sekarangMs) {
    return;
  }

  if (tokenDicabut.size > BATAS_PRUNE_REVOKASI) {
    bersihkanTokenKedaluwarsa(sekarangMs);
  }

  tokenDicabut.set(jti, expMs);
};

const apakahJtiDicabut = (jti) => {
  if (typeof jti !== 'string' || jti.trim() === '') {
    return false;
  }

  const expMs = tokenDicabut.get(jti);
  if (expMs === undefined) {
    return false;
  }

  if (expMs <= Date.now()) {
    tokenDicabut.delete(jti);
    return false;
  }

  return true;
};

module.exports = {
  buatFingerprintPassword,
  cocokFingerprintPassword,
  buatAccessToken,
  buatPasanganToken,
  bersihkanTokenKedaluwarsa,
  cabutJti,
  apakahJtiDicabut
};
