const pool = require('../config/db');
const { buatPolaLike } = require('../utils/validasi');

const daftarByPeran = async (peranDb, q, koneksi = pool) => {
  const kondisi = ['peran = ?'];
  const parameter = [peranDb];

  if (q) {
    const pola = buatPolaLike(q);
    kondisi.push('(uname LIKE ? OR nama LIKE ? OR id_tele LIKE ?)');
    parameter.push(pola, pola, pola);
  }

  const [baris] = await koneksi.query(
    `SELECT uname, nama, id_tele, status
     FROM asisten
     WHERE ${kondisi.join(' AND ')}
     ORDER BY nama ASC`,
    parameter
  );

  return baris;
};

const cariByUnameDanPeran = async (uname, peranDb, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT uname, nama, id_tele, peran, status
     FROM asisten
     WHERE uname = ? AND peran = ?
     LIMIT 1`,
    [uname, peranDb]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariAnggotaByUname = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT uname, nama, id_tele, peran, status
     FROM asisten
     WHERE uname = ?
     LIMIT 1`,
    [uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cekIdTeleAda = async (idTele, kecualikanUname = null, koneksi = pool) => {
  const kondisi = ['id_tele = ?'];
  const parameter = [idTele];

  if (kecualikanUname) {
    kondisi.push('uname <> ?');
    parameter.push(kecualikanUname);
  }

  const [baris] = await koneksi.query(
    `SELECT uname FROM asisten WHERE ${kondisi.join(' AND ')} LIMIT 1`,
    parameter
  );

  return baris.length > 0;
};

const tambahAnggota = async (
  { uname, nama, idTele, peranDb, status = 'Aktif' },
  koneksi = pool
) => {
  await koneksi.query(
    'INSERT INTO asisten (uname, nama, id_tele, peran, status) VALUES (?, ?, ?, ?, ?)',
    [uname, nama, idTele, peranDb, status]
  );
};

const ubahAnggota = async (uname, peranDb, { nama, idTele, status }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'UPDATE asisten SET nama = ?, id_tele = ?, status = ? WHERE uname = ? AND peran = ?',
    [nama, idTele, status, uname, peranDb]
  );

  return hasil.affectedRows;
};

const hapusAnggota = async (uname, peranDb, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM asisten WHERE uname = ? AND peran = ?',
    [uname, peranDb]
  );

  return hasil.affectedRows;
};

module.exports = {
  daftarByPeran,
  cariByUnameDanPeran,
  cariAnggotaByUname,
  cekIdTeleAda,
  tambahAnggota,
  ubahAnggota,
  hapusAnggota
};
