const jadwalService = require('../services/jadwalService');
const { sukses } = require('../utils/respons');

const daftarMatakuliah = async (req, res) => {
  const data = await jadwalService.daftarMatakuliah();
  return sukses(res, 200, 'Daftar mata kuliah berhasil diambil', data);
};

const daftarJadwal = async (req, res) => {
  const data = await jadwalService.daftarJadwal(req.query);
  return sukses(res, 200, 'Daftar jadwal berhasil diambil', data);
};

const detailJadwalPengguna = async (req, res) => {
  const data = await jadwalService.detailJadwalPengguna(req.params.uname, req.query);
  return sukses(res, 200, 'Detail jadwal berhasil diambil', data);
};

const tambahJadwal = async (req, res) => {
  const data = await jadwalService.tambahJadwal(req.body);
  return sukses(res, 201, 'Jadwal berhasil ditambahkan', data);
};

const ubahJadwal = async (req, res) => {
  const data = await jadwalService.ubahJadwal(
    req.params.uname,
    req.params.hari,
    req.body,
    req.query
  );
  return sukses(res, 200, 'Jadwal berhasil diperbarui', data);
};

const hapusJadwal = async (req, res) => {
  await jadwalService.hapusJadwal(
    req.params.uname,
    req.params.hari,
    req.body,
    req.query
  );
  return sukses(res, 200, 'Jadwal berhasil dihapus');
};

const hapusBanyakJadwal = async (req, res) => {
  const data = await jadwalService.hapusBanyakJadwal(req.body);
  return sukses(res, 200, `${data.jumlah_terhapus} jadwal berhasil dihapus`, data);
};

const ringkasanHariIni = async (req, res) => {
  const data = await jadwalService.ringkasanHariIni();
  return sukses(res, 200, 'Ringkasan hari ini berhasil diambil', data);
};

const monitoringPengambilan = async (req, res) => {
  const data = await jadwalService.monitoringPengambilanHariIni();
  return sukses(res, 200, 'Monitoring pengambilan berhasil diambil', data);
};

module.exports = {
  daftarMatakuliah,
  daftarJadwal,
  detailJadwalPengguna,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal,
  hapusBanyakJadwal,
  ringkasanHariIni,
  monitoringPengambilan
};
