const pool = require('../config/db');

const daftarMatakuliah = async (koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT kode_mk, nama_matakuliah
     FROM matakuliah
     ORDER BY nama_matakuliah ASC, kode_mk ASC`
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

module.exports = {
  daftarMatakuliah,
  cariByKode
};
