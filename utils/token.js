const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const POLA_FINGERPRINT_HEX = /^[a-f0-9]{16}$/i;
const BATAS_PRUNE_REVOKASI = 500;
const tokenDicabut = new Map();
const sesiDicabut = new Map();
const pasanganTokenAktif = new Map();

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

const ambilExpDariToken = (token) => {
  const payload = jwt.decode(token);
  const exp = Number(payload && payload.exp);
  return Number.isFinite(exp) ? exp : null;
};

const buatToken = ({ uname, peran }, hashPassword, tipe, rahasia, masaBerlaku, opsi = {}) => {
  const payload = {
    uname,
    peran,
    tipe,
    jti: opsi.jti || crypto.randomUUID(),
    sid: opsi.sid || crypto.randomUUID(),
    pwd_fp: buatFingerprintPassword(hashPassword)
  };

  if (Number.isFinite(opsi.expDetik)) {
    payload.exp = Math.floor(opsi.expDetik);
    return jwt.sign(payload, rahasia);
  }

  return jwt.sign(payload, rahasia, { expiresIn: masaBerlaku });
};

const buatAccessToken = (profil, hashPassword, opsi = {}) => {
  return buatToken(
    profil,
    hashPassword,
    'access',
    process.env.JWT_SECRET,
    process.env.JWT_ACCESS_EXPIRES,
    opsi
  );
};

const catatPasanganToken = (refreshJti, accessJti, accessExp, sid, refreshExp) => {
  if (
    typeof refreshJti !== 'string' ||
    refreshJti.trim() === '' ||
    typeof accessJti !== 'string' ||
    accessJti.trim() === ''
  ) {
    return;
  }

  const expMs = Number(refreshExp) * 1000;
  const sekarangMs = Date.now();
  if (!Number.isFinite(expMs) || expMs <= sekarangMs) {
    return;
  }

  if (pasanganTokenAktif.size > BATAS_PRUNE_REVOKASI) {
    bersihkanTokenKedaluwarsa(sekarangMs);
  }

  pasanganTokenAktif.set(refreshJti, {
    accessJti,
    accessExp: Number.isFinite(Number(accessExp)) ? Number(accessExp) : refreshExp,
    sid,
    expMs
  });
};

const buatPasanganToken = (profil, hashPassword) => {
  const sid = crypto.randomUUID();
  const accessJti = crypto.randomUUID();
  const refreshJti = crypto.randomUUID();

  let accessToken = buatAccessToken(profil, hashPassword, { jti: accessJti, sid });
  const refreshToken = buatToken(
    profil,
    hashPassword,
    'refresh',
    process.env.JWT_REFRESH_SECRET,
    process.env.JWT_REFRESH_EXPIRES,
    { jti: refreshJti, sid }
  );

  const accessExp = ambilExpDariToken(accessToken);
  const refreshExp = ambilExpDariToken(refreshToken);
  let finalAccessExp = accessExp;
  if (accessExp !== null && refreshExp !== null && accessExp > refreshExp) {
    accessToken = buatAccessToken(profil, hashPassword, {
      jti: accessJti,
      sid,
      expDetik: refreshExp
    });
    finalAccessExp = refreshExp;
  }

  catatPasanganToken(refreshJti, accessJti, finalAccessExp, sid, refreshExp);

  return {
    access_token: accessToken,
    refresh_token: refreshToken
  };
};

const buatPasanganTokenRotasi = (profil, hashPassword, { sid, batasRefreshExp }) => {
  const sekarangDetik = Math.floor(Date.now() / 1000);
  const expBatas = Math.floor(Number(batasRefreshExp));
  if (!Number.isFinite(expBatas) || expBatas <= sekarangDetik) {
    return null;
  }

  const accessJti = crypto.randomUUID();
  const refreshJti = crypto.randomUUID();

  let accessToken = buatAccessToken(profil, hashPassword, { jti: accessJti, sid });
  const accessExp = ambilExpDariToken(accessToken);
  let finalAccessExp = accessExp;
  if (accessExp !== null && accessExp > expBatas) {
    accessToken = buatAccessToken(profil, hashPassword, {
      jti: accessJti,
      sid,
      expDetik: expBatas
    });
    finalAccessExp = expBatas;
  }

  const refreshToken = buatToken(
    profil,
    hashPassword,
    'refresh',
    process.env.JWT_REFRESH_SECRET,
    process.env.JWT_REFRESH_EXPIRES,
    { jti: refreshJti, sid, expDetik: expBatas }
  );

  catatPasanganToken(refreshJti, accessJti, finalAccessExp, sid, expBatas);

  return {
    access_token: accessToken,
    refresh_token: refreshToken
  };
};

const bersihkanTokenKedaluwarsa = (sekarangMs = Date.now()) => {
  for (const [jti, expMs] of tokenDicabut.entries()) {
    if (expMs <= sekarangMs) {
      tokenDicabut.delete(jti);
    }
  }
  for (const [sid, expMs] of sesiDicabut.entries()) {
    if (expMs <= sekarangMs) {
      sesiDicabut.delete(sid);
    }
  }
  for (const [refreshJti, data] of pasanganTokenAktif.entries()) {
    if (data.expMs <= sekarangMs) {
      pasanganTokenAktif.delete(refreshJti);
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

const cabutPasanganDariRefreshJti = (refreshJti) => {
  if (typeof refreshJti !== 'string' || refreshJti.trim() === '') {
    return;
  }

  const data = pasanganTokenAktif.get(refreshJti);
  if (!data) {
    return;
  }

  cabutJti(data.accessJti, data.accessExp);
  pasanganTokenAktif.delete(refreshJti);
};

const cabutSesi = (sid, expDetik) => {
  if (typeof sid !== 'string' || sid.trim() === '') {
    return;
  }

  const expMs = Number(expDetik) * 1000;
  const sekarangMs = Date.now();
  if (!Number.isFinite(expMs) || expMs <= sekarangMs) {
    return;
  }

  if (sesiDicabut.size > BATAS_PRUNE_REVOKASI) {
    bersihkanTokenKedaluwarsa(sekarangMs);
  }

  sesiDicabut.set(sid, expMs);
};

const apakahSesiDicabut = (sid) => {
  if (typeof sid !== 'string' || sid.trim() === '') {
    return false;
  }

  const expMs = sesiDicabut.get(sid);
  if (expMs === undefined) {
    return false;
  }

  if (expMs <= Date.now()) {
    sesiDicabut.delete(sid);
    return false;
  }

  return true;
};

module.exports = {
  buatFingerprintPassword,
  cocokFingerprintPassword,
  buatAccessToken,
  buatPasanganToken,
  buatPasanganTokenRotasi,
  catatPasanganToken,
  bersihkanTokenKedaluwarsa,
  cabutJti,
  cabutPasanganDariRefreshJti,
  cabutSesi,
  apakahJtiDicabut,
  apakahSesiDicabut
};
