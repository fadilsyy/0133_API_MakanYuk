const logService = require('../services/logService');
const { sukses } = require('../utils/respons');

const daftarLog = async (req, res) => {
  const data = await logService.daftarLog(req.query);
  return sukses(res, 200, 'Daftar log broadcast berhasil diambil', data);
};

const tambahLog = async (req, res) => {
  const data = await logService.tambahLog(req.body);
  return sukses(res, 201, 'Log broadcast berhasil ditambahkan', data);
};

const ubahLog = async (req, res) => {
  const data = await logService.ubahLog(req.params.id, req.body);
  return sukses(res, 200, 'Log broadcast berhasil diperbarui', data);
};

const hapusLog = async (req, res) => {
  await logService.hapusLog(req.params.id);
  return sukses(res, 200, 'Log broadcast berhasil dihapus');
};

module.exports = {
  daftarLog,
  tambahLog,
  ubahLog,
  hapusLog
};
