const pool = require('../config/db');
const { buatPolaLike } = require('../utils/validasi');

const daftarMatakuliah = async (q = '', koneksi = pool) => {
  const kondisi = [];
  const parameter = [];

  if (q) {
    const pola = buatPolaLike(q);
    kondisi.push('(kode_mk LIKE ? OR nama_matakuliah LIKE ?)');
    parameter.push(pola, pola);
  }

  const where = kondisi.length > 0 ? `WHERE ${kondisi.join(' AND ')}` : '';
  const [baris] = await koneksi.query(
    `SELECT kode_mk, nama_matakuliah
     FROM matakuliah
     ${where}
     ORDER BY nama_matakuliah ASC, kode_mk ASC`,
    parameter
  );

  return baris;
};

const cariByKode = async (kodeMk, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT kode_mk, nama_matakuliah
     FROM matakuliah
     WHERE kode_mk = ?
     LIMIT 1`,
    [kodeMk]
  );

  return baris.length > 0 ? baris[0] : null;
};

const tambahMatakuliah = async ({ kodeMk, namaMatakuliah }, koneksi = pool) => {
  await koneksi.query(
    'INSERT INTO matakuliah (kode_mk, nama_matakuliah) VALUES (?, ?)',
    [kodeMk, namaMatakuliah]
  );
};

const ubahMatakuliah = async (kodeMk, { namaMatakuliah }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'UPDATE matakuliah SET nama_matakuliah = ? WHERE kode_mk = ?',
    [namaMatakuliah, kodeMk]
  );

  return hasil.affectedRows;
};

const dipakaiDiPenugasan = async (kodeMk, koneksi = pool) => {
  const [baris] = await koneksi.query(
    'SELECT penugasan_id FROM penugasan WHERE kode_mk = ? LIMIT 1',
    [kodeMk]
  );

  return baris.length > 0;
};

const hapusMatakuliah = async (kodeMk, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM matakuliah WHERE kode_mk = ?',
    [kodeMk]
  );

  return hasil.affectedRows;
};

module.exports = {
  daftarMatakuliah,
  cariByKode,
  tambahMatakuliah,
  ubahMatakuliah,
  dipakaiDiPenugasan,
  hapusMatakuliah
};
