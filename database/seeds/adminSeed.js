const bcrypt = require('bcryptjs');

const pool = require('../../config/db');
const { ambilPasswordDefaultSeed } = require('../../config/env');
const akunModel = require('../../models/akunModel');
const adminModel = require('../../models/adminModel');

const DATA_ADMIN = [
  {
    uname: 'adm.hendri',
    namaAdmin: 'Hendri Kurniawan',
    noTlpn: '081227100101',
    alamat: 'Jl. Brawijaya No. 12, Kasihan, Bantul'
  },
  {
    uname: 'adm.ratna',
    namaAdmin: 'Ratna Sari Dewi',
    noTlpn: '081227100102',
    alamat: 'Jl. Ringroad Barat No. 45, Gamping, Sleman'
  },
  {
    uname: 'adm.taufik',
    namaAdmin: 'Taufik Hidayatullah',
    noTlpn: '081227100103',
    alamat: 'Jl. Wates KM 5, Ambarketawang, Sleman'
  }
];

const seedAdmin = async () => {
  const passwordDefault = ambilPasswordDefaultSeed();
  const hashDefault = await bcrypt.hash(passwordDefault, 10);

  let ditambahkan = 0;
  let dilewati = 0;

  for (const data of DATA_ADMIN) {
    const akunAda = await akunModel.cekUnameAda(data.uname);
    if (akunAda) {
      dilewati += 1;
      continue;
    }

    const koneksi = await pool.getConnection();
    try {
      await koneksi.beginTransaction();
      await akunModel.tambahAkun(data.uname, hashDefault, koneksi);
      await adminModel.tambahAdmin({ ...data, peran: 'Admin' }, koneksi);
      await koneksi.commit();
      ditambahkan += 1;
    } catch (err) {
      await koneksi.rollback();
      throw err;
    } finally {
      koneksi.release();
    }
  }

  return `${ditambahkan} admin ditambahkan (${dilewati} dilewati).`;
};

module.exports = seedAdmin;
