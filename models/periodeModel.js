const pool = require('../config/db');

const ambilPeriodeAktif = async (koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT periode_id, tahun_ajaran, semester
     FROM periode_akademik
     ORDER BY tahun_ajaran DESC, FIELD(semester, 'Genap', 'Ganjil') ASC
     LIMIT 1`
  );

  return baris.length > 0 ? baris[0] : null;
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

module.exports = {
  ambilPeriodeAktif,
  cariById,
  cariBySemesterTahun
};
