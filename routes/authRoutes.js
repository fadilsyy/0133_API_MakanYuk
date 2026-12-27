const express = require('express');

const { autentikasi } = require('../middleware/authMiddleware');
const { limiterLogin, limiterRefresh } = require('../middleware/rateLimitMiddleware');
const { login, refresh, logout } = require('../controllers/authController');

const router = express.Router();

router.post('/login', limiterLogin, login);
router.post('/refresh', limiterRefresh, refresh);
router.post('/logout', autentikasi, logout);

module.exports = router;
