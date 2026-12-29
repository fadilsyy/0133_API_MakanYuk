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

const hitungSudahMengambilPadaTanggal = async (
  { hari, tanggal, periodeId },
  koneksi = pool
) => {
  const [baris] = await koneksi.query(
    `SELECT COUNT(DISTINCT pg.person_id) AS jumlah
     FROM pengambilan_harian pg
     INNER JOIN (
       SELECT DISTINCT pn.person_id
       FROM penugasan pn
       WHERE pn.hari = ? AND pn.periode_id = ?
     ) j ON j.person_id = pg.person_id
     INNER JOIN person p ON p.person_id = pg.person_id
     WHERE pg.tanggal = ? AND pg.periode_id = ? AND p.status = ?`,
    [hari, periodeId, tanggal, periodeId, 'Aktif']
  );

  return Number(baris[0]?.jumlah || 0);
};

const daftarStatusPengambilanHariIni = async (
  { hari, tanggal, periodeId },
  koneksi = pool
) => {
  const [baris] = await koneksi.query(
    `SELECT
       p.uname,
       p.nama,
       CASE WHEN p.jenis_personel = 'Asisten Dosen' THEN 'Asisten' ELSE p.jenis_personel END AS jenis,
       CASE WHEN pg.pengambilan_id IS NOT NULL THEN 1 ELSE 0 END AS sudah_mengambil,
       pg.waktu_ambil
     FROM person p
     INNER JOIN (
       SELECT DISTINCT pn.person_id
       FROM penugasan pn
       WHERE pn.hari = ? AND pn.periode_id = ?
     ) j ON j.person_id = p.person_id
     LEFT JOIN pengambilan_harian pg
       ON pg.person_id = p.person_id AND pg.tanggal = ? AND pg.periode_id = ?
     WHERE p.status = ?
     ORDER BY sudah_mengambil ASC, p.nama ASC`,
    [hari, periodeId, tanggal, periodeId, 'Aktif']
  );

  return baris.map((item) => ({
    uname: item.uname,
    nama: item.nama,
    jenis: item.jenis,
    sudah_mengambil: Boolean(item.sudah_mengambil),
    waktu_ambil: item.waktu_ambil || null
  }));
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
  hitungSudahMengambilPadaTanggal,
  daftarStatusPengambilanHariIni,
  adaTransaksiBaruByPersonId,
  hapusByPersonId
};
