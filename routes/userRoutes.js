const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const {
  daftarAdmin,
  tambahAdmin,
  ubahAdmin,
  hapusAdmin,
  asisten,
  instruktur,
  informasiSaya,
  gantiPasswordSaya
} = require('../controllers/userController');

const router = express.Router();

// Khusus Super Admin
router.get('/admin', autentikasi, izinkanPeran('Super Admin'), daftarAdmin);
router.post('/admin', autentikasi, izinkanPeran('Super Admin'), tambahAdmin);
router.put('/admin/:uname', autentikasi, izinkanPeran('Super Admin'), ubahAdmin);
router.delete('/admin/:uname', autentikasi, izinkanPeran('Super Admin'), hapusAdmin);

// Admin dan Super Admin
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];

router.get('/asisten', ...aksesPengelola, asisten.daftar);
router.post('/asisten', ...aksesPengelola, asisten.tambah);
router.put('/asisten/:uname', ...aksesPengelola, asisten.ubah);
router.delete('/asisten/:uname', ...aksesPengelola, asisten.hapus);
router.post('/asisten/:uname/reset-password', ...aksesPengelola, asisten.resetPassword);

router.get('/instruktur', ...aksesPengelola, instruktur.daftar);
router.post('/instruktur', ...aksesPengelola, instruktur.tambah);
router.put('/instruktur/:uname', ...aksesPengelola, instruktur.ubah);
router.delete('/instruktur/:uname', ...aksesPengelola, instruktur.hapus);
router.post('/instruktur/:uname/reset-password', ...aksesPengelola, instruktur.resetPassword);

// Khusus Asisten dan Instruktur
const aksesPribadi = [autentikasi, izinkanPeran('Asisten', 'Instruktur')];

router.get('/saya', ...aksesPribadi, informasiSaya);
router.put('/saya/password', ...aksesPribadi, gantiPasswordSaya);

module.exports = router;
