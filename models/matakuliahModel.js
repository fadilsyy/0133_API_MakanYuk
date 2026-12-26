const pool = require('../config/db');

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
  cariByKode
};
