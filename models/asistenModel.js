const pool = require('../config/db');

const daftarByPeran = async (peranDb, q, koneksi = pool) => {
  if (q) {
    const pola = `%${q}%`;
    const [baris] = await koneksi.query(
      `SELECT uname, nama, id_tele, status
       FROM asisten
       WHERE peran = ?
         AND (uname LIKE ? OR nama LIKE ? OR id_tele LIKE ?)
       ORDER BY nama ASC`,
      [peranDb, pola, pola, pola]
    );

    return baris;
  }

  const [baris] = await koneksi.query(
    `SELECT uname, nama, id_tele, status
     FROM asisten
     WHERE peran = ?
     ORDER BY nama ASC`,
    [peranDb]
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
  if (kecualikanUname) {
    const [baris] = await koneksi.query(
      'SELECT uname FROM asisten WHERE id_tele = ? AND uname <> ? LIMIT 1',
      [idTele, kecualikanUname]
    );

    return baris.length > 0;
  }

  const [baris] = await koneksi.query(
    'SELECT uname FROM asisten WHERE id_tele = ? LIMIT 1',
    [idTele]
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
