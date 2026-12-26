const pool = require('../../config/db');

const DATA_MATAKULIAH = [
  ['IF101', 'Algoritma dan Pemrograman'],
  ['IF201', 'Struktur Data'],
  ['IF202', 'Basis Data'],
  ['IF203', 'Pemrograman Web'],
  ['IF301', 'Jaringan Komputer'],
  ['IF302', 'Sistem Operasi'],
  ['IF303', 'Pemrograman Aplikasi Mobile'],
  ['IF304', 'Rekayasa Perangkat Lunak']
];

const seedMatakuliah = async () => {
  const [hasil] = await pool.query(
    'INSERT IGNORE INTO matakuliah (kode_mk, nama_matakuliah) VALUES ?',
    [DATA_MATAKULIAH]
  );

  const ditambahkan = hasil.affectedRows;
  return `${ditambahkan} mata kuliah ditambahkan (${DATA_MATAKULIAH.length - ditambahkan} dilewati).`;
};

module.exports = seedMatakuliah;
