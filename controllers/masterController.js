const masterService = require('../services/masterService');
const { sukses } = require('../utils/respons');

const daftarMatakuliah = async (req, res) => {
  const data = await masterService.daftarMatakuliah(req.query.q);
  return sukses(res, 200, 'Daftar mata kuliah dimuat', data);
};

const tambahMatakuliah = async (req, res) => {
  const data = await masterService.tambahMatakuliah(req.body);
  return sukses(res, 201, 'Mata kuliah ditambahkan', data);
};

const ubahMatakuliah = async (req, res) => {
  const data = await masterService.ubahMatakuliah(req.params.kode_mk, req.body);
  return sukses(res, 200, 'Mata kuliah diperbarui', data);
};

const hapusMatakuliah = async (req, res) => {
  await masterService.hapusMatakuliah(req.params.kode_mk);
  return sukses(res, 200, 'Mata kuliah dihapus');
};

const hapusBanyakMatakuliah = async (req, res) => {
  const data = await masterService.hapusBanyakMatakuliah(req.body);
  return sukses(res, 200, `${data.jumlah_terhapus} mata kuliah dihapus`, data);
};

const daftarPeriode = async (req, res) => {
  const data = await masterService.daftarPeriode(req.query.q);
  return sukses(res, 200, 'Daftar periode dimuat', data);
};

const tambahPeriode = async (req, res) => {
  const data = await masterService.tambahPeriode(req.body);
  return sukses(res, 201, 'Periode ditambahkan', data);
};

const ubahPeriode = async (req, res) => {
  const data = await masterService.ubahPeriode(req.params.periode_id, req.body);
  return sukses(res, 200, 'Periode diperbarui', data);
};

const aktifkanPeriode = async (req, res) => {
  const data = await masterService.aktifkanPeriode(req.params.periode_id);
  return sukses(res, 200, 'Periode diaktifkan', data);
};

const hapusPeriode = async (req, res) => {
  await masterService.hapusPeriode(req.params.periode_id);
  return sukses(res, 200, 'Periode dihapus');
};

const hapusBanyakPeriode = async (req, res) => {
  const data = await masterService.hapusBanyakPeriode(req.body);
  return sukses(res, 200, `${data.jumlah_terhapus} periode dihapus`, data);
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
