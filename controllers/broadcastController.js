const broadcastService = require('../services/broadcastService');
const { sukses } = require('../utils/respons');

const statusBroadcast = async (req, res) => {
  const data = await broadcastService.ambilStatusBroadcast();
  return sukses(res, 200, 'Status broadcast dimuat', data);
};

const kirimBroadcast = async (req, res) => {
  const data = await broadcastService.kirimBroadcast();
  return sukses(
    res,
    200,
    `Broadcast dimulai (${data.jumlah_terkirim} penerima)`,
    data
  );
};

const simpanPerangkat = async (req, res) => {
  await broadcastService.daftarPerangkat(req.pengguna.uname, req.body);
  return sukses(res, 200, 'Token perangkat disimpan');
};

const hapusPerangkat = async (req, res) => {
  await broadcastService.hapusPerangkat(req.pengguna.uname, req.body);
  return sukses(res, 200, 'Token perangkat dihapus');
};

module.exports = {
  statusBroadcast,
  kirimBroadcast,
  simpanPerangkat,
  hapusPerangkat
};
