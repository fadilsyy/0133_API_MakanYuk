const pool = require('../config/db');
const { buatPolaLike } = require('../utils/validasi');

const SELECT_JADWAL_DASAR = `SELECT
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
      pa.semester,
      p.created_at
    FROM penugasan_hari p
    INNER JOIN asisten a ON a.uname = p.uname
    INNER JOIN matakuliah mk ON mk.matakuliah_id = p.matakuliah_id
    INNER JOIN periode_akademik pa ON pa.periode_id = p.periode_id`;

const daftarJadwal = async ({ periodeId, uname, q }, koneksi = pool) => {
  const kondisi = ['p.periode_id = ?'];
  const parameter = [periodeId];

  if (uname) {
    kondisi.push('p.uname = ?');
    parameter.push(uname);
  }

  if (q) {
    const pola = buatPolaLike(q);
    kondisi.push(
      '(p.uname LIKE ? OR a.nama LIKE ? OR p.hari LIKE ? OR mk.kode_mk LIKE ? OR mk.nama_matakuliah LIKE ?)'
    );
    parameter.push(pola, pola, pola, pola, pola);
  }

  const [baris] = await koneksi.query(
    `${SELECT_JADWAL_DASAR}
     WHERE ${kondisi.join(' AND ')}
     ORDER BY FIELD(p.hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC, a.nama ASC, mk.kode_mk ASC`,
    parameter
  );
  return baris;
};

const cariJadwalSpesifik = async (
  { uname, hari, matakuliahId, periodeId },
  koneksi = pool
) => {
  const kondisi = ['p.uname = ?', 'p.hari = ?'];
  const parameter = [uname, hari];

  if (matakuliahId) {
    kondisi.push('p.matakuliah_id = ?');
    parameter.push(matakuliahId);
  }

  if (periodeId) {
    kondisi.push('p.periode_id = ?');
    parameter.push(periodeId);
  }

  const [baris] = await koneksi.query(
    `${SELECT_JADWAL_DASAR}
     WHERE ${kondisi.join(' AND ')}
     ORDER BY pa.tahun_ajaran DESC, FIELD(pa.semester, 'Genap', 'Ganjil') ASC, p.penugasan_id DESC
     LIMIT 1`,
    parameter
  );
  return baris.length > 0 ? baris[0] : null;
};

const cekDuplikat = async (
  { uname, matakuliahId, hari, periodeId, kecualikanPenugasanId = null },
  koneksi = pool
) => {
  const kondisi = ['uname = ?', 'matakuliah_id = ?', 'hari = ?', 'periode_id = ?'];
  const parameter = [uname, matakuliahId, hari, periodeId];

  if (kecualikanPenugasanId) {
    kondisi.push('penugasan_id <> ?');
    parameter.push(kecualikanPenugasanId);
  }

  const [baris] = await koneksi.query(
    `SELECT penugasan_id
     FROM penugasan_hari
     WHERE ${kondisi.join(' AND ')}
     LIMIT 1`,
    parameter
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
  { penugasanId, uname, matakuliahId, periodeId, hari, createdAt },
  koneksi
) => {
  await koneksi.query(
    'INSERT INTO penugasan_hari (penugasan_id, uname, matakuliah_id, periode_id, hari, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [penugasanId, uname, matakuliahId, periodeId, hari, createdAt]
  );
};

const daftarTargetHapus = async (
  { uname, hari, matakuliahId, periodeId },
  koneksi = pool
) => {
  let sql = 'SELECT penugasan_id, created_at FROM penugasan_hari WHERE uname = ? AND hari = ?';
  const parameter = [uname, hari];

  if (matakuliahId) {
    sql += ' AND matakuliah_id = ?';
    parameter.push(matakuliahId);
  }

  if (periodeId) {
    sql += ' AND periode_id = ?';
    parameter.push(periodeId);
  }

  const [baris] = await koneksi.query(sql, parameter);
  return baris;
};

const adaTransaksiBaruByUname = async (
  uname,
  batasDuaBelasBulan,
  koneksi = pool
) => {
  const [baris] = await koneksi.query(
    'SELECT penugasan_id FROM penugasan_hari WHERE uname = ? AND created_at > ? LIMIT 1',
    [uname, batasDuaBelasBulan]
  );

  return baris.length > 0;
};

const ubahJadwal = async (penugasanId, { hari, matakuliahId }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'UPDATE penugasan_hari SET hari = ?, matakuliah_id = ? WHERE penugasan_id = ?',
    [hari, matakuliahId, penugasanId]
  );

  return hasil.affectedRows;
};

const hapusByIds = async (daftarId, koneksi = pool) => {
  if (daftarId.length === 0) {
    return 0;
  }

  const [hasil] = await koneksi.query(
    'DELETE FROM penugasan_hari WHERE penugasan_id IN (?)',
    [daftarId]
  );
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
  daftarTargetHapus,
  adaTransaksiBaruByUname,
  ubahJadwal,
  hapusByIds,
  hitungRingkasanHariIni,
  daftarHariMengajar,
  hitungJumlahPeriode,
  hapusByUname
};
