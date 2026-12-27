const { gagal } = require('../utils/respons');

const BATAS_PRUNE_IP = 1000;

const buatRateLimiter = ({ maks, jendelaMs, pesan }) => {
  const catatan = new Map();

  const bersihkanKedaluwarsa = (sekarangMs) => {
    for (const [kunci, data] of catatan.entries()) {
      if (data.resetPada <= sekarangMs) {
        catatan.delete(kunci);
      }
    }
  };

  return (req, res, next) => {
    const sekarangMs = Date.now();
    if (catatan.size > BATAS_PRUNE_IP) {
      bersihkanKedaluwarsa(sekarangMs);
    }

    const kunci = req.ip || req.socket?.remoteAddress || 'unknown';
    let data = catatan.get(kunci);

    if (!data || data.resetPada <= sekarangMs) {
      data = { jumlah: 0, resetPada: sekarangMs + jendelaMs };
      catatan.set(kunci, data);
    }

    data.jumlah += 1;

    if (data.jumlah > maks) {
      const sisaDetik = Math.max(Math.ceil((data.resetPada - sekarangMs) / 1000), 1);
      res.set('Retry-After', String(sisaDetik));
      return gagal(res, 429, pesan);
    }

    return next();
  };
};

const limiterLogin = buatRateLimiter({
  maks: Number(process.env.RATE_LIMIT_LOGIN_MAX) || 10,
  jendelaMs: Number(process.env.RATE_LIMIT_LOGIN_WINDOW_MS) || 15 * 60 * 1000,
  pesan: 'Terlalu banyak percobaan login. Silakan coba lagi beberapa saat lagi.'
});

const limiterRefresh = buatRateLimiter({
  maks: Number(process.env.RATE_LIMIT_REFRESH_MAX) || 30,
  jendelaMs: Number(process.env.RATE_LIMIT_REFRESH_WINDOW_MS) || 15 * 60 * 1000,
  pesan: 'Terlalu banyak permintaan pembaruan sesi. Silakan coba lagi beberapa saat lagi.'
});

module.exports = {
  buatRateLimiter,
  limiterLogin,
  limiterRefresh
};
