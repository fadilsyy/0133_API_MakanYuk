const bcrypt = require('bcryptjs');

const { denganTransaksi } = require('../../config/db');
const { ambilPasswordDefaultSeed } = require('../../config/env');
const akunModel = require('../../models/akunModel');

const DATA_ADMIN = [
  ['adm.hendri', 'Hendri Kurniawan', '081227100101', 'Jl. Brawijaya No. 12, Kasihan, Bantul'],
  ['adm.ratna', 'Ratna Sari Dewi', '081227100102', 'Jl. Ringroad Barat No. 45, Gamping, Sleman'],
  ['adm.taufik', 'Taufik Hidayatullah', '081227100103', 'Jl. Wates KM 5, Ambarketawang, Sleman']
];

const seedAdmin = async () => {
  const daftarSudahAda = new Set(
    await akunModel.daftarUnameAda(DATA_ADMIN.map(([uname]) => uname))
  );
  const dataBaru = DATA_ADMIN.filter(([uname]) => !daftarSudahAda.has(uname));

  if (dataBaru.length === 0) {
    return `0 admin ditambahkan (${DATA_ADMIN.length} dilewati).`;
  }

  const hashDefault = await bcrypt.hash(ambilPasswordDefaultSeed(), 10);
  const barisAkun = dataBaru.map(([uname]) => [uname, hashDefault]);
  const barisAdmin = dataBaru.map(([uname, nama, noTlpn, alamat]) => [
    uname,
    nama,
    noTlpn,
    alamat,
    'Admin'
  ]);

  await denganTransaksi(async (koneksi) => {
    await koneksi.query('INSERT IGNORE INTO akun (uname, pass) VALUES ?', [barisAkun]);
    await koneksi.query(
      'INSERT IGNORE INTO admin (uname, nama_admin, no_tlpn, alamat, peran) VALUES ?',
      [barisAdmin]
    );
  });

  return `${dataBaru.length} admin ditambahkan (${DATA_ADMIN.length - dataBaru.length} dilewati).`;
};

module.exports = seedAdmin;
