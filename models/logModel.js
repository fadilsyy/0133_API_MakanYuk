const pool = require('../config/db');
const { buatPolaLike } = require('../utils/validasi');

const EKSPRESI_HARI_SQL = `CASE DAYOFWEEK(l.waktu_kirim)
  WHEN 1 THEN 'Minggu'
  WHEN 2 THEN 'Senin'
  WHEN 3 THEN 'Selasa'
  WHEN 4 THEN 'Rabu'
  WHEN 5 THEN 'Kamis'
  WHEN 6 THEN 'Jumat'
  WHEN 7 THEN 'Sabtu'
END`;

const daftarLog = async ({ batasWaktu, batasMaksWaktu, q }, koneksi = pool) => {
  let sql = `SELECT
      l.id_log,
      l.person_id,
      p.uname,
      p.nama,
      l.waktu_kirim,
      l.keterangan
    FROM log_broadcast l
    LEFT JOIN person p ON p.person_id = l.person_id`;

  const kondisi = [];
  const parameter = [];

  if (batasWaktu) {
    kondisi.push('l.waktu_kirim >= ?');
    parameter.push(batasWaktu);
  }

  if (batasMaksWaktu) {
    kondisi.push('l.waktu_kirim <= ?');
    parameter.push(batasMaksWaktu);
  }

  if (q) {
    const pola = buatPolaLike(q);
    kondisi.push(`(p.uname LIKE ? OR p.nama LIKE ? OR ${EKSPRESI_HARI_SQL} LIKE ?)`);
    parameter.push(pola, pola, pola);
  }

  if (kondisi.length > 0) {
    sql += ` WHERE ${kondisi.join(' AND ')}`;
  }

  sql += ' ORDER BY l.waktu_kirim DESC, l.id_log DESC';

  const [baris] = await koneksi.query(sql, parameter);
  return baris;
};

const cariById = async (idLog, koneksi = pool) => {
  const [baris] = await koneksi.query(
    'SELECT id_log, waktu_kirim FROM log_broadcast WHERE id_log = ? LIMIT 1',
    [idLog]
  );

  return baris.length > 0 ? baris[0] : null;
};

const daftarByIds = async (daftarId, koneksi = pool) => {
  if (daftarId.length === 0) {
    return [];
  }

  const [baris] = await koneksi.query(
    'SELECT id_log, waktu_kirim FROM log_broadcast WHERE id_log IN (?)',
    [daftarId]
  );

  return baris;
};

const cariDetailById = async (idLog, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT
      l.id_log,
      l.person_id,
      p.uname,
      p.nama,
      l.waktu_kirim,
      l.keterangan
    FROM log_broadcast l
    LEFT JOIN person p ON p.person_id = l.person_id
    WHERE l.id_log = ?
    LIMIT 1`,
    [idLog]
  );

  return baris.length > 0 ? baris[0] : null;
};

const tambahLog = async ({ personId, waktuKirim, keterangan }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'INSERT INTO log_broadcast (person_id, waktu_kirim, keterangan) VALUES (?, ?, ?)',
    [personId, waktuKirim, keterangan]
  );

  return hasil.insertId;
};

const ubahKeterangan = async (idLog, keterangan, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'UPDATE log_broadcast SET keterangan = ? WHERE id_log = ?',
    [keterangan, idLog]
  );

  return hasil.affectedRows;
};

const hapusById = async (idLog, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM log_broadcast WHERE id_log = ?',
    [idLog]
  );

  return hasil.affectedRows;
};

const hapusByIds = async (daftarId, koneksi = pool) => {
  if (daftarId.length === 0) {
    return 0;
  }

  const [hasil] = await koneksi.query(
    'DELETE FROM log_broadcast WHERE id_log IN (?)',
    [daftarId]
  );

  return hasil.affectedRows;
};

const hapusByPersonId = async (personId, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM log_broadcast WHERE person_id = ?',
    [personId]
  );

  return hasil.affectedRows;
};

const adaTransaksiBaruByPersonId = async (
  personId,
  batasDuaBelasBulan,
  koneksi = pool
) => {
  const [baris] = await koneksi.query(
    'SELECT id_log FROM log_broadcast WHERE person_id = ? AND waktu_kirim > ? LIMIT 1',
    [personId, batasDuaBelasBulan]
  );

  return baris.length > 0;
};

const hapusLogSebelum = async (batasWaktu, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM log_broadcast WHERE waktu_kirim < ?',
    [batasWaktu]
  );

  return hasil.affectedRows;
};

module.exports = {
  daftarLog,
  cariById,
  daftarByIds,
  cariDetailById,
  tambahLog,
  ubahKeterangan,
  hapusById,
  hapusByIds,
  hapusByPersonId,
  adaTransaksiBaruByPersonId,
  hapusLogSebelum
};
