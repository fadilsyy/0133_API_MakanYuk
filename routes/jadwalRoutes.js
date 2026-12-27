const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const {
  daftarJadwal,
  detailJadwalPengguna,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal,
  hapusBanyakJadwal,
  ringkasanHariIni,
  monitoringPengambilan
} = require('../controllers/jadwalController');

const router = express.Router();
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];

router.get('/jadwal', ...aksesPengelola, daftarJadwal);
router.post('/jadwal', ...aksesPengelola, tambahJadwal);
router.post('/jadwal/hapus-banyak', ...aksesPengelola, hapusBanyakJadwal);
router.get('/jadwal/:uname', ...aksesPengelola, detailJadwalPengguna);
router.put('/jadwal/:uname/:hari', ...aksesPengelola, ubahJadwal);
router.delete('/jadwal/:uname/:hari', ...aksesPengelola, hapusJadwal);
router.get('/ringkasan', ...aksesPengelola, ringkasanHariIni);
router.get('/monitoring-pengambilan', ...aksesPengelola, monitoringPengambilan);

module.exports = router;
