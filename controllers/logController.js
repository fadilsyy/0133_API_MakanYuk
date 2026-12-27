const logService = require('../services/logService');
const { sukses } = require('../utils/respons');

const daftarLog = async (req, res) => {
  const data = await logService.daftarLog(req.query);
  return sukses(res, 200, 'Daftar log broadcast berhasil diambil', data);
};

const hapusLog = async (req, res) => {
  await logService.hapusLog(req.params.id);
  return sukses(res, 200, 'Log broadcast berhasil dihapus');
};

module.exports = {
  daftarLog,
  hapusLog
};
