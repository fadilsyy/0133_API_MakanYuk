const pool = require('../../config/db');
const periodeModel = require('../../models/periodeModel');
const {
  batasBulanLaluWIB,
  formatWaktuWIB,
  namaHariWIB,
  parseWaktuWIB,
  tanggalHariIniWIB,
  waktuAcuan
} = require('../../utils/waktu');

const SATU_HARI_MS = 24 * 60 * 60 * 1000;
const BATAS_TANGGAL_MIN_DB = '2024-01-02';
const VARIASI_WAKTU_HARI_INI = [
  '09:15:00',
  '10:08:00',
  '11:12:00',
  '11:38:00',
  '12:04:00',
  '12:25:00'
];

const geserHariNonMinggu = (referensiDate, hariMundur) => {
  let kandidat = new Date(referensiDate.getTime() - hariMundur * SATU_HARI_MS);
  if (namaHariWIB(kandidat) === 'Minggu') {
    kandidat = new Date(kandidat.getTime() - SATU_HARI_MS);
  }
  const teksTanggal = formatWaktuWIB(kandidat).slice(0, 10);
  return teksTanggal < BATAS_TANGGAL_MIN_DB ? BATAS_TANGGAL_MIN_DB : teksTanggal;
};

const seedPengambilanHarian = async () => {
  const [[hitung]] = await pool.query('SELECT COUNT(*) AS jumlah FROM pengambilan_harian');
  if (Number(hitung.jumlah) > 0) {
    return 'Tabel pengambilan_harian sudah berisi data, dilewati.';
  }

  const periodeAktif = await periodeModel.ambilPeriodeAktif();
  if (!periodeAktif) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed periode_akademik terlebih dahulu.');
  }

  const [[daftarPeriode], [daftarPerson]] = await Promise.all([
    pool.query('SELECT periode_id FROM periode_akademik'),
    pool.query(
      "SELECT person_id, uname, jenis_personel FROM person WHERE jenis_personel IN ('Asisten Dosen', 'Instruktur')"
    )
  ]);

  const setPeriode = new Set(daftarPeriode.map((p) => p.periode_id));
  const petaPerson = new Map(daftarPerson.map((p) => [p.uname, p]));

  const referensi = waktuAcuan();
  const hariIni = namaHariWIB(referensi);
  const tanggalHariIni = tanggalHariIniWIB();
  const kunciTerpakai = new Set();
  const baris = [];

  const tambahBaris = (personId, periodeId, tanggal, waktuAmbil) => {
    const kunci = `${personId}|${tanggal}`;
    if (kunciTerpakai.has(kunci)) {
      return;
    }
    kunciTerpakai.add(kunci);
    baris.push([
      `PG-${String(baris.length + 1).padStart(3, '0')}`,
      personId,
      periodeId,
      tanggal,
      waktuAmbil
    ]);
  };

  // 1. Sampel hari ini (bila bukan Minggu) — campuran Instruktur & Asisten
  if (hariIni !== 'Minggu') {
    const [target] = await pool.query(
      `SELECT DISTINCT p.person_id, p.jenis_personel
       FROM penugasan pn
       INNER JOIN person p ON p.person_id = pn.person_id
       WHERE pn.periode_id = ?
         AND pn.hari = ?
         AND p.status = 'Aktif'
         AND p.uname <> 'farhan.akbar'
       ORDER BY p.person_id ASC`,
      [periodeAktif.periode_id, hariIni]
    );

    const daftarInstruktur = target.filter((t) => t.jenis_personel === 'Instruktur');
    const daftarAsisten = target.filter((t) => t.jenis_personel === 'Asisten Dosen');

    const jumlahInstruktur = daftarInstruktur.length >= 2
      ? Math.floor(daftarInstruktur.length / 2)
      : 0;
    const jumlahAsisten = daftarAsisten.length >= 3
      ? Math.floor(daftarAsisten.length / 2)
      : (daftarAsisten.length >= 2 ? 1 : 0);

    const terpilihHariIni = [
      ...daftarInstruktur.slice(0, jumlahInstruktur),
      ...daftarAsisten.slice(0, jumlahAsisten)
    ];

    terpilihHariIni.forEach((item, idx) => {
      tambahBaris(
        item.person_id,
        periodeAktif.periode_id,
        tanggalHariIni,
        VARIASI_WAKTU_HARI_INI[idx % VARIASI_WAKTU_HARI_INI.length]
      );
    });
  }

  // 2. Sampel historis pada periode aktif (5–22 hari lalu)
  const historisAktif = [
    ['rizky.pratama', 5, '10:15:00'],
    ['nadia.putri', 8, '10:42:00'],
    ['fajar.nugroho', 12, '11:05:00'],
    ['siti.rahma', 15, '11:30:00'],
    ['ins.budi', 19, '12:02:00'],
    ['ins.agus', 22, '12:30:00']
  ];
  for (const [uname, hariMundur, waktuAmbil] of historisAktif) {
    const person = petaPerson.get(uname);
    if (!person) continue;
    const tanggal = geserHariNonMinggu(referensi, hariMundur);
    tambahBaris(person.person_id, periodeAktif.periode_id, tanggal, waktuAmbil);
  }

  // 3. Sampel historis pada PR-002 (~7 bulan lalu)
  if (setPeriode.has('PR-002')) {
    const basisPR002 = parseWaktuWIB(batasBulanLaluWIB(7, referensi)) || referensi;
    const historisPR002 = [
      ['rizky.pratama', 1, '10:20:00'],
      ['fajar.nugroho', 4, '10:55:00'],
      ['ins.rina', 9, '11:40:00'],
      ['ins.maya', 14, '12:15:00']
    ];
    for (const [uname, hariMundur, waktuAmbil] of historisPR002) {
      const person = petaPerson.get(uname);
      if (!person) continue;
      const tanggal = geserHariNonMinggu(basisPR002, hariMundur);
      tambahBaris(person.person_id, 'PR-002', tanggal, waktuAmbil);
    }
  }

  // 4. Sampel historis pada PR-001 (~17 bulan lalu / > 12 bulan)
  if (setPeriode.has('PR-001')) {
    const basisPR001 = parseWaktuWIB(batasBulanLaluWIB(17, referensi)) || referensi;
    const historisPR001 = [
      ['tiara.kusuma', 1, '10:12:00'],
      ['rizky.pratama', 5, '10:48:00'],
      ['ins.budi', 10, '11:25:00'],
      ['ins.agus', 15, '12:08:00']
    ];
    for (const [uname, hariMundur, waktuAmbil] of historisPR001) {
      const person = petaPerson.get(uname);
      if (!person) continue;
      const tanggal = geserHariNonMinggu(basisPR001, hariMundur);
      tambahBaris(person.person_id, 'PR-001', tanggal, waktuAmbil);
    }
  }

  if (baris.length === 0) {
    return 'Tidak ada sampel pengambilan harian yang dapat ditambahkan.';
  }

  await pool.query(
    'INSERT INTO pengambilan_harian (pengambilan_id, person_id, periode_id, tanggal, waktu_ambil) VALUES ?',
    [baris]
  );

  return `${baris.length} sampel pengambilan harian ditambahkan.`;
};

module.exports = seedPengambilanHarian;
