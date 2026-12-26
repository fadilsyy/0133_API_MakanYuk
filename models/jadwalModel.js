const pool = require('../config/db');

const daftarJadwal = async ({ periodeId, q }, koneksi = pool) => {
  let sql = `SELECT
      p.penugasan_id,
      p.uname,
      a.nama,
      CASE WHEN a.peran = 'Asisten Dosen' THEN 'Asisten' ELSE a.peran END AS jenis,
      p.matakuliah_id,
      mk.kode_mk,
      mk.nama_matakuliah,
      p.hari,
      p.periode_id,
      pa.tahun_ajaran,
      pa.semester
    FROM penugasan_hari p
    INNER JOIN asisten a ON a.uname = p.uname
    INNER JOIN matakuliah mk ON mk.matakuliah_id = p.matakuliah_id
    INNER JOIN periode_akademik pa ON pa.periode_id = p.periode_id
    WHERE p.periode_id = ?`;

  const parameter = [periodeId];
  if (q) {
    const pola = `%${q}%`;
    sql += ' AND (a.nama LIKE ? OR p.hari LIKE ? OR mk.kode_mk LIKE ? OR mk.nama_matakuliah LIKE ?)';
    parameter.push(pola, pola, pola, pola);
  }

  sql +=
    " ORDER BY FIELD(p.hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC, a.nama ASC, mk.kode_mk ASC";

  const [baris] = await koneksi.query(sql, parameter);
  return baris;
};

const cariJadwalSpesifik = async (
  { uname, hari, matakuliahId, periodeId },
  koneksi = pool
) => {
  let sql = `SELECT
      p.penugasan_id,
      p.uname,
      p.matakuliah_id,
      mk.kode_mk,
      mk.nama_matakuliah,
      p.hari,
      p.periode_id,
      pa.tahun_ajaran,
      pa.semester,
      a.nama,
      CASE WHEN a.peran = 'Asisten Dosen' THEN 'Asisten' ELSE a.peran END AS jenis
    FROM penugasan_hari p
    INNER JOIN asisten a ON a.uname = p.uname
    INNER JOIN matakuliah mk ON mk.matakuliah_id = p.matakuliah_id
    INNER JOIN periode_akademik pa ON pa.periode_id = p.periode_id
    WHERE p.uname = ? AND p.hari = ?`;
  const parameter = [uname, hari];

  if (matakuliahId) {
    sql += ' AND p.matakuliah_id = ?';
    parameter.push(matakuliahId);
  }

  if (periodeId) {
    sql += ' AND p.periode_id = ?';
    parameter.push(periodeId);
  }

  sql +=
    " ORDER BY pa.tahun_ajaran DESC, FIELD(pa.semester, 'Genap', 'Ganjil') ASC, p.penugasan_id DESC LIMIT 1";

  const [baris] = await koneksi.query(sql, parameter);
  return baris.length > 0 ? baris[0] : null;
};

const cekDuplikat = async (
  { uname, matakuliahId, hari, periodeId, kecualikanPenugasanId = null },
  koneksi = pool
) => {
  if (kecualikanPenugasanId) {
    const [baris] = await koneksi.query(
      `SELECT penugasan_id
       FROM penugasan_hari
       WHERE uname = ? AND matakuliah_id = ? AND hari = ? AND periode_id = ? AND penugasan_id <> ?
       LIMIT 1`,
      [uname, matakuliahId, hari, periodeId, kecualikanPenugasanId]
    );

    return baris.length > 0;
  }

  const [baris] = await koneksi.query(
    `SELECT penugasan_id
     FROM penugasan_hari
     WHERE uname = ? AND matakuliah_id = ? AND hari = ? AND periode_id = ?
     LIMIT 1`,
    [uname, matakuliahId, hari, periodeId]
  );

  return baris.length > 0;
};

const ambilNomorIdBerikutnya = async (koneksi) => {
  const [barisMaks] = await koneksi.query(
    'SELECT MAX(CAST(SUBSTRING(penugasan_id, 4) AS UNSIGNED)) AS maks_id FROM penugasan_hari FOR UPDATE'
  );

  return Number(barisMaks[0]?.maks_id || 0) + 1;
};

const tambahJadwal = async (
  { penugasanId, uname, matakuliahId, periodeId, hari },
  koneksi
) => {
  await koneksi.query(
    'INSERT INTO penugasan_hari (penugasan_id, uname, matakuliah_id, periode_id, hari) VALUES (?, ?, ?, ?, ?)',
    [penugasanId, uname, matakuliahId, periodeId, hari]
  );
};

const ubahJadwal = async (penugasanId, { hari, matakuliahId }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'UPDATE penugasan_hari SET hari = ?, matakuliah_id = ? WHERE penugasan_id = ?',
    [hari, matakuliahId, penugasanId]
  );

  return hasil.affectedRows;
};

const hapusJadwal = async ({ uname, hari, matakuliahId, periodeId }, koneksi = pool) => {
  let sql = 'DELETE FROM penugasan_hari WHERE uname = ? AND hari = ?';
  const parameter = [uname, hari];

  if (matakuliahId) {
    sql += ' AND matakuliah_id = ?';
    parameter.push(matakuliahId);
  }

  if (periodeId) {
    sql += ' AND periode_id = ?';
    parameter.push(periodeId);
  }

  const [hasil] = await koneksi.query(sql, parameter);
  return hasil.affectedRows;
};

const hitungRingkasanHariIni = async ({ hari, periodeId }, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT COUNT(DISTINCT p.uname) AS jumlah
     FROM penugasan_hari p
     INNER JOIN asisten a ON a.uname = p.uname
     WHERE p.hari = ? AND p.periode_id = ? AND a.status = ?`,
    [hari, periodeId, 'Aktif']
  );

  return Number(baris[0]?.jumlah || 0);
};

const daftarHariMengajar = async (uname, periodeId, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT DISTINCT hari
     FROM penugasan_hari
     WHERE uname = ? AND periode_id = ?
     ORDER BY FIELD(hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC`,
    [uname, periodeId]
  );

  return baris.map((item) => item.hari);
};

const hitungJumlahPeriode = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    'SELECT COUNT(DISTINCT periode_id) AS jumlah FROM penugasan_hari WHERE uname = ?',
    [uname]
  );

  return Number(baris[0]?.jumlah || 0);
};

const hapusByUname = async (uname, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM penugasan_hari WHERE uname = ?',
    [uname]
  );

  return hasil.affectedRows;
};

module.exports = {
  daftarJadwal,
  cariJadwalSpesifik,
  cekDuplikat,
  ambilNomorIdBerikutnya,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal,
  hitungRingkasanHariIni,
  daftarHariMengajar,
  hitungJumlahPeriode,
  hapusByUname
};
