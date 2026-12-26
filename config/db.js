const mysql = require('mysql2/promise');

const SQL_MODE_KETAT =
  'STRICT_TRANS_TABLES,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
  dateStrings: true,
  multipleStatements: false,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Paksa strict SQL mode di setiap koneksi pool agar data invalid tidak terpotong diam-diam
pool.on('connection', (koneksi) => {
  koneksi.query(`SET SESSION sql_mode = '${SQL_MODE_KETAT}'`, (err) => {
    if (err) {
      console.error('[db] Gagal menyetel sql_mode:', err);
    }
  });
});

// Jalankan callback dalam satu transaksi; rollback otomatis satu kali jika error
const denganTransaksi = async (fn) => {
  const koneksi = await pool.getConnection();
  try {
    await koneksi.beginTransaction();
    const hasil = await fn(koneksi);
    await koneksi.commit();
    return hasil;
  } catch (err) {
    await koneksi.rollback();
    throw err;
  } finally {
    koneksi.release();
  }
};

pool.denganTransaksi = denganTransaksi;

module.exports = pool;
