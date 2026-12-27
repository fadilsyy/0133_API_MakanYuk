const pool = require('../config/db');
const { buatPolaLike } = require('../utils/validasi');

const ambilPeriodeAktif = async (koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT periode_id, tahun_ajaran, semester
     FROM periode_akademik
     ORDER BY tahun_ajaran DESC, FIELD(semester, 'Genap', 'Ganjil') ASC
     LIMIT 1`
  );

  return baris.length > 0 ? baris[0] : null;
};

const daftarPeriode = async (q = '', koneksi = pool) => {
  const kondisi = [];
  const parameter = [];

  if (q) {
    const pola = buatPolaLike(q);
    kondisi.push('(periode_id LIKE ? OR tahun_ajaran LIKE ? OR semester LIKE ?)');
    parameter.push(pola, pola, pola);
  }

  const where = kondisi.length > 0 ? `WHERE ${kondisi.join(' AND ')}` : '';
  const [baris] = await koneksi.query(
    `SELECT periode_id, tahun_ajaran, semester
     FROM periode_akademik
     ${where}
     ORDER BY tahun_ajaran DESC, FIELD(semester, 'Genap', 'Ganjil') ASC`,
    parameter
  );

  return baris;
};

const cariById = async (periodeId, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT periode_id, tahun_ajaran, semester
     FROM periode_akademik
     WHERE periode_id = ?
     LIMIT 1`,
    [periodeId]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariBySemesterTahun = async (semester, tahunAjaran, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT periode_id, tahun_ajaran, semester
     FROM periode_akademik
     WHERE semester = ? AND tahun_ajaran = ?
     LIMIT 1`,
    [semester, tahunAjaran]
  );

  return baris.length > 0 ? baris[0] : null;
};

const ambilNomorIdBerikutnya = async (koneksi) => {
  const [barisMaks] = await koneksi.query(
    'SELECT MAX(CAST(SUBSTRING(periode_id, 4) AS UNSIGNED)) AS maks_id FROM periode_akademik FOR UPDATE'
  );

  return Number(barisMaks[0]?.maks_id || 0) + 1;
};

const tambahPeriode = async ({ periodeId, tahunAjaran, semester }, koneksi) => {
  await koneksi.query(
    'INSERT INTO periode_akademik (periode_id, tahun_ajaran, semester) VALUES (?, ?, ?)',
    [periodeId, tahunAjaran, semester]
  );
};

const ubahPeriode = async (periodeId, { tahunAjaran, semester }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'UPDATE periode_akademik SET tahun_ajaran = ?, semester = ? WHERE periode_id = ?',
    [tahunAjaran, semester, periodeId]
  );

  return hasil.affectedRows;
};

const dipakaiDiTransaksi = async (periodeId, koneksi = pool) => {
  const [[barisPenugasan], [barisPengambilan]] = await Promise.all([
    koneksi.query(
      'SELECT penugasan_id FROM penugasan WHERE periode_id = ? LIMIT 1',
      [periodeId]
    ),
    koneksi.query(
      'SELECT pengambilan_id FROM pengambilan_harian WHERE periode_id = ? LIMIT 1',
      [periodeId]
    )
  ]);

  return barisPenugasan.length > 0 || barisPengambilan.length > 0;
};

const hapusPeriode = async (periodeId, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM periode_akademik WHERE periode_id = ?',
    [periodeId]
  );

  return hasil.affectedRows;
};

module.exports = {
  ambilPeriodeAktif,
  daftarPeriode,
  cariById,
  cariBySemesterTahun,
  ambilNomorIdBerikutnya,
  tambahPeriode,
  ubahPeriode,
  dipakaiDiTransaksi,
  hapusPeriode
};
