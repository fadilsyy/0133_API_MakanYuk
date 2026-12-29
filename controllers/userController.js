const userService = require('../services/userService');
const { KONFIGURASI_ANGGOTA } = require('../utils/peran');
const { sukses } = require('../utils/respons');

const daftarAdmin = async (req, res) => {
  const data = await userService.daftarAdmin(req.query.q);
  return sukses(res, 200, 'Daftar admin dimuat', data);
};

const detailAdmin = async (req, res) => {
  const data = await userService.detailAdmin(req.params.uname);
  return sukses(res, 200, 'Detail admin dimuat', data);
};

const tambahAdmin = async (req, res) => {
  const data = await userService.tambahAdmin(req.body);
  return sukses(res, 201, 'Admin ditambahkan', data);
};

const ubahAdmin = async (req, res) => {
  const data = await userService.ubahAdmin(req.params.uname, req.body);
  return sukses(res, 200, 'Admin diperbarui', data);
};

const hapusAdmin = async (req, res) => {
  await userService.hapusAdmin(req.params.uname);
  return sukses(res, 200, 'Admin dihapus');
};

const hapusBanyakAdmin = async (req, res) => {
  const data = await userService.hapusBanyakAdmin(req.body);
  return sukses(res, 200, `${data.jumlah_terhapus} admin dihapus`, data);
};

const resetPasswordAdmin = async (req, res) => {
  await userService.resetPasswordAdmin(req.params.uname, req.body);
  return sukses(res, 200, 'Password admin direset');
};

const buatHandlerAnggota = (jenis) => {
  const { label } = KONFIGURASI_ANGGOTA[jenis];
  const labelKecil = label.toLowerCase();

  return {
    daftar: async (req, res) => {
      const data = await userService.daftarAnggota(jenis, req.query.q);
      return sukses(res, 200, `Daftar ${labelKecil} dimuat`, data);
    },
    tambah: async (req, res) => {
      const data = await userService.tambahAnggota(jenis, req.body);
      return sukses(res, 201, `${label} ditambahkan`, data);
    },
    ubah: async (req, res) => {
      const data = await userService.ubahAnggota(jenis, req.params.uname, req.body);
      return sukses(res, 200, `${label} diperbarui`, data);
    },
    hapus: async (req, res) => {
      await userService.hapusAnggota(jenis, req.params.uname);
      return sukses(res, 200, `${label} dihapus`);
    },
    hapusBanyak: async (req, res) => {
      const data = await userService.hapusBanyakAnggota(jenis, req.body);
      return sukses(res, 200, `${data.jumlah_terhapus} ${labelKecil} dihapus`, data);
    },
    resetPassword: async (req, res) => {
      await userService.resetPasswordAnggota(jenis, req.params.uname, req.body);
      return sukses(res, 200, `Password ${labelKecil} direset`);
    }
  };
};

const asisten = buatHandlerAnggota('asisten');
const instruktur = buatHandlerAnggota('instruktur');

const templateCsvAnggota = async (req, res) => {
  const data = userService.ambilTemplateCsv();
  return sukses(res, 200, 'Template CSV dimuat', data);
};

const imporCsvAnggota = async (req, res) => {
  const data = await userService.imporAnggotaCsv(req.body);
  return sukses(res, 201, `${data.jumlah_berhasil} akun diimpor`, data);
};

const informasiSaya = async (req, res) => {
  const data = await userService.informasiSaya(req.pengguna.uname);
  return sukses(res, 200, 'Informasi pribadi dimuat', data);
};

const gantiPasswordSaya = async (req, res) => {
  const data = await userService.gantiPasswordSaya(req.pengguna.uname, req.body);
  return sukses(res, 200, 'Password diubah', data);
};

module.exports = {
  daftarAdmin,
  detailAdmin,
  tambahAdmin,
  ubahAdmin,
  hapusAdmin,
  hapusBanyakAdmin,
  resetPasswordAdmin,
  asisten,
  instruktur,
  templateCsvAnggota,
  imporCsvAnggota,
  informasiSaya,
  gantiPasswordSaya
};
