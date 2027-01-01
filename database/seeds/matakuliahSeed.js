const pool = require('../../config/db');

// 50 mata kuliah: 35 wajib TI, 10 pilihan peminatan (SE & NS), dan 5 MKWU
const DATA_MATAKULIAH = [
  // Semester 1
  ['TI101', 'Fisika dan Elektronika Teknologi Informasi'],
  ['TI102', 'Matematika Teknologi Informasi 1'],
  ['TI103', 'Dasar Teknologi Informasi'],
  ['TI104', 'Logika Teknik Pemrograman'],
  ['TI105', 'Perancangan Basis Data'],
  ['TI106', 'Rekayasa Kebutuhan'],
  ['TI109', 'Bahasa Inggris Dasar'],
  // Semester 2
  ['TI201', 'Matematika Teknologi Informasi 2'],
  ['TI202', 'Algoritma dan Struktur Data'],
  ['TI203', 'Pemrograman Dasar'],
  ['TI204', 'Administrasi Basis Data'],
  ['TI205', 'Dasar Jaringan'],
  // Semester 3
  ['TI301', 'Probabilitas dan Statistika'],
  ['TI302', 'Pemrograman Multiplatform'],
  ['TI303', 'Implementasi Basis Data'],
  ['TI304', 'Switching dan Wireless'],
  ['TI305', 'Teknologi Server'],
  ['TI306', 'Perancangan Berorientasi Objek'],
  // Semester 4
  ['TI401', 'Pengembangan Desain Web'],
  ['TI402', 'Pengembangan Aplikasi Basis Data'],
  ['TI403', 'Routing dan Keamanan Jaringan'],
  ['TI404', 'Keamanan Siber'],
  ['TI405', 'Interaksi Manusia Komputer'],
  ['TI406', 'Pengujian dan Penjaminan Mutu Perangkat Lunak'],
  ['TI409', 'Praktik Profesional'],
  // Semester 5
  ['TI501', 'Pengembangan Aplikasi Web'],
  ['TI502', 'Pengembangan Aplikasi Mobile'],
  ['TI503', 'Pengembangan Web Service'],
  ['TI504', 'WAN dan Teknologi Jaringan'],
  ['TI505', 'Tata Kelola Teknologi Informasi'],
  ['TI506', 'Manajemen Proyek'],
  ['TI508', 'Technopreneurship'],
  // Semester 6
  ['TI603', 'Deployment Perangkat Lunak'],
  ['TI604', 'Metode Penelitian'],
  ['TI605', 'Persiapan TOEFL'],
  // Pilihan Peminatan (SE & NS)
  ['TISE01', 'Pengembangan Game'],
  ['TISE02', 'Teknologi Multimedia'],
  ['TINS01', 'Blockchain'],
  ['TINS02', 'CyberOps'],
  ['TISE03', 'Pemrograman Web Framework'],
  ['TISE04', 'Pengembangan Aplikasi Mobile Lanjut'],
  ['TISE05', 'Pemrograman Internet of Things'],
  ['TINS03', 'Core Network'],
  ['TINS04', 'Programmable Infrastructure'],
  ['TINS05', 'Routing Lanjut'],
  // Mata Kuliah Wajib Umum (MKWU)
  ['MKWU01', 'Al-Islam dan Kemuhammadiyahan 1'],
  ['MKWU02', 'Al-Islam dan Kemuhammadiyahan 2'],
  ['MKWU03', 'Al-Islam dan Kemuhammadiyahan 3'],
  ['MKWU04', 'Al-Islam dan Kemuhammadiyahan 4'],
  ['MKWU05', 'Bahasa Indonesia dan Penulisan Ilmiah']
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
