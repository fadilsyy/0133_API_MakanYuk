const pool = require('../../config/db');

const DATA_PERIODE = [
  ['PR-001', '2024/2025', 'Genap'],
  ['PR-002', '2025/2026', 'Ganjil'],
  ['PR-003', '2025/2026', 'Genap'],
  ['PR-004', '2026/2027', 'Ganjil']
];

const seedPeriodeAkademik = async () => {
  let ditambahkan = 0;

  for (const [periodeId, tahunAjaran, semester] of DATA_PERIODE) {
    const [hasil] = await pool.query(
      'INSERT IGNORE INTO periode_akademik (periode_id, tahun_ajaran, semester) VALUES (?, ?, ?)',
      [periodeId, tahunAjaran, semester]
    );
    ditambahkan += hasil.affectedRows;
  }

  return `${ditambahkan} periode akademik ditambahkan (${DATA_PERIODE.length - ditambahkan} dilewati).`;
};

module.exports = seedPeriodeAkademik;
