const bcrypt = require('bcryptjs');

const { denganTransaksi } = require('../../config/db');
const { ambilPasswordDefaultSeed } = require('../../config/env');
const personModel = require('../../models/personModel');

const DATA_ASISTEN = [
  // 15 Asisten Dosen
  ['rizky.pratama', 'Rizky Pratama', '@rizky_pratama', 'Asisten Dosen', 'Aktif'],
  ['nadia.putri', 'Nadia Putri Utami', '@nadia_putri', 'Asisten Dosen', 'Aktif'],
  ['fajar.nugroho', 'Fajar Nugroho', '@fajar_nugroho', 'Asisten Dosen', 'Aktif'],
  ['siti.rahma', 'Siti Rahmawati', '@siti_rahmawati', 'Asisten Dosen', 'Aktif'],
  ['dimas.saputra', 'Dimas Adi Saputra', '@dimas_saputra', 'Asisten Dosen', 'Aktif'],
  ['aulia.azzahra', 'Aulia Azzahra', '@aulia_azzahra', 'Asisten Dosen', 'Aktif'],
  ['bagas.wijaya', 'Bagas Dwi Wijaya', '@bagas_wijaya', 'Asisten Dosen', 'Aktif'],
  ['intan.permata', 'Intan Permata Sari', '@intan_permata', 'Asisten Dosen', 'Aktif'],
  ['rehan.hidayat', 'Rehan Nur Hidayat', '@rehan_hidayat', 'Asisten Dosen', 'Aktif'],
  ['salma.hanifah', 'Salma Nur Hanifah', '@salma_hanifah', 'Asisten Dosen', 'Aktif'],
  ['ilham.maulana', 'Ilham Maulana', '@ilham_maulana', 'Asisten Dosen', 'Aktif'],
  ['dewi.lestari', 'Dewi Lestari', '@dewi_lestari', 'Asisten Dosen', 'Aktif'],
  ['farhan.akbar', 'Farhan Akbar', '@farhan_akbar', 'Asisten Dosen', 'Aktif'],
  ['tiara.kusuma', 'Tiara Kusuma Wardani', '@tiara_kusuma', 'Asisten Dosen', 'Aktif'],
  ['yusuf.hakim', 'Yusuf Abdul Hakim', '@yusuf_hakim', 'Asisten Dosen', 'Aktif'],
  // 5 Instruktur Laboratorium
  ['ins.budi', 'Budi Santoso', '@budi_santoso_lab', 'Instruktur', 'Aktif'],
  ['ins.rina', 'Rina Oktaviani', '@rina_oktaviani', 'Instruktur', 'Aktif'],
  ['ins.agus', 'Agus Setiawan', '@agus_setiawan_lab', 'Instruktur', 'Aktif'],
  ['ins.maya', 'Maya Puspitasari', '@maya_puspita', 'Instruktur', 'Aktif'],
  ['ins.hendra', 'Hendra Wijaya', '@hendra_wijaya_lab', 'Instruktur', 'Aktif']
];

const seedAsisten = async () => {
  const daftarSudahAda = new Set(
    await personModel.daftarUnameAda(DATA_ASISTEN.map(([uname]) => uname))
  );
  const dataBaru = DATA_ASISTEN.filter(([uname]) => !daftarSudahAda.has(uname));

  if (dataBaru.length === 0) {
    return `0 asisten/instruktur ditambahkan (${DATA_ASISTEN.length} dilewati).`;
  }

  const hashDefault = await bcrypt.hash(ambilPasswordDefaultSeed(), 10);

  await denganTransaksi(async (koneksi) => {
    let nomor = await personModel.ambilNomorIdBerikutnya(koneksi);
    const baris = dataBaru.map(([uname, nama, idTele, peranDb, status]) => {
      const personId = `PS-${String(nomor).padStart(3, '0')}`;
      nomor += 1;
      return [personId, uname, hashDefault, nama, peranDb, null, null, idTele, status];
    });

    await koneksi.query(
      `INSERT IGNORE INTO person (
        person_id, uname, pass, nama, jenis_personel, no_tlpn, alamat, id_tele, status
      ) VALUES ?`,
      [baris]
    );
  });

  return `${dataBaru.length} asisten/instruktur ditambahkan (${DATA_ASISTEN.length - dataBaru.length} dilewati).`;
};

module.exports = seedAsisten;
