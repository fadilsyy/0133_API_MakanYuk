const pool = require('../../config/db');
const { namaHariWIB, tanggalHariIniWIB } = require('../../utils/waktu');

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
  const [target] = await pool.query(
    `SELECT DISTINCT ph.uname
     FROM penugasan_hari ph
     INNER JOIN asisten a ON a.uname = ph.uname
     WHERE ph.periode_id = ? AND ph.hari = ? AND a.status = ?
     ORDER BY ph.uname ASC
     LIMIT 2`,
    ['PR-001', hariIni, 'Aktif']
  );

  if (target.length === 0) {
    return 'Tidak ada penugasan aktif untuk hari ini, dilewati.';
  }

  let ditambahkan = 0;
  for (let i = 0; i < target.length; i += 1) {
    const pengambilanId = `PG-${String(i + 1).padStart(3, '0')}`;
    await pool.query(
      'INSERT INTO pengambilan_harian (pengambilan_id, uname, periode_id, tanggal) VALUES (?, ?, ?, ?)',
      [pengambilanId, target[i].uname, 'PR-001', tanggalHariIni]
    );
    ditambahkan += 1;
  }

  return `${ditambahkan} sampel pengambilan harian (${tanggalHariIni}) ditambahkan.`;
};

module.exports = seedPengambilanHarian;
