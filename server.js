require('dotenv').config();

const express = require('express');
const cors = require('cors');

const pool = require('./config/db');
const { periksaEnvServer } = require('./config/env');
const { sukses } = require('./utils/respons');
const { waktuSekarangWIB } = require('./utils/waktu');
const { ruteTidakDitemukan, penanganError } = require('./middleware/errorHandler');
const { mulaiHapusLogLama, hentikanHapusLogLama } = require('./jobs/hapusLogLama');
const {
  mulaiPenandaQrHarian,
  hentikanPenandaQrHarian
} = require('./jobs/qrHarian');
const { hentikanSesiBroadcast } = require('./services/broadcastService');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const jadwalRoutes = require('./routes/jadwalRoutes');
const logRoutes = require('./routes/logRoutes');
const qrRoutes = require('./routes/qrRoutes');
const masterRoutes = require('./routes/masterRoutes');
const broadcastRoutes = require('./routes/broadcastRoutes');

let port;
try {
  ({ port } = periksaEnvServer());
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return next();
});

const daftarOriginDiizinkan = String(process.env.CORS_ORIGINS || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Klien native/Android tidak mengirim header Origin
      if (!origin || daftarOriginDiizinkan.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    }
  })
);
app.use('/api/v1/anggota/impor-csv', express.json({ limit: '512kb' }));
app.use('/api/v1/jadwal/impor-csv', express.json({ limit: '512kb' }));
app.use(express.json({ limit: '100kb' }));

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
app.use('/api/v1', qrRoutes);
app.use('/api/v1', masterRoutes);
app.use('/api/v1', broadcastRoutes);

app.use(ruteTidakDitemukan);
app.use(penanganError);

mulaiHapusLogLama();
mulaiPenandaQrHarian();

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`Server MakanYuk API berjalan di http://0.0.0.0:${port}`);
});

const tutupServer = (sinyal) => {
  console.log(`Menerima ${sinyal}, menutup server...`);
  hentikanHapusLogLama();
  hentikanPenandaQrHarian();
  hentikanSesiBroadcast();

  server.close(async () => {
    try {
      await pool.end();
    } catch (err) {
      console.error('Gagal menutup koneksi pool database:', err);
    }
    process.exit(0);
  });
};

process.on('SIGINT', () => tutupServer('SIGINT'));
process.on('SIGTERM', () => tutupServer('SIGTERM'));
