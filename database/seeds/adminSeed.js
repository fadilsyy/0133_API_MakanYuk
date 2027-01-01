const bcrypt = require('bcryptjs');

const { denganTransaksi } = require('../../config/db');
const { ambilPasswordDefaultSeed } = require('../../config/env');
const personModel = require('../../models/personModel');

const DATA_ADMIN = [
  ['adm.hendri', 'Hendri Kurniawan', '081227100101', 'Jl. Brawijaya No. 12, Kasihan, Bantul', 'Aktif'],
  ['adm.ratna', 'Ratna Sari Dewi', '+6281227100102', 'Jl. Ringroad Barat No. 45, Gamping, Sleman', 'Aktif'],
  ['adm.taufik', 'Taufik Hidayatullah', '081227100103', 'Jl. Wates KM 5, Ambarketawang, Sleman', 'Aktif'],
  ['adm.bambang', 'Bambang Suryono', '081227100104', 'Jl. Kaliurang KM 7, Depok, Sleman', 'Nonaktif']
];

const seedAdmin = async () => {
  const daftarSudahAda = new Set(
    await personModel.daftarUnameAda(DATA_ADMIN.map(([uname]) => uname))
  );
  const dataBaru = DATA_ADMIN.filter(([uname]) => !daftarSudahAda.has(uname));

  if (dataBaru.length === 0) {
    return `0 admin ditambahkan (${DATA_ADMIN.length} dilewati).`;
  }

  const hashDefault = await bcrypt.hash(ambilPasswordDefaultSeed(), 10);

  await denganTransaksi(async (koneksi) => {
    let nomor = await personModel.ambilNomorIdBerikutnya(koneksi);
    const baris = dataBaru.map(([uname, nama, noTlpn, alamat, status]) => {
      const personId = `PS-${String(nomor).padStart(3, '0')}`;
      nomor += 1;
      return [personId, uname, hashDefault, nama, 'Admin', noTlpn, alamat, null, status];
    });

    await koneksi.query(
      `INSERT IGNORE INTO person (
        person_id, uname, pass, nama, jenis_personel, no_tlpn, alamat, id_tele, status
      ) VALUES ?`,
      [baris]
    );
  });

  return `${dataBaru.length} admin ditambahkan (${DATA_ADMIN.length - dataBaru.length} dilewati).`;
};

module.exports = seedAdmin;
