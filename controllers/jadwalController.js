const jadwalService = require('../services/jadwalService');
const { sukses } = require('../utils/respons');

const daftarMatakuliah = async (req, res) => {
  const data = await jadwalService.daftarMatakuliah();
  return sukses(res, 200, 'Daftar mata kuliah dimuat', data);
};

const daftarJadwal = async (req, res) => {
  const data = await jadwalService.daftarJadwal(req.query);
  return sukses(res, 200, 'Daftar jadwal dimuat', data);
};

const detailJadwalPengguna = async (req, res) => {
  const data = await jadwalService.detailJadwalPengguna(req.params.uname, req.query);
  return sukses(res, 200, 'Detail jadwal dimuat', data);
};

const tambahJadwal = async (req, res) => {
  const data = await jadwalService.tambahJadwal(req.body);
  return sukses(res, 201, 'Jadwal ditambahkan', data);
};

const ubahJadwal = async (req, res) => {
  const data = await jadwalService.ubahJadwal(
    req.params.uname,
    req.params.hari,
    req.body,
    req.query
  );
  return sukses(res, 200, 'Jadwal diperbarui', data);
};

const hapusJadwal = async (req, res) => {
  await jadwalService.hapusJadwal(
    req.params.uname,
    req.params.hari,
    req.body,
    req.query
  );
  return sukses(res, 200, 'Jadwal dihapus');
};

const hapusBanyakJadwal = async (req, res) => {
  const data = await jadwalService.hapusBanyakJadwal(req.body);
  return sukses(res, 200, `${data.jumlah_terhapus} jadwal dihapus`, data);
};

const templateCsvJadwal = async (req, res) => {
  const data = jadwalService.ambilTemplateCsv();
  return sukses(res, 200, 'Template CSV jadwal dimuat', data);
};

const imporCsvJadwal = async (req, res) => {
  const data = await jadwalService.imporJadwalCsv(req.body);
  return sukses(res, 201, `${data.jumlah_berhasil} jadwal diimpor`, data);
};

const ringkasanHariIni = async (req, res) => {
  const data = await jadwalService.ringkasanHariIni();
  return sukses(res, 200, 'Ringkasan hari ini dimuat', data);
};

module.exports = {
  daftarMatakuliah,
  daftarJadwal,
  detailJadwalPengguna,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal,
  hapusBanyakJadwal,
  templateCsvJadwal,
  imporCsvJadwal,
  ringkasanHariIni
};
