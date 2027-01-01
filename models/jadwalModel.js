const pool = require('../config/db');
const { buatPolaLike } = require('../utils/validasi');

const EKSP_ADA_TRANSAKSI = `(
      EXISTS (
        SELECT 1 FROM pengambilan_harian pg
        WHERE pg.person_id = pn.person_id AND pg.periode_id = pn.periode_id
      )
      OR EXISTS (
        SELECT 1 FROM log_broadcast lb
        WHERE lb.person_id = pn.person_id
      )
    ) AS ada_transaksi`;

const SELECT_JADWAL_DASAR = `SELECT
      pn.penugasan_id,
      pn.person_id,
      p.uname,
      p.nama,
      CASE WHEN p.jenis_personel = 'Asisten Dosen' THEN 'Asisten' ELSE p.jenis_personel END AS jenis,
      p.status,
      pn.kode_mk,
      mk.nama_matakuliah,
      pn.hari,
      pn.periode_id,
      pa.tahun_ajaran,
      pa.semester,
      pn.created_at,
      ${EKSP_ADA_TRANSAKSI}
    FROM penugasan pn
    INNER JOIN person p ON p.person_id = pn.person_id
    INNER JOIN matakuliah mk ON mk.kode_mk = pn.kode_mk
    INNER JOIN periode_akademik pa ON pa.periode_id = pn.periode_id`;

const daftarJadwal = async ({ periodeId, uname, q }, koneksi = pool) => {
  const kondisi = ['pn.periode_id = ?', "p.status = 'Aktif'"];
  const parameter = [periodeId];

  if (uname) {
    kondisi.push('p.uname = ?');
    parameter.push(uname);
  }

  if (q) {
    const pola = buatPolaLike(q);
    kondisi.push(
      '(p.uname LIKE ? OR p.nama LIKE ? OR pn.hari LIKE ? OR pn.kode_mk LIKE ? OR mk.nama_matakuliah LIKE ?)'
    );
    parameter.push(pola, pola, pola, pola, pola);
  }

  const [baris] = await koneksi.query(
    `${SELECT_JADWAL_DASAR}
     WHERE ${kondisi.join(' AND ')}
     ORDER BY FIELD(pn.hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC, p.nama ASC, pn.kode_mk ASC`,
    parameter
  );
  return baris;
};

const cariJadwalSpesifik = async (
  { uname, hari, kodeMk, periodeId },
  koneksi = pool
) => {
  const kondisi = ['p.uname = ?', 'pn.hari = ?'];
  const parameter = [uname, hari];

  if (kodeMk) {
    kondisi.push('pn.kode_mk = ?');
    parameter.push(kodeMk);
  }

  if (periodeId) {
    kondisi.push('pn.periode_id = ?');
    parameter.push(periodeId);
  }

  const [baris] = await koneksi.query(
    `${SELECT_JADWAL_DASAR}
     WHERE ${kondisi.join(' AND ')}
     ORDER BY pa.tahun_ajaran DESC, FIELD(pa.semester, 'Genap', 'Ganjil') ASC, pn.penugasan_id DESC
     LIMIT 1`,
    parameter
  );
  return baris.length > 0 ? baris[0] : null;
};

const daftarPenugasanPadaPeriode = async (
  { periodeId, daftarPersonId },
  koneksi = pool
) => {
  if (!periodeId || daftarPersonId.length === 0) {
    return [];
  }

  const [baris] = await koneksi.query(
    `SELECT person_id, kode_mk, hari
     FROM penugasan
     WHERE periode_id = ? AND person_id IN (?)`,
    [periodeId, daftarPersonId]
  );

  return baris;
};

const cekDuplikat = async (
  { personId, kodeMk, hari, periodeId, kecualikanPenugasanId = null },
  koneksi = pool
) => {
  const kondisi = ['person_id = ?', 'kode_mk = ?', 'hari = ?', 'periode_id = ?'];
  const parameter = [personId, kodeMk, hari, periodeId];

  if (kecualikanPenugasanId) {
    kondisi.push('penugasan_id <> ?');
    parameter.push(kecualikanPenugasanId);
  }

  const [baris] = await koneksi.query(
    `SELECT penugasan_id
     FROM penugasan
     WHERE ${kondisi.join(' AND ')}
     LIMIT 1`,
    parameter
  );

  return baris.length > 0;
};

const ambilNomorIdBerikutnya = async (koneksi) => {
  const [barisMaks] = await koneksi.query(
    'SELECT MAX(CAST(SUBSTRING(penugasan_id, 4) AS UNSIGNED)) AS maks_id FROM penugasan FOR UPDATE'
  );

  return Number(barisMaks[0]?.maks_id || 0) + 1;
};

const tambahJadwal = async (
  { penugasanId, personId, kodeMk, periodeId, hari, createdAt },
  koneksi
) => {
  await koneksi.query(
    'INSERT INTO penugasan (penugasan_id, person_id, kode_mk, periode_id, hari, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [penugasanId, personId, kodeMk, periodeId, hari, createdAt]
  );
};

const daftarTargetHapus = async (
  { uname, hari, kodeMk, periodeId },
  koneksi = pool
) => {
  const kondisi = ['p.uname = ?', 'pn.hari = ?'];
  const parameter = [uname, hari];

  if (kodeMk) {
    kondisi.push('pn.kode_mk = ?');
    parameter.push(kodeMk);
  }

  if (periodeId) {
    kondisi.push('pn.periode_id = ?');
    parameter.push(periodeId);
  }

  const [baris] = await koneksi.query(
    `SELECT pn.penugasan_id, pn.created_at, ${EKSP_ADA_TRANSAKSI}
     FROM penugasan pn
     INNER JOIN person p ON p.person_id = pn.person_id
     WHERE ${kondisi.join(' AND ')}`,
    parameter
  );
  return baris;
};

const cekAdaTransaksi = async (personId, periodeId, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT (
       EXISTS (
         SELECT 1 FROM pengambilan_harian
         WHERE person_id = ? AND periode_id = ?
       )
       OR EXISTS (
         SELECT 1 FROM log_broadcast
         WHERE person_id = ?
       )
     ) AS ada`,
    [personId, periodeId, personId]
  );

  return Boolean(baris[0]?.ada);
};

const adaTransaksiBaruByPersonId = async (
  personId,
  batasDuaBelasBulan,
  koneksi = pool
) => {
  const [baris] = await koneksi.query(
    'SELECT penugasan_id FROM penugasan WHERE person_id = ? AND created_at > ? LIMIT 1',
    [personId, batasDuaBelasBulan]
  );

  return baris.length > 0;
};

const ubahJadwal = async (penugasanId, { hari, kodeMk }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'UPDATE penugasan SET hari = ?, kode_mk = ? WHERE penugasan_id = ?',
    [hari, kodeMk, penugasanId]
  );

  return hasil.affectedRows;
};

const hapusByIds = async (daftarId, koneksi = pool) => {
  if (daftarId.length === 0) {
    return 0;
  }

  const [hasil] = await koneksi.query(
    'DELETE FROM penugasan WHERE penugasan_id IN (?)',
    [daftarId]
  );
  return hasil.affectedRows;
};

const daftarByIds = async (daftarId, koneksi = pool) => {
  if (daftarId.length === 0) {
    return [];
  }

  const [baris] = await koneksi.query(
    `SELECT pn.penugasan_id, pn.created_at, ${EKSP_ADA_TRANSAKSI}
     FROM penugasan pn
     WHERE pn.penugasan_id IN (?)`,
    [daftarId]
  );
  return baris;
};

const hitungRingkasanHariIni = async ({ hari, periodeId }, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT COUNT(DISTINCT pn.person_id) AS jumlah
     FROM penugasan pn
     INNER JOIN person p ON p.person_id = pn.person_id
     WHERE pn.hari = ? AND pn.periode_id = ? AND p.status = ?`,
    [hari, periodeId, 'Aktif']
  );

  return Number(baris[0]?.jumlah || 0);
};

const daftarHariMengajar = async (personId, periodeId, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT DISTINCT hari
     FROM penugasan
     WHERE person_id = ? AND periode_id = ?
     ORDER BY FIELD(hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC`,
    [personId, periodeId]
  );

  return baris.map((item) => item.hari);
};

const hitungJumlahPeriode = async (personId, koneksi = pool) => {
  const [baris] = await koneksi.query(
    'SELECT COUNT(DISTINCT periode_id) AS jumlah FROM penugasan WHERE person_id = ?',
    [personId]
  );

  return Number(baris[0]?.jumlah || 0);
};

const hapusByPersonId = async (personId, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM penugasan WHERE person_id = ?',
    [personId]
  );

  return hasil.affectedRows;
};

module.exports = {
  daftarJadwal,
  cariJadwalSpesifik,
  daftarPenugasanPadaPeriode,
  cekDuplikat,
  ambilNomorIdBerikutnya,
  tambahJadwal,
  daftarTargetHapus,
  cekAdaTransaksi,
  adaTransaksiBaruByPersonId,
  ubahJadwal,
  daftarByIds,
  hapusByIds,
  hitungRingkasanHariIni,
  daftarHariMengajar,
  hitungJumlahPeriode,
  hapusByPersonId
};
