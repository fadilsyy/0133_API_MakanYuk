const pool = require('../../config/db');
const {
  namaHariWIB,
  tanggalHariIniWIB,
  waktuSekarangWIB
} = require('../../utils/waktu');

const seedPengambilanHarian = async () => {
  const [[hitung]] = await pool.query('SELECT COUNT(*) AS jumlah FROM pengambilan_harian');
  if (Number(hitung.jumlah) > 0) {
    return 'Tabel pengambilan_harian sudah berisi data, dilewati.';
  }

  const hariIni = namaHariWIB();
  if (hariIni === 'Minggu') {
    return 'Hari ini Minggu, sampel pengambilan_harian dilewati.';
  }

  const tanggalHariIni = tanggalHariIniWIB();
  const waktuAmbil = waktuSekarangWIB().slice(11);
  const [target] = await pool.query(
    `SELECT DISTINCT pn.person_id
     FROM penugasan pn
     INNER JOIN person p ON p.person_id = pn.person_id
     WHERE pn.periode_id = ? AND pn.hari = ? AND p.status = ?
     ORDER BY pn.person_id ASC
     LIMIT 2`,
    ['PR-001', hariIni, 'Aktif']
  );

  if (target.length === 0) {
    return 'Tidak ada penugasan aktif untuk hari ini, dilewati.';
  }

  const baris = target.map((item, i) => [
    `PG-${String(i + 1).padStart(3, '0')}`,
    item.person_id,
    'PR-001',
    tanggalHariIni,
    waktuAmbil
  ]);

  await pool.query(
    'INSERT INTO pengambilan_harian (pengambilan_id, person_id, periode_id, tanggal, waktu_ambil) VALUES ?',
    [baris]
  );

  return `${baris.length} sampel pengambilan harian (${tanggalHariIni} ${waktuAmbil}) ditambahkan.`;
};

module.exports = seedPengambilanHarian;
