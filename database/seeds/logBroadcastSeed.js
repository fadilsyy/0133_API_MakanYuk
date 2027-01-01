const pool = require('../../config/db');
const {
  batasBulanLaluWIB,
  formatWaktuWIB,
  namaHariWIB,
  parseWaktuWIB,
  waktuAcuan
} = require('../../utils/waktu');

const SATU_HARI_MS = 24 * 60 * 60 * 1000;
const OFFSET_WIB_MS = 7 * 60 * 60 * 1000;
const BATAS_WAKTU_MIN_DB = '2024-01-02 08:00:00';

const DAFTAR_KETERANGAN = [
  'Makan siang sudah tersedia',
  'Pengingat berkala makan siang',
  'Pengingat makan siang sebelum QR kedaluwarsa',
  null
];

const UNAME_DIKECUALIKAN_LOG_BARU = new Set([
  'farhan.akbar',
  'tiara.kusuma',
  'nabila.zahra',
  'galih.pramana',
  'putri.amelia',
  'ins.doni',
  'ins.sari'
]);

const terapkanJamWIB = (tanggalDasar, jam, menit, detik) => {
  const teksTanggal = formatWaktuWIB(tanggalDasar).slice(0, 10);
  const [tahun, bulan, hari] = teksTanggal.split('-').map(Number);
  const hasil = new Date(Date.UTC(tahun, bulan - 1, hari, jam, menit, detik) - OFFSET_WIB_MS);
  const teksHasil = formatWaktuWIB(hasil);
  return teksHasil < BATAS_WAKTU_MIN_DB ? BATAS_WAKTU_MIN_DB : teksHasil;
};

const buatTanggalWIB = (referensiDate, hariMundur, jam, menit, detik) => {
  let kandidat = new Date(referensiDate.getTime() - hariMundur * SATU_HARI_MS);
  if (namaHariWIB(kandidat) === 'Minggu') {
    kandidat = new Date(kandidat.getTime() - SATU_HARI_MS);
  }
  return terapkanJamWIB(kandidat, jam, menit, detik);
};

const buatTanggalBulanLaluWIB = (referensiDate, jumlahBulan, hariTambahanMundur, jam, menit, detik) => {
  const basis = parseWaktuWIB(batasBulanLaluWIB(jumlahBulan, referensiDate)) || referensiDate;
  return buatTanggalWIB(basis, hariTambahanMundur, jam, menit, detik);
};

const seedLogBroadcast = async () => {
  const [[hitung]] = await pool.query('SELECT COUNT(*) AS jumlah FROM log_broadcast');
  if (Number(hitung.jumlah) > 0) {
    return 'Tabel log_broadcast sudah berisi data, dilewati.';
  }

  const [penerima] = await pool.query(
    `SELECT person_id, uname
     FROM person
     WHERE jenis_personel IN ('Asisten Dosen', 'Instruktur')
     ORDER BY person_id ASC`
  );
  if (penerima.length === 0) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed asisten terlebih dahulu.');
  }

  const poolBaru = penerima.filter((p) => !UNAME_DIKECUALIKAN_LOG_BARU.has(p.uname));
  const akunTiara = penerima.find((p) => p.uname === 'tiara.kusuma');
  const poolLama = akunTiara ? [akunTiara, ...poolBaru] : [...poolBaru];

  if (poolBaru.length === 0) {
    return 'Tidak ada penerima yang memenuhi syarat untuk log broadcast.';
  }

  const referensi = waktuAcuan();
  const barisLog = [];
  let indeksKeterangan = 0;

  const tambahLog = (personId, waktuKirim) => {
    const keterangan = DAFTAR_KETERANGAN[indeksKeterangan % DAFTAR_KETERANGAN.length];
    indeksKeterangan += 1;
    barisLog.push([personId, waktuKirim, keterangan]);
  };

  // 1. Hari ini (4 baris, skip jika Minggu)
  if (namaHariWIB(referensi) !== 'Minggu') {
    const jamHariIni = [
      [10, 30, 0],
      [11, 0, 0],
      [11, 30, 0],
      [12, 0, 0]
    ];
    jamHariIni.forEach(([jam, menit, detik], idx) => {
      const target = poolBaru[idx % poolBaru.length];
      tambahLog(target.person_id, terapkanJamWIB(referensi, jam, menit, detik));
    });
  }

  // 2. < 1 bulan (12 baris)
  const hariKurang1Bulan = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24];
  hariKurang1Bulan.forEach((hariMundur, idx) => {
    const target = poolBaru[idx % poolBaru.length];
    const jam = 9 + (idx % 6);
    const menit = (idx * 7) % 60;
    tambahLog(target.person_id, buatTanggalWIB(referensi, hariMundur, jam, menit, 0));
  });

  // 3. 1–3 bulan (12 baris)
  const hari1Sampai3Bulan = [35, 39, 43, 47, 51, 55, 59, 63, 67, 71, 75, 79];
  hari1Sampai3Bulan.forEach((hariMundur, idx) => {
    const target = poolBaru[(idx + 3) % poolBaru.length];
    const jam = 10 + (idx % 6);
    const menit = (idx * 11) % 60;
    tambahLog(target.person_id, buatTanggalWIB(referensi, hariMundur, jam, menit, 0));
  });

  // 4. 3–6 bulan (12 baris)
  const hari3Sampai6Bulan = [100, 106, 112, 118, 124, 130, 136, 142, 148, 154, 160, 166];
  hari3Sampai6Bulan.forEach((hariMundur, idx) => {
    const target = poolBaru[(idx + 6) % poolBaru.length];
    const jam = 9 + (idx % 7);
    const menit = (idx * 13) % 60;
    tambahLog(target.person_id, buatTanggalWIB(referensi, hariMundur, jam, menit, 0));
  });

  // 5. 6–12 bulan (12 baris)
  const hari6Sampai12Bulan = [195, 208, 221, 234, 247, 260, 273, 286, 299, 312, 325, 338];
  hari6Sampai12Bulan.forEach((hariMundur, idx) => {
    const target = poolBaru[(idx + 9) % poolBaru.length];
    const jam = 10 + (idx % 6);
    const menit = (idx * 17) % 60;
    tambahLog(target.person_id, buatTanggalWIB(referensi, hariMundur, jam, menit, 0));
  });

  // 6. 13–22 bulan (> 12 bulan & < 24 bulan, 18 baris — boleh_hapus = true)
  const daftarBulanLama = [13, 13, 14, 14, 15, 15, 16, 16, 17, 17, 18, 18, 19, 19, 20, 20, 21, 22];
  daftarBulanLama.forEach((jumlahBulan, idx) => {
    const target = akunTiara && (idx === 0 || idx === 9)
      ? akunTiara
      : poolLama[idx % poolLama.length];
    const hariTambah = idx % 2 === 0 ? 2 : 12;
    const jam = 9 + (idx % 7);
    const menit = (idx * 9) % 60;
    tambahLog(
      target.person_id,
      buatTanggalBulanLaluWIB(referensi, jumlahBulan, hariTambah, jam, menit, 0)
    );
  });

  if (barisLog.length === 0) {
    return '0 log broadcast ditambahkan.';
  }

  await pool.query(
    'INSERT INTO log_broadcast (person_id, waktu_kirim, keterangan) VALUES ?',
    [barisLog]
  );

  return `${barisLog.length} log broadcast deterministik ditambahkan.`;
};

module.exports = seedLogBroadcast;
