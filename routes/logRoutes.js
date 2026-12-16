const express = require('express');

const { autentikasi, izinkanPeran } = require('../middleware/authMiddleware');
const {
  daftarLog,
  tambahLog,
  ubahLog,
  hapusLog
} = require('../controllers/logController');

const router = express.Router();
const aksesPengelola = [autentikasi, izinkanPeran('Super Admin', 'Admin')];

router.get('/log', ...aksesPengelola, daftarLog);
router.post('/log', ...aksesPengelola, tambahLog);
router.put('/log/:id', ...aksesPengelola, ubahLog);
router.delete('/log/:id', ...aksesPengelola, hapusLog);

module.exports = router;
