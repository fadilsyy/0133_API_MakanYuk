require('dotenv').config();

const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const {
  DAFTAR_HARI,
  bersihkanTeks,
  validasiUname,
  validasiPassword,
  validasiNama,
  validasiNoTlpn,
  validasiAlamat,
  kumpulkanKesalahan
} = require('../utils/validasi');

const periksaEnvSeed = () => {
  const wajibIsi = [
    'DB_HOST',
    'DB_USER',
    'DB_NAME',
    'SUPERADMIN_UNAME',
    'SUPERADMIN_PASSWORD',
    'SUPERADMIN_NAMA',
    'SUPERADMIN_NO_TLPN',
    'SUPERADMIN_ALAMAT'
  ];

  const kosong = wajibIsi.filter((kunci) => {
    const nilai = process.env[kunci];
    return !nilai || String(nilai).trim() === '';
  });

  if (process.env.DB_PASSWORD === undefined) {
    kosong.push('DB_PASSWORD');
  }

  if (kosong.length > 0) {
    throw new Error(`Variabel .env wajib belum lengkap: ${kosong.join(', ')}`);
  }

  const dataSuperAdmin = {
    uname: bersihkanTeks(process.env.SUPERADMIN_UNAME),
    password: String(process.env.SUPERADMIN_PASSWORD),
    nama_admin: bersihkanTeks(process.env.SUPERADMIN_NAMA),
    no_tlpn: bersihkanTeks(process.env.SUPERADMIN_NO_TLPN),
    alamat: bersihkanTeks(process.env.SUPERADMIN_ALAMAT)
  };

  const hasilValidasi = kumpulkanKesalahan({
    uname: validasiUname(dataSuperAdmin.uname),
    password: validasiPassword(dataSuperAdmin.password, 'SUPERADMIN_PASSWORD'),
    nama_admin: validasiNama(dataSuperAdmin.nama_admin, 'SUPERADMIN_NAMA'),
    no_tlpn: validasiNoTlpn(dataSuperAdmin.no_tlpn),
    alamat: validasiAlamat(dataSuperAdmin.alamat)
  });

  if (!hasilValidasi.valid) {
    const daftarPesan = Object.values(hasilValidasi.kesalahan).join('; ');
    throw new Error(`Data Super Admin di .env tidak valid: ${daftarPesan}`);
  }

  return dataSuperAdmin;
};

const seedJadwal = async () => {
  const [baris] = await pool.query('SELECT COUNT(id_jadwal) AS total FROM jadwal');
  if (baris[0].total > 0) {
    console.log('Tabel jadwal sudah terisi, dilewati.');
    return;
  }

  for (let indeks = 0; indeks < DAFTAR_HARI.length; indeks += 1) {
    const idJadwal = indeks + 1;
    const hari = DAFTAR_HARI[indeks];
    await pool.query('INSERT INTO jadwal (id_jadwal, hari) VALUES (?, ?)', [
      idJadwal,
      hari
    ]);
  }

  console.log('Berhasil mengisi 6 hari jadwal.');
};

const seedSuperAdmin = async (dataSuperAdmin) => {
  const [adminAda] = await pool.query(
    'SELECT uname FROM admin WHERE peran = ? LIMIT 1',
    ['Super Admin']
  );

  if (adminAda.length > 0) {
    console.log('Super Admin sudah ada, dilewati.');
    return;
  }

  const [akunAda] = await pool.query(
    'SELECT uname FROM akun WHERE uname = ? LIMIT 1',
    [dataSuperAdmin.uname]
  );

  if (akunAda.length > 0) {
    throw new Error(`Uname '${dataSuperAdmin.uname}' sudah dipakai di tabel akun.`);
  }

  const hashPassword = await bcrypt.hash(dataSuperAdmin.password, 10);
  const koneksi = await pool.getConnection();

  try {
    await koneksi.beginTransaction();

    await koneksi.query('INSERT INTO akun (uname, pass) VALUES (?, ?)', [
      dataSuperAdmin.uname,
      hashPassword
    ]);

    await koneksi.query(
      'INSERT INTO admin (uname, nama_admin, no_tlpn, alamat, peran) VALUES (?, ?, ?, ?, ?)',
      [
        dataSuperAdmin.uname,
        dataSuperAdmin.nama_admin,
        dataSuperAdmin.no_tlpn,
        dataSuperAdmin.alamat,
        'Super Admin'
      ]
    );

    await koneksi.commit();
    console.log(`Super Admin '${dataSuperAdmin.uname}' berhasil dibuat.`);
  } catch (err) {
    await koneksi.rollback();
    throw err;
  } finally {
    koneksi.release();
  }
};

const jalankanSeed = async () => {
  try {
    const dataSuperAdmin = periksaEnvSeed();
    await seedJadwal();
    await seedSuperAdmin(dataSuperAdmin);
  } finally {
    await pool.end();
  }
};

jalankanSeed()
  .then(() => {
    console.log('Proses seeding selesai.');
    process.exit(0);
  })
  .catch((err) => {
    console.error(`Seeding gagal: ${err.message}`);
    process.exit(1);
  });
