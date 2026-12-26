const pool = require('../config/db');

const sudahMengambilPadaTanggal = async (uname, tanggal, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT pengambilan_id
     FROM pengambilan_harian
     WHERE uname = ? AND tanggal = ?
     LIMIT 1`,
    [uname, tanggal]
  );

  return baris.length > 0;
};

const adaTransaksiBaruByUname = async (
  uname,
  batasTanggalDuaBelasBulan,
  koneksi = pool
) => {
  const [baris] = await koneksi.query(
    'SELECT pengambilan_id FROM pengambilan_harian WHERE uname = ? AND tanggal > ? LIMIT 1',
    [uname, batasTanggalDuaBelasBulan]
  );

  return baris.length > 0;
};

const hapusByUname = async (uname, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM pengambilan_harian WHERE uname = ?',
    [uname]
  );

  return hasil.affectedRows;
};

module.exports = {
  sudahMengambilPadaTanggal,
  adaTransaksiBaruByUname,
  hapusByUname
};
