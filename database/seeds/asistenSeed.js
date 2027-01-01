const bcrypt = require('bcryptjs');

const { denganTransaksi } = require('../../config/db');
const { ambilPasswordDefaultSeed } = require('../../config/env');
const personModel = require('../../models/personModel');

const DATA_ASISTEN = [
  // 18 Asisten Dosen
  ['rizky.pratama', 'Rizky Pratama', '@rizky_pratama', 'Asisten Dosen', 'Aktif'],
  ['nadia.putri', 'Nadia Putri Utami', '@nadia_putri', 'Asisten Dosen', 'Aktif'],
  ['fajar.nugroho', 'Fajar Nugroho', '@fajar_nugroho', 'Asisten Dosen', 'Aktif'],
  ['siti.rahma', 'Siti Rahmawati', '@siti_rahmawati', 'Asisten Dosen', 'Aktif'],
  ['dimas.saputra', 'Dimas Adi Saputra', '5123456701', 'Asisten Dosen', 'Aktif'],
  ['aulia.azzahra', 'Aulia Azzahra', '@aulia_azzahra', 'Asisten Dosen', 'Aktif'],
  ['bagas.wijaya', 'Bagas Dwi Wijaya', '5123456702', 'Asisten Dosen', 'Aktif'],
  ['intan.permata', 'Intan Permata Sari', '@intan_permata', 'Asisten Dosen', 'Aktif'],
  ['rehan.hidayat', 'Rehan Nur Hidayat', '@rehan_hidayat', 'Asisten Dosen', 'Aktif'],
  ['salma.hanifah', 'Salma Nur Hanifah', '@salma_hanifah', 'Asisten Dosen', 'Aktif'],
  ['ilham.maulana', 'Ilham Maulana', '@ilham_maulana', 'Asisten Dosen', 'Aktif'],
  ['dewi.lestari', 'Dewi Lestari', '@dewi_lestari', 'Asisten Dosen', 'Aktif'],
  // Aktif, jadwal baru di PR-004 tanpa transaksi (jadwal boleh_hapus = true)
  ['farhan.akbar', 'Farhan Akbar', '@farhan_akbar', 'Asisten Dosen', 'Aktif'],
  // Aktif, hanya riwayat > 12 bulan di PR-001 (akun & jadwal boleh_hapus = true)
  ['tiara.kusuma', 'Tiara Kusuma Wardani', '@tiara_kusuma', 'Asisten Dosen', 'Aktif'],
  // Aktif bersih tanpa jadwal/pengambilan/log (boleh_hapus = true, beranda tanpa jadwal)
  ['nabila.zahra', 'Nabila Zahra', '@nabila_zahra', 'Asisten Dosen', 'Aktif'],
  ['galih.pramana', 'Galih Pramana', '@galih_pramana', 'Asisten Dosen', 'Aktif'],
  // Nonaktif dengan riwayat jadwal & log (boleh_hapus = false)
  ['yusuf.hakim', 'Yusuf Abdul Hakim', '@yusuf_hakim', 'Asisten Dosen', 'Nonaktif'],
  // Nonaktif bersih tanpa transaksi (boleh_hapus = true)
  ['putri.amelia', 'Putri Amelia', '@putri_amelia', 'Asisten Dosen', 'Nonaktif'],
  // 7 Instruktur Laboratorium
  ['ins.budi', 'Budi Santoso', '@budi_santoso_lab', 'Instruktur', 'Aktif'],
  ['ins.rina', 'Rina Oktaviani', '@rina_oktaviani', 'Instruktur', 'Aktif'],
  ['ins.agus', 'Agus Setiawan', '6201987654', 'Instruktur', 'Aktif'],
  ['ins.maya', 'Maya Puspitasari', '@maya_puspita', 'Instruktur', 'Aktif'],
  // Aktif bersih tanpa jadwal/pengambilan/log (boleh_hapus = true)
  ['ins.doni', 'Doni Setiawan', '@doni_setiawan_lab', 'Instruktur', 'Aktif'],
  // Nonaktif dengan riwayat jadwal & log (boleh_hapus = false)
  ['ins.hendra', 'Hendra Wijaya', '@hendra_wijaya_lab', 'Instruktur', 'Nonaktif'],
  // Nonaktif bersih tanpa transaksi (boleh_hapus = true)
  ['ins.sari', 'Sari Wulandari', '@sari_wulandari', 'Instruktur', 'Nonaktif']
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
