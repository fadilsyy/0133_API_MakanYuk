const broadcastService = require('../services/broadcastService');
const { sukses } = require('../utils/respons');

const statusBroadcast = async (req, res) => {
  const data = await broadcastService.ambilStatusBroadcast();
  return sukses(res, 200, 'Status broadcast berhasil diambil', data);
};

const kirimBroadcast = async (req, res) => {
  const data = await broadcastService.kirimBroadcast();
  return sukses(
    res,
    200,
    `Broadcast makan siang dimulai (${data.jumlah_terkirim} perangkat menerima notifikasi)`,
    data
  );
};

const simpanPerangkat = async (req, res) => {
  await broadcastService.daftarPerangkat(req.pengguna.uname, req.body);
  return sukses(res, 200, 'Token perangkat berhasil disimpan');
};

const hapusPerangkat = async (req, res) => {
  await broadcastService.hapusPerangkat(req.pengguna.uname, req.body);
  return sukses(res, 200, 'Token perangkat berhasil dihapus');
};

module.exports = {
  statusBroadcast,
  kirimBroadcast,
  simpanPerangkat,
  hapusPerangkat
};
