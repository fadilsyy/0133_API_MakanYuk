const pool = require('../config/db');

const cariById = async (matakuliahId, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT matakuliah_id, kode_mk, nama_matakuliah
     FROM matakuliah
     WHERE matakuliah_id = ?
     LIMIT 1`,
    [matakuliahId]
  );

  return baris.length > 0 ? baris[0] : null;
};

module.exports = {
  cariById
};
