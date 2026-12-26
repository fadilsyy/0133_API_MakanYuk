const bcrypt = require('bcryptjs');

const pool = require('../../config/db');
const { ambilConfigSuperAdmin } = require('../../config/env');
const akunModel = require('../../models/akunModel');
const adminModel = require('../../models/adminModel');

const seedSuperAdmin = async () => {
  const dataSuperAdmin = ambilConfigSuperAdmin();

  const superAdminAda = await adminModel.cariSuperAdmin();
  if (superAdminAda) {
    return 'Super Admin sudah ada, dilewati.';
  }

  const akunAda = await akunModel.cekUnameAda(dataSuperAdmin.uname);
  if (akunAda) {
    throw new Error(`Uname '${dataSuperAdmin.uname}' sudah dipakai di tabel akun.`);
  }

  const noTlpnAda = await adminModel.cekNoTlpnAda(dataSuperAdmin.no_tlpn);
  if (noTlpnAda) {
    throw new Error(`Nomor telepon '${dataSuperAdmin.no_tlpn}' sudah dipakai di tabel admin.`);
  }

  const hashPassword = await bcrypt.hash(dataSuperAdmin.password, 10);
  const koneksi = await pool.getConnection();

  try {
    await koneksi.beginTransaction();
    await akunModel.tambahAkun(dataSuperAdmin.uname, hashPassword, koneksi);
    await adminModel.tambahAdmin(
      {
        uname: dataSuperAdmin.uname,
        namaAdmin: dataSuperAdmin.nama_admin,
        noTlpn: dataSuperAdmin.no_tlpn,
        alamat: dataSuperAdmin.alamat,
        peran: 'Super Admin'
      },
      koneksi
    );
    await koneksi.commit();
    return `Super Admin '${dataSuperAdmin.uname}' berhasil dibuat.`;
  } catch (err) {
    await koneksi.rollback();
    throw err;
  } finally {
    koneksi.release();
  }
};

module.exports = seedSuperAdmin;
