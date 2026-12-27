const {
  bersihkanTeks,
  validasiUname,
  validasiPassword,
  validasiNama,
  validasiNoTlpn,
  validasiAlamat,
  kumpulkanKesalahan
} = require('../utils/validasi');

const PASSWORD_DEFAULT_SEED = 'Password123';

const cariVariabelKosong = (daftarKunci) => {
  return daftarKunci.filter((kunci) => {
    const nilai = process.env[kunci];
    return !nilai || String(nilai).trim() === '';
  });
};

const periksaEnvDb = () => {
  const kosong = cariVariabelKosong(['DB_HOST', 'DB_USER', 'DB_NAME']);

  if (process.env.DB_PASSWORD === undefined) {
    kosong.push('DB_PASSWORD');
  }

  if (kosong.length > 0) {
    throw new Error(`Konfigurasi database di .env belum lengkap: ${kosong.join(', ')}`);
  }
};

const periksaEnvServer = () => {
  const kosong = cariVariabelKosong([
    'DB_HOST',
    'DB_USER',
    'DB_NAME',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'JWT_ACCESS_EXPIRES',
    'JWT_REFRESH_EXPIRES',
    'QR_HMAC_SECRET'
  ]);

  if (process.env.DB_PASSWORD === undefined) {
    kosong.push('DB_PASSWORD');
  }

  if (kosong.length > 0) {
    throw new Error(`Konfigurasi .env wajib belum lengkap: ${kosong.join(', ')}`);
  }

  return {
    port: Number(process.env.PORT) || 3000
  };
};

const ambilConfigSuperAdmin = () => {
  const kosong = cariVariabelKosong([
    'SUPERADMIN_UNAME',
    'SUPERADMIN_PASSWORD',
    'SUPERADMIN_NAMA',
    'SUPERADMIN_NO_TLPN',
    'SUPERADMIN_ALAMAT'
  ]);

  if (kosong.length > 0) {
    throw new Error(`Variabel Super Admin di .env belum lengkap: ${kosong.join(', ')}`);
  }

  const dataSuperAdmin = {
    uname: bersihkanTeks(process.env.SUPERADMIN_UNAME),
    password: String(process.env.SUPERADMIN_PASSWORD),
    nama_admin: bersihkanTeks(process.env.SUPERADMIN_NAMA),
    no_tlpn: bersihkanTeks(process.env.SUPERADMIN_NO_TLPN),
    alamat: bersihkanTeks(process.env.SUPERADMIN_ALAMAT)
  };

  const hasilValidasi = kumpulkanKesalahan({
    uname: validasiUname(dataSuperAdmin.uname, 'SUPERADMIN_UNAME'),
    password: validasiPassword(dataSuperAdmin.password, 'SUPERADMIN_PASSWORD'),
    nama_admin: validasiNama(dataSuperAdmin.nama_admin, 'SUPERADMIN_NAMA'),
    no_tlpn: validasiNoTlpn(dataSuperAdmin.no_tlpn, 'SUPERADMIN_NO_TLPN'),
    alamat: validasiAlamat(dataSuperAdmin.alamat, 'SUPERADMIN_ALAMAT')
  });

  if (!hasilValidasi.valid) {
    const daftarPesan = Object.values(hasilValidasi.kesalahan).join('; ');
    throw new Error(`Data Super Admin di .env tidak valid: ${daftarPesan}`);
  }

  return dataSuperAdmin;
};

const ambilPasswordDefaultSeed = () => {
  const dariEnv = process.env.SEED_DEFAULT_PASSWORD;
  if (!dariEnv || String(dariEnv).trim() === '') {
    return PASSWORD_DEFAULT_SEED;
  }

  const pesan = validasiPassword(String(dariEnv), 'SEED_DEFAULT_PASSWORD');
  if (pesan) {
    throw new Error(`SEED_DEFAULT_PASSWORD di .env tidak valid: ${pesan}`);
  }

  return String(dariEnv);
};

module.exports = {
  periksaEnvDb,
  periksaEnvServer,
  ambilConfigSuperAdmin,
  ambilPasswordDefaultSeed
};
