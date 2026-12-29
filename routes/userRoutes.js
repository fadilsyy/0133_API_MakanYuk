const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const {
  daftarAdmin,
  detailAdmin,
  tambahAdmin,
  ubahAdmin,
  hapusAdmin,
  hapusBanyakAdmin,
  resetPasswordAdmin,
  asisten,
  instruktur,
  templateCsvAnggota,
  imporCsvAnggota,
  informasiSaya,
  gantiPasswordSaya
} = require('../controllers/userController');

const router = express.Router();

// Khusus Super Admin
router.get('/admin', autentikasi, izinkanPeran('Super Admin'), daftarAdmin);
router.post('/admin', autentikasi, izinkanPeran('Super Admin'), tambahAdmin);
router.post('/admin/hapus-banyak', autentikasi, izinkanPeran('Super Admin'), hapusBanyakAdmin);
router.get('/admin/:uname', autentikasi, izinkanPeran('Super Admin'), detailAdmin);
router.put('/admin/:uname', autentikasi, izinkanPeran('Super Admin'), ubahAdmin);
router.delete('/admin/:uname', autentikasi, izinkanPeran('Super Admin'), hapusAdmin);
router.post(
  '/admin/:uname/reset-password',
  autentikasi,
  izinkanPeran('Super Admin'),
  resetPasswordAdmin
);

// Admin dan Super Admin
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];

router.get('/anggota/template-csv', ...aksesPengelola, templateCsvAnggota);
router.post('/anggota/impor-csv', ...aksesPengelola, imporCsvAnggota);

router.get('/asisten', ...aksesPengelola, asisten.daftar);
router.post('/asisten', ...aksesPengelola, asisten.tambah);
router.post('/asisten/hapus-banyak', ...aksesPengelola, asisten.hapusBanyak);
router.put('/asisten/:uname', ...aksesPengelola, asisten.ubah);
router.delete('/asisten/:uname', ...aksesPengelola, asisten.hapus);
router.post('/asisten/:uname/reset-password', ...aksesPengelola, asisten.resetPassword);

router.get('/instruktur', ...aksesPengelola, instruktur.daftar);
router.post('/instruktur', ...aksesPengelola, instruktur.tambah);
router.post('/instruktur/hapus-banyak', ...aksesPengelola, instruktur.hapusBanyak);
router.put('/instruktur/:uname', ...aksesPengelola, instruktur.ubah);
router.delete('/instruktur/:uname', ...aksesPengelola, instruktur.hapus);
router.post('/instruktur/:uname/reset-password', ...aksesPengelola, instruktur.resetPassword);

// Informasi pribadi khusus Asisten dan Instruktur
const aksesPribadi = [autentikasi, izinkanPeran('Asisten', 'Instruktur')];
router.get('/saya', ...aksesPribadi, informasiSaya);

// Ganti password sendiri untuk seluruh peran terautentikasi
const aksesSemuaPeran = [
  autentikasi,
  izinkanPeran('Super Admin', 'Admin', 'Asisten', 'Instruktur')
];
router.put('/saya/password', ...aksesSemuaPeran, gantiPasswordSaya);

module.exports = router;
