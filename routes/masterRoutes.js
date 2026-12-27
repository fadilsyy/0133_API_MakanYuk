const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const {
  daftarMatakuliah,
  tambahMatakuliah,
  ubahMatakuliah,
  hapusMatakuliah,
  hapusBanyakMatakuliah,
  daftarPeriode,
  tambahPeriode,
  ubahPeriode,
  aktifkanPeriode,
  hapusPeriode,
  hapusBanyakPeriode
} = require('../controllers/masterController');

const router = express.Router();
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];

router.get('/matakuliah', ...aksesPengelola, daftarMatakuliah);
router.post('/matakuliah', ...aksesPengelola, tambahMatakuliah);
router.post('/matakuliah/hapus-banyak', ...aksesPengelola, hapusBanyakMatakuliah);
router.put('/matakuliah/:kode_mk', ...aksesPengelola, ubahMatakuliah);
router.delete('/matakuliah/:kode_mk', ...aksesPengelola, hapusMatakuliah);

router.get('/periode', ...aksesPengelola, daftarPeriode);
router.post('/periode', ...aksesPengelola, tambahPeriode);
router.post('/periode/hapus-banyak', ...aksesPengelola, hapusBanyakPeriode);
router.put('/periode/:periode_id/aktifkan', ...aksesPengelola, aktifkanPeriode);
router.put('/periode/:periode_id', ...aksesPengelola, ubahPeriode);
router.delete('/periode/:periode_id', ...aksesPengelola, hapusPeriode);

module.exports = router;
