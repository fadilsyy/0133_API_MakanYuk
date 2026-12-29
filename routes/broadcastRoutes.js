const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const {
  statusBroadcast,
  kirimBroadcast,
  simpanPerangkat,
  hapusPerangkat
} = require('../controllers/broadcastController');

const router = express.Router();
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];
const aksesPenerima = [autentikasi, izinkanPeran('Asisten', 'Instruktur')];

router.get('/broadcast/status', ...aksesPengelola, statusBroadcast);
router.post('/broadcast/kirim', ...aksesPengelola, kirimBroadcast);
router.post('/perangkat', ...aksesPenerima, simpanPerangkat);
router.delete('/perangkat', ...aksesPenerima, hapusPerangkat);

module.exports = router;
