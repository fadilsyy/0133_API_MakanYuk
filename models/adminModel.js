const pool = require('../config/db');

const daftarAdmin = async (q, koneksi = pool) => {
  if (q) {
    const pola = `%${q}%`;
    const [baris] = await koneksi.query(
      `SELECT uname, nama_admin, no_tlpn, alamat, peran
       FROM admin
       WHERE peran = ?
         AND (uname LIKE ? OR nama_admin LIKE ? OR no_tlpn LIKE ?)
       ORDER BY nama_admin ASC`,
      ['Admin', pola, pola, pola]
    );

    return baris;
  }

  const [baris] = await koneksi.query(
    `SELECT uname, nama_admin, no_tlpn, alamat, peran
     FROM admin
     WHERE peran = ?
     ORDER BY nama_admin ASC`,
    ['Admin']
  );

  return baris;
};

const cariAdminByUname = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    'SELECT uname, nama_admin, no_tlpn, alamat, peran FROM admin WHERE uname = ? AND peran = ? LIMIT 1',
    [uname, 'Admin']
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariSuperAdmin = async (koneksi = pool) => {
  const [baris] = await koneksi.query(
    'SELECT uname FROM admin WHERE peran = ? LIMIT 1',
    ['Super Admin']
  );

  return baris.length > 0 ? baris[0] : null;
};

const cekNoTlpnAda = async (noTlpn, kecualikanUname = null, koneksi = pool) => {
  if (kecualikanUname) {
    const [baris] = await koneksi.query(
      'SELECT uname FROM admin WHERE no_tlpn = ? AND uname <> ? LIMIT 1',
      [noTlpn, kecualikanUname]
    );

    return baris.length > 0;
  }

  const [baris] = await koneksi.query(
    'SELECT uname FROM admin WHERE no_tlpn = ? LIMIT 1',
    [noTlpn]
  );

  return baris.length > 0;
};

const tambahAdmin = async (
  { uname, namaAdmin, noTlpn, alamat, peran = 'Admin' },
  koneksi = pool
) => {
  await koneksi.query(
    'INSERT INTO admin (uname, nama_admin, no_tlpn, alamat, peran) VALUES (?, ?, ?, ?, ?)',
    [uname, namaAdmin, noTlpn, alamat, peran]
  );
};

const ubahAdmin = async (uname, { namaAdmin, noTlpn, alamat }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'UPDATE admin SET nama_admin = ?, no_tlpn = ?, alamat = ? WHERE uname = ? AND peran = ?',
    [namaAdmin, noTlpn, alamat, uname, 'Admin']
  );

  return hasil.affectedRows;
};

const hapusAdmin = async (uname, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM admin WHERE uname = ? AND peran = ?',
    [uname, 'Admin']
  );

  return hasil.affectedRows;
};

module.exports = {
  daftarAdmin,
  cariAdminByUname,
  cariSuperAdmin,
  cekNoTlpnAda,
  tambahAdmin,
  ubahAdmin,
  hapusAdmin
};
