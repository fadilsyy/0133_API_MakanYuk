const masterService = require('../services/masterService');
const { sukses } = require('../utils/respons');

const daftarMatakuliah = async (req, res) => {
  const data = await masterService.daftarMatakuliah(req.query.q);
  return sukses(res, 200, 'Daftar mata kuliah berhasil diambil', data);
};

const tambahMatakuliah = async (req, res) => {
  const data = await masterService.tambahMatakuliah(req.body);
  return sukses(res, 201, 'Mata kuliah berhasil ditambahkan', data);
};

const ubahMatakuliah = async (req, res) => {
  const data = await masterService.ubahMatakuliah(req.params.kode_mk, req.body);
  return sukses(res, 200, 'Mata kuliah berhasil diperbarui', data);
};

const hapusMatakuliah = async (req, res) => {
  await masterService.hapusMatakuliah(req.params.kode_mk);
  return sukses(res, 200, 'Mata kuliah berhasil dihapus');
};

const hapusBanyakMatakuliah = async (req, res) => {
  const data = await masterService.hapusBanyakMatakuliah(req.body);
  return sukses(res, 200, `${data.jumlah_terhapus} mata kuliah berhasil dihapus`, data);
};

const daftarPeriode = async (req, res) => {
  const data = await masterService.daftarPeriode(req.query.q);
  return sukses(res, 200, 'Daftar periode akademik berhasil diambil', data);
};

const tambahPeriode = async (req, res) => {
  const data = await masterService.tambahPeriode(req.body);
  return sukses(res, 201, 'Periode akademik berhasil ditambahkan', data);
};

const ubahPeriode = async (req, res) => {
  const data = await masterService.ubahPeriode(req.params.periode_id, req.body);
  return sukses(res, 200, 'Periode akademik berhasil diperbarui', data);
};

const aktifkanPeriode = async (req, res) => {
  const data = await masterService.aktifkanPeriode(req.params.periode_id);
  return sukses(res, 200, 'Periode akademik berhasil diaktifkan', data);
};

const hapusPeriode = async (req, res) => {
  await masterService.hapusPeriode(req.params.periode_id);
  return sukses(res, 200, 'Periode akademik berhasil dihapus');
};

const hapusBanyakPeriode = async (req, res) => {
  const data = await masterService.hapusBanyakPeriode(req.body);
  return sukses(res, 200, `${data.jumlah_terhapus} periode akademik berhasil dihapus`, data);
};

module.exports = {
  daftarMatakuliah,
  tambahMatakuliah,
  ubahMatakuliah,
  hapusMatakuliah,
  hapusBanyakMatakuliah,
  daftarPeriode,
  tambahPeriode,
  ubahPeriode,
  aktifkanPeriode,
  hapusPeriode,
  hapusBanyakPeriode
};
