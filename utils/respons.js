// Membentuk respons JSON standar API MakanYuk

const sukses = (res, kode, pesan, data) => {
  const tubuh = { pesan };

  if (data !== undefined) {
    tubuh.data = data;
  }

  return res.status(kode).json(tubuh);
};

const gagal = (res, kode, pesan, kesalahan) => {
  const tubuh = { pesan };

  if (kesalahan !== undefined && kesalahan !== null) {
    tubuh.kesalahan = kesalahan;
  }

  return res.status(kode).json(tubuh);
};

module.exports = {
  sukses,
  gagal
};
