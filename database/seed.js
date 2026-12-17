require('dotenv').config();

const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const {
  bersihkanTeks,
  validasiUname,
  validasiPassword,
  validasiNama,
  validasiNoTlpn,
  validasiAlamat,
  kumpulkanKesalahan
} = require('../utils/validasi');

const validasiFormatUname = (nilai) => {
  const panjang = [...nilai].length;
  if (panjang < 3 || panjang > 15) {
    return 'Uname harus 3 sampai 15 karakter';
  }

  if (!/^[A-Za-z0-9._-]+$/.test(nilai) || /--|\.\./.test(nilai)) {
    return 'Format uname hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung tanpa -- atau ..';
  }

  return null;
};

const validasiFormatNamaAdmin = (nilai) => {
  const panjang = [...nilai].length;
  if (panjang < 2 || panjang > 50) {
    return 'SUPERADMIN_NAMA harus 2 sampai 50 karakter';
  }

  if (!/^[\p{L}][\p{L}\p{N} .,-]{1,49}$/u.test(nilai) || nilai.includes('--')) {
    return 'Format SUPERADMIN_NAMA tidak sesuai aturan skema';
  }

  return null;
};

const validasiFormatNoTlpn = (nilai) => {
  const panjang = [...nilai].length;
  if (panjang < 10 || panjang > 15) {
    return 'Nomor telepon harus 10 sampai 15 karakter';
  }

  if (!/^(\+62|62|0)[0-9]{8,14}$/.test(nilai)) {
    return 'Format nomor telepon harus diawali +62, 62, atau 0 diikuti 8-14 digit angka';
  }

  return null;
};

const validasiFormatAlamat = (nilai) => {
  const panjang = [...nilai].length;
  if (panjang < 5 || panjang > 255) {
    return 'Alamat harus 5 sampai 255 karakter';
  }

  if (!/^[\p{L}\p{N}][\p{L}\p{N} .,/()#-]{4,254}$/u.test(nilai) || /--|\/\*|\*\//.test(nilai)) {
    return 'Format alamat tidak sesuai aturan skema';
  }

  return null;
};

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
    uname: validasiUname(dataSuperAdmin.uname) || validasiFormatUname(dataSuperAdmin.uname),
    password: validasiPassword(dataSuperAdmin.password, 'SUPERADMIN_PASSWORD'),
    nama_admin:
      validasiNama(dataSuperAdmin.nama_admin, 'SUPERADMIN_NAMA') ||
      validasiFormatNamaAdmin(dataSuperAdmin.nama_admin),
    no_tlpn: validasiNoTlpn(dataSuperAdmin.no_tlpn) || validasiFormatNoTlpn(dataSuperAdmin.no_tlpn),
    alamat: validasiAlamat(dataSuperAdmin.alamat) || validasiFormatAlamat(dataSuperAdmin.alamat)
  });

  if (!hasilValidasi.valid) {
    const daftarPesan = Object.values(hasilValidasi.kesalahan).join('; ');
    throw new Error(`Data Super Admin di .env tidak valid: ${daftarPesan}`);
  }

  return dataSuperAdmin;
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

  const [noTlpnAda] = await pool.query(
    'SELECT uname FROM admin WHERE no_tlpn = ? LIMIT 1',
    [dataSuperAdmin.no_tlpn]
  );

  if (noTlpnAda.length > 0) {
    throw new Error(`Nomor telepon '${dataSuperAdmin.no_tlpn}' sudah dipakai di tabel admin.`);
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
