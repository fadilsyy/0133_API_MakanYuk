const pool = require('../../config/db');

const DATA_MATAKULIAH = [
  ['MK-001', 'IF101', 'Algoritma dan Pemrograman'],
  ['MK-002', 'IF201', 'Struktur Data'],
  ['MK-003', 'IF202', 'Basis Data'],
  ['MK-004', 'IF203', 'Pemrograman Web'],
  ['MK-005', 'IF301', 'Jaringan Komputer'],
  ['MK-006', 'IF302', 'Sistem Operasi'],
  ['MK-007', 'IF303', 'Pemrograman Aplikasi Mobile'],
  ['MK-008', 'IF304', 'Rekayasa Perangkat Lunak']
];

const seedMatakuliah = async () => {
  let ditambahkan = 0;

  for (const [matakuliahId, kodeMk, namaMatakuliah] of DATA_MATAKULIAH) {
    const [hasil] = await pool.query(
      'INSERT IGNORE INTO matakuliah (matakuliah_id, kode_mk, nama_matakuliah) VALUES (?, ?, ?)',
      [matakuliahId, kodeMk, namaMatakuliah]
    );
    ditambahkan += hasil.affectedRows;
  }

  return `${ditambahkan} mata kuliah ditambahkan (${DATA_MATAKULIAH.length - ditambahkan} dilewati).`;
};

module.exports = seedMatakuliah;
