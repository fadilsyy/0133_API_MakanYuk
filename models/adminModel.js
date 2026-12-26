const pool = require('../config/db');
const { buatPolaLike } = require('../utils/validasi');

const daftarAdmin = async (q, koneksi = pool) => {
  const kondisi = ['peran = ?'];
  const parameter = ['Admin'];

  if (q) {
    const pola = buatPolaLike(q);
    kondisi.push('(uname LIKE ? OR nama_admin LIKE ? OR no_tlpn LIKE ?)');
    parameter.push(pola, pola, pola);
  }

  const [baris] = await koneksi.query(
    `SELECT uname, nama_admin, no_tlpn, alamat, peran
     FROM admin
     WHERE ${kondisi.join(' AND ')}
     ORDER BY nama_admin ASC`,
    parameter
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
  const kondisi = ['no_tlpn = ?'];
  const parameter = [noTlpn];

  if (kecualikanUname) {
    kondisi.push('uname <> ?');
    parameter.push(kecualikanUname);
  }

  const [baris] = await koneksi.query(
    `SELECT uname FROM admin WHERE ${kondisi.join(' AND ')} LIMIT 1`,
    parameter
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
