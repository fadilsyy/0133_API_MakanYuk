const pool = require('../config/db');

const sudahMengambilPadaTanggal = async (personId, tanggal, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT pengambilan_id
     FROM pengambilan_harian
     WHERE person_id = ? AND tanggal = ?
     LIMIT 1`,
    [personId, tanggal]
  );

  return baris.length > 0;
};

const adaTransaksiBaruByPersonId = async (
  personId,
  batasTanggalDuaBelasBulan,
  koneksi = pool
) => {
  const [baris] = await koneksi.query(
    'SELECT pengambilan_id FROM pengambilan_harian WHERE person_id = ? AND tanggal > ? LIMIT 1',
    [personId, batasTanggalDuaBelasBulan]
  );

  return baris.length > 0;
};

const hapusByPersonId = async (personId, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM pengambilan_harian WHERE person_id = ?',
    [personId]
  );

  return hasil.affectedRows;
};

module.exports = {
  sudahMengambilPadaTanggal,
  adaTransaksiBaruByPersonId,
  hapusByPersonId
};
