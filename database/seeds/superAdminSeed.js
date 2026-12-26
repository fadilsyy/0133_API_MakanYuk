const bcrypt = require('bcryptjs');

const { denganTransaksi } = require('../../config/db');
const { ambilConfigSuperAdmin } = require('../../config/env');
const personModel = require('../../models/personModel');

const seedSuperAdmin = async () => {
  const dataSuperAdmin = ambilConfigSuperAdmin();

  const superAdminAda = await personModel.cariSuperAdmin();
  if (superAdminAda) {
    return 'Super Admin sudah ada, dilewati.';
  }

  const [unameAda, noTlpnAda] = await Promise.all([
    personModel.cekUnameAda(dataSuperAdmin.uname),
    personModel.cekNoTlpnAda(dataSuperAdmin.no_tlpn)
  ]);

  if (unameAda) {
    throw new Error(`Uname '${dataSuperAdmin.uname}' sudah dipakai di tabel person.`);
  }
  if (noTlpnAda) {
    throw new Error(`Nomor telepon '${dataSuperAdmin.no_tlpn}' sudah dipakai di tabel person.`);
  }

  const hashPassword = await bcrypt.hash(dataSuperAdmin.password, 10);

  await denganTransaksi(async (koneksi) => {
    const nomorBaru = await personModel.ambilNomorIdBerikutnya(koneksi);
    const personId = `PS-${String(nomorBaru).padStart(3, '0')}`;

    await personModel.tambahPerson(
      {
        personId,
        uname: dataSuperAdmin.uname,
        hashPassword,
        nama: dataSuperAdmin.nama_admin,
        jenisPersonel: 'Super Admin',
        noTlpn: dataSuperAdmin.no_tlpn,
        alamat: dataSuperAdmin.alamat,
        idTele: null,
        status: 'Aktif'
      },
      koneksi
    );
  });

  return `Super Admin '${dataSuperAdmin.uname}' berhasil dibuat.`;
};

module.exports = seedSuperAdmin;
