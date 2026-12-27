const qrService = require('../services/qrService');
const { sukses } = require('../utils/respons');

const ambilQrHarian = async (req, res) => {
  const data = await qrService.ambilQrHarian();
  return sukses(res, 200, 'QR harian berhasil dimuat', data);
};

const scanQr = async (req, res) => {
  const data = await qrService.scanQr(req.pengguna.uname, req.body);
  return sukses(res, 200, 'Pengambilan makan siang berhasil dicatat', data);
};

module.exports = {
  ambilQrHarian,
  scanQr
};
