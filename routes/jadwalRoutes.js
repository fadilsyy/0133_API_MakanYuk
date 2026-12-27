const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const {
  daftarMatakuliah,
  daftarJadwal,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal,
  ringkasanHariIni
} = require('../controllers/jadwalController');

const router = express.Router();
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];

router.get('/matakuliah', ...aksesPengelola, daftarMatakuliah);
router.get('/jadwal', ...aksesPengelola, daftarJadwal);
router.post('/jadwal', ...aksesPengelola, tambahJadwal);
router.put('/jadwal/:uname/:hari', ...aksesPengelola, ubahJadwal);
router.delete('/jadwal/:uname/:hari', ...aksesPengelola, hapusJadwal);
router.get('/ringkasan', ...aksesPengelola, ringkasanHariIni);

module.exports = router;
