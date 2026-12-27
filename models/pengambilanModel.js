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

const ambilNomorIdBerikutnya = async (koneksi) => {
  const [barisMaks] = await koneksi.query(
    'SELECT MAX(CAST(SUBSTRING(pengambilan_id, 4) AS UNSIGNED)) AS maks_id FROM pengambilan_harian FOR UPDATE'
  );

  return Number(barisMaks[0]?.maks_id || 0) + 1;
};

const catatPengambilan = async (
  { pengambilanId, personId, periodeId, tanggal, waktuAmbil },
  koneksi
) => {
  await koneksi.query(
    `INSERT INTO pengambilan_harian (
      pengambilan_id, person_id, periode_id, tanggal, waktu_ambil
    ) VALUES (?, ?, ?, ?, ?)`,
    [pengambilanId, personId, periodeId, tanggal, waktuAmbil]
  );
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
  ambilNomorIdBerikutnya,
  catatPengambilan,
  adaTransaksiBaruByPersonId,
  hapusByPersonId
};
