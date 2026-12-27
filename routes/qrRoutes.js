const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const { ambilQrHarian, scanQr } = require('../controllers/qrController');

const router = express.Router();
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];
const aksesPenerima = [autentikasi, izinkanPeran('Asisten', 'Instruktur')];

router.get('/qr/harian', ...aksesPengelola, ambilQrHarian);
router.post('/qr/scan', ...aksesPenerima, scanQr);

module.exports = router;
