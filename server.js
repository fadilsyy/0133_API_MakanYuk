require('dotenv').config();

const express = require('express');
const cors = require('cors');

const { sukses } = require('./utils/respons');
const { waktuSekarangWIB } = require('./utils/waktu');
const { ruteTidakDitemukan, penanganError } = require('./middleware/errorHandler');
const { mulaiHapusLogLama } = require('./jobs/hapusLogLama');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const jadwalRoutes = require('./routes/jadwalRoutes');
const logRoutes = require('./routes/logRoutes');

const periksaEnvWajib = () => {
  const wajibIsi = [
    'DB_HOST',
    'DB_USER',
    'DB_NAME',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'JWT_ACCESS_EXPIRES',
    'JWT_REFRESH_EXPIRES'
  ];

  const kosong = wajibIsi.filter((kunci) => {
    const nilai = process.env[kunci];
    return !nilai || String(nilai).trim() === '';
  });

  if (process.env.DB_PASSWORD === undefined) {
    kosong.push('DB_PASSWORD');
  }

  if (kosong.length > 0) {
    console.error(`Konfigurasi .env wajib belum lengkap: ${kosong.join(', ')}`);
    process.exit(1);
  }
};

periksaEnvWajib();

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/v1/status', (req, res) => {
  return sukses(res, 200, 'Layanan aktif', {
    layanan: 'MakanYuk API',
    waktu: waktuSekarangWIB()
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', userRoutes);
app.use('/api/v1', jadwalRoutes);
app.use('/api/v1', logRoutes);

app.use(ruteTidakDitemukan);
app.use(penanganError);

mulaiHapusLogLama();

app.listen(port, '0.0.0.0', () => {
  console.log(`Server MakanYuk API berjalan di http://0.0.0.0:${port}`);
});
