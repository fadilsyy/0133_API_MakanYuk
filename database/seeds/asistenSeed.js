const bcrypt = require('bcryptjs');

const pool = require('../../config/db');
const { ambilPasswordDefaultSeed } = require('../../config/env');
const akunModel = require('../../models/akunModel');
const asistenModel = require('../../models/asistenModel');

const DATA_ASISTEN = [
  // 15 Asisten Dosen
  { uname: 'rizky.pratama', nama: 'Rizky Pratama', idTele: '@rizky_pratama', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'nadia.putri', nama: 'Nadia Putri Utami', idTele: '@nadia_putri', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'fajar.nugroho', nama: 'Fajar Nugroho', idTele: '@fajar_nugroho', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'siti.rahma', nama: 'Siti Rahmawati', idTele: '@siti_rahmawati', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'dimas.saputra', nama: 'Dimas Adi Saputra', idTele: '@dimas_saputra', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'aulia.azzahra', nama: 'Aulia Azzahra', idTele: '@aulia_azzahra', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'bagas.wijaya', nama: 'Bagas Dwi Wijaya', idTele: '@bagas_wijaya', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'intan.permata', nama: 'Intan Permata Sari', idTele: '@intan_permata', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'rehan.hidayat', nama: 'Rehan Nur Hidayat', idTele: '@rehan_hidayat', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'salma.hanifah', nama: 'Salma Nur Hanifah', idTele: '@salma_hanifah', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'ilham.maulana', nama: 'Ilham Maulana', idTele: '@ilham_maulana', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'dewi.lestari', nama: 'Dewi Lestari', idTele: '@dewi_lestari', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'farhan.akbar', nama: 'Farhan Akbar', idTele: '@farhan_akbar', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'tiara.kusuma', nama: 'Tiara Kusuma Wardani', idTele: '@tiara_kusuma', peranDb: 'Asisten Dosen', status: 'Aktif' },
  { uname: 'yusuf.hakim', nama: 'Yusuf Abdul Hakim', idTele: '@yusuf_hakim', peranDb: 'Asisten Dosen', status: 'Aktif' },
  // 5 Instruktur Laboratorium
  { uname: 'ins.budi', nama: 'Budi Santoso', idTele: '@budi_santoso_lab', peranDb: 'Instruktur', status: 'Aktif' },
  { uname: 'ins.rina', nama: 'Rina Oktaviani', idTele: '@rina_oktaviani', peranDb: 'Instruktur', status: 'Aktif' },
  { uname: 'ins.agus', nama: 'Agus Setiawan', idTele: '@agus_setiawan_lab', peranDb: 'Instruktur', status: 'Aktif' },
  { uname: 'ins.maya', nama: 'Maya Puspitasari', idTele: '@maya_puspita', peranDb: 'Instruktur', status: 'Aktif' },
  { uname: 'ins.hendra', nama: 'Hendra Wijaya', idTele: '@hendra_wijaya_lab', peranDb: 'Instruktur', status: 'Aktif' }
];

const seedAsisten = async () => {
  const passwordDefault = ambilPasswordDefaultSeed();
  const hashDefault = await bcrypt.hash(passwordDefault, 10);

  let ditambahkan = 0;
  let dilewati = 0;

  for (const data of DATA_ASISTEN) {
    const akunAda = await akunModel.cekUnameAda(data.uname);
    if (akunAda) {
      dilewati += 1;
      continue;
    }

    const koneksi = await pool.getConnection();
    try {
      await koneksi.beginTransaction();
      await akunModel.tambahAkun(data.uname, hashDefault, koneksi);
      await asistenModel.tambahAnggota(data, koneksi);
      await koneksi.commit();
      ditambahkan += 1;
    } catch (err) {
      await koneksi.rollback();
      throw err;
    } finally {
      koneksi.release();
    }
  }

  return `${ditambahkan} asisten/instruktur ditambahkan (${dilewati} dilewati).`;
};

module.exports = seedAsisten;
