const pool = require('../../config/db');
const { formatWaktuWIB, namaHariWIB } = require('../../utils/waktu');

const CONTOH_KETERANGAN = [
  'Makan siang sudah tersedia',
  'Pengingat berkala makan siang',
  'Pengingat makan siang sebelum QR kedaluwarsa'
];

const buatWaktuAcakWIB = (referensi = new Date()) => {
  const satuHariMs = 24 * 60 * 60 * 1000;
  const hariMundur = 1 + Math.floor(Math.random() * 59);
  const offsetJamDetik = 11 * 3600 + Math.floor(Math.random() * (5 * 3600));

  const tanggalDasar = new Date(referensi.getTime() - hariMundur * satuHariMs);
  const teksTanggal = formatWaktuWIB(tanggalDasar).slice(0, 10);
  const [tahun, bulan, tanggal] = teksTanggal.split('-').map(Number);

  const jam = Math.floor(offsetJamDetik / 3600);
  const menit = Math.floor((offsetJamDetik % 3600) / 60);
  const detik = offsetJamDetik % 60;

  const utcMs = Date.UTC(tahun, bulan - 1, tanggal, jam, menit, detik);
  return new Date(utcMs - 7 * 60 * 60 * 1000);
};

const seedLogBroadcast = async () => {
  const [[hitung]] = await pool.query('SELECT COUNT(*) AS jumlah FROM log_broadcast');
  if (Number(hitung.jumlah) > 0) {
    return 'Tabel log_broadcast sudah berisi data, dilewati.';
  }

  const [penerima] = await pool.query(
    `SELECT person_id
     FROM person
     WHERE jenis_personel IN ('Asisten Dosen', 'Instruktur')
     ORDER BY person_id ASC`
  );
  if (penerima.length === 0) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed asisten terlebih dahulu.');
  }

  const referensi = new Date();
  const barisLog = [];

  for (let i = 0; i < 120; i += 1) {
    const waktuAcak = buatWaktuAcakWIB(referensi);
    if (namaHariWIB(waktuAcak) === 'Minggu') {
      continue;
    }

    barisLog.push([
      penerima[i % penerima.length].person_id,
      formatWaktuWIB(waktuAcak),
      CONTOH_KETERANGAN[Math.floor(Math.random() * CONTOH_KETERANGAN.length)]
    ]);
  }

  if (barisLog.length === 0) {
    return '0 log broadcast acak ditambahkan.';
  }

  await pool.query(
    'INSERT INTO log_broadcast (person_id, waktu_kirim, keterangan) VALUES ?',
    [barisLog]
  );

  return `${barisLog.length} log broadcast acak ditambahkan.`;
};

module.exports = seedLogBroadcast;
