const { denganTransaksi } = require('../../config/db');
const pool = require('../../config/db');
const { batasBulanLaluWIB, waktuSekarangWIB } = require('../../utils/waktu');

const BATAS_WAKTU_MIN_DB = '2024-01-02 08:00:00';

const clampWaktuMin = (teksWaktu) => {
  if (!teksWaktu || teksWaktu < BATAS_WAKTU_MIN_DB) {
    return BATAS_WAKTU_MIN_DB;
  }
  return teksWaktu;
};

const DATA_PENUGASAN = [
  // PR-001 (2024/2025 Genap — > 12 bulan lalu)
  ['PN-001', 'tiara.kusuma', 'TI105', 'PR-001', 'Senin'],
  ['PN-002', 'tiara.kusuma', 'TI303', 'PR-001', 'Kamis'],
  ['PN-003', 'rizky.pratama', 'TI104', 'PR-001', 'Senin'],
  ['PN-004', 'nadia.putri', 'TI105', 'PR-001', 'Rabu'],
  ['PN-005', 'yusuf.hakim', 'TI305', 'PR-001', 'Selasa'],
  ['PN-006', 'ins.budi', 'TI105', 'PR-001', 'Senin'],
  ['PN-007', 'ins.agus', 'TI501', 'PR-001', 'Kamis'],
  ['PN-008', 'ins.hendra', 'TI104', 'PR-001', 'Sabtu'],
  // PR-002 (2025/2026 Ganjil — < 12 bulan lalu)
  ['PN-009', 'rizky.pratama', 'TI303', 'PR-002', 'Rabu'],
  ['PN-010', 'fajar.nugroho', 'TI305', 'PR-002', 'Selasa'],
  ['PN-011', 'siti.rahma', 'TI304', 'PR-002', 'Senin'],
  ['PN-012', 'aulia.azzahra', 'TI501', 'PR-002', 'Jumat'],
  ['PN-013', 'yusuf.hakim', 'TI503', 'PR-002', 'Kamis'],
  ['PN-014', 'ins.rina', 'TI303', 'PR-002', 'Selasa'],
  ['PN-015', 'ins.maya', 'TI503', 'PR-002', 'Rabu'],
  ['PN-016', 'ins.hendra', 'TI305', 'PR-002', 'Sabtu'],
  // PR-004 (2026/2027 Ganjil — periode aktif)
  // Senin (Asisten)
  ['PN-017', 'rizky.pratama', 'TI104', 'PR-004', 'Senin'],
  ['PN-018', 'rizky.pratama', 'TI105', 'PR-004', 'Senin'],
  ['PN-019', 'nadia.putri', 'TI104', 'PR-004', 'Senin'],
  ['PN-020', 'siti.rahma', 'TI303', 'PR-004', 'Senin'],
  ['PN-021', 'intan.permata', 'TI503', 'PR-004', 'Senin'],
  ['PN-022', 'ilham.maulana', 'TI304', 'PR-004', 'Senin'],
  ['PN-023', 'yusuf.hakim', 'TI305', 'PR-004', 'Senin'],
  // Selasa (Asisten)
  ['PN-024', 'fajar.nugroho', 'TI105', 'PR-004', 'Selasa'],
  ['PN-025', 'siti.rahma', 'TI304', 'PR-004', 'Selasa'],
  ['PN-026', 'dimas.saputra', 'TI305', 'PR-004', 'Selasa'],
  ['PN-027', 'rehan.hidayat', 'TI104', 'PR-004', 'Selasa'],
  ['PN-028', 'dewi.lestari', 'TI502', 'PR-004', 'Selasa'],
  ['PN-029', 'yusuf.hakim', 'TI503', 'PR-004', 'Selasa'],
  // Rabu (Asisten)
  ['PN-030', 'rizky.pratama', 'TI105', 'PR-004', 'Rabu'],
  ['PN-031', 'aulia.azzahra', 'TI501', 'PR-004', 'Rabu'],
  ['PN-032', 'bagas.wijaya', 'TI502', 'PR-004', 'Rabu'],
  ['PN-033', 'rehan.hidayat', 'TI304', 'PR-004', 'Rabu'],
  ['PN-034', 'nadia.putri', 'MKWU05', 'PR-004', 'Rabu'],
  ['PN-035', 'farhan.akbar', 'TI305', 'PR-004', 'Rabu'],
  // Kamis (Asisten)
  ['PN-036', 'nadia.putri', 'TI304', 'PR-004', 'Kamis'],
  ['PN-037', 'fajar.nugroho', 'TI305', 'PR-004', 'Kamis'],
  ['PN-038', 'intan.permata', 'TI105', 'PR-004', 'Kamis'],
  ['PN-039', 'salma.hanifah', 'TI303', 'PR-004', 'Kamis'],
  ['PN-040', 'dewi.lestari', 'TI109', 'PR-004', 'Kamis'],
  ['PN-041', 'farhan.akbar', 'TI104', 'PR-004', 'Kamis'],
  // Jumat (Asisten)
  ['PN-042', 'rizky.pratama', 'TI303', 'PR-004', 'Jumat'],
  ['PN-043', 'dimas.saputra', 'TI502', 'PR-004', 'Jumat'],
  ['PN-044', 'aulia.azzahra', 'TI503', 'PR-004', 'Jumat'],
  ['PN-045', 'salma.hanifah', 'TI305', 'PR-004', 'Jumat'],
  ['PN-046', 'ilham.maulana', 'TI501', 'PR-004', 'Jumat'],
  ['PN-047', 'yusuf.hakim', 'TI104', 'PR-004', 'Jumat'],
  // Sabtu (Asisten)
  ['PN-048', 'fajar.nugroho', 'TI501', 'PR-004', 'Sabtu'],
  ['PN-049', 'bagas.wijaya', 'TI104', 'PR-004', 'Sabtu'],
  ['PN-050', 'intan.permata', 'TI303', 'PR-004', 'Sabtu'],
  ['PN-051', 'dewi.lestari', 'TI503', 'PR-004', 'Sabtu'],
  ['PN-052', 'salma.hanifah', 'MKWU05', 'PR-004', 'Sabtu'],
  // Instruktur di PR-004
  ['PN-053', 'ins.budi', 'TI105', 'PR-004', 'Senin'],
  ['PN-054', 'ins.budi', 'MKWU05', 'PR-004', 'Senin'],
  ['PN-055', 'ins.agus', 'TI501', 'PR-004', 'Senin'],
  ['PN-056', 'ins.rina', 'TI303', 'PR-004', 'Selasa'],
  ['PN-057', 'ins.maya', 'TI501', 'PR-004', 'Selasa'],
  ['PN-058', 'ins.budi', 'TI303', 'PR-004', 'Rabu'],
  ['PN-059', 'ins.maya', 'TI503', 'PR-004', 'Rabu'],
  ['PN-060', 'ins.rina', 'TI502', 'PR-004', 'Kamis'],
  ['PN-061', 'ins.agus', 'TI503', 'PR-004', 'Kamis'],
  ['PN-062', 'ins.budi', 'TI304', 'PR-004', 'Jumat'],
  ['PN-063', 'ins.maya', 'TI105', 'PR-004', 'Jumat'],
  ['PN-064', 'ins.agus', 'TI304', 'PR-004', 'Sabtu'],
  ['PN-065', 'ins.rina', 'TI109', 'PR-004', 'Sabtu'],
  ['PN-066', 'ins.hendra', 'TI104', 'PR-004', 'Rabu'],
  ['PN-067', 'ins.hendra', 'TI305', 'PR-004', 'Sabtu']
];

const seedPenugasan = async () => {
  const [[[periode]], [[matakuliah]], [daftarPerson]] = await Promise.all([
    pool.query(
      'SELECT COUNT(*) AS jumlah FROM periode_akademik WHERE periode_id IN (?)',
      [['PR-001', 'PR-002', 'PR-004']]
    ),
    pool.query('SELECT COUNT(*) AS jumlah FROM matakuliah'),
    pool.query(
      "SELECT person_id, uname, status FROM person WHERE jenis_personel IN ('Asisten Dosen', 'Instruktur')"
    )
  ]);

  if (Number(periode.jumlah) < 3) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed periode_akademik terlebih dahulu.');
  }
  if (Number(matakuliah.jumlah) === 0) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed matakuliah terlebih dahulu.');
  }
  if (daftarPerson.length === 0) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed asisten terlebih dahulu.');
  }

  const petaPerson = new Map(daftarPerson.map((p) => [p.uname, p]));
  const createdAtPerPeriode = {
    'PR-001': clampWaktuMin(batasBulanLaluWIB(18)),
    'PR-002': clampWaktuMin(batasBulanLaluWIB(8)),
    'PR-004': waktuSekarangWIB()
  };

  const idNonaktifSementara = new Set();
  const baris = DATA_PENUGASAN.map(([penugasanId, uname, kodeMk, periodeId, hari]) => {
    const person = petaPerson.get(uname);
    if (!person) {
      throw new Error(`Akun penerima '${uname}' belum ada di tabel person.`);
    }
    if (person.status === 'Nonaktif') {
      idNonaktifSementara.add(person.person_id);
    }
    return [
      penugasanId,
      person.person_id,
      kodeMk,
      periodeId,
      hari,
      createdAtPerPeriode[periodeId] || waktuSekarangWIB()
    ];
  });

  const daftarIdNonaktif = [...idNonaktifSementara];
  let ditambahkan = 0;

  await denganTransaksi(async (koneksi) => {
    if (daftarIdNonaktif.length > 0) {
      await koneksi.query(
        'UPDATE person SET status = ? WHERE person_id IN (?)',
        ['Aktif', daftarIdNonaktif]
      );
    }

    const [hasil] = await koneksi.query(
      'INSERT IGNORE INTO penugasan (penugasan_id, person_id, kode_mk, periode_id, hari, created_at) VALUES ?',
      [baris]
    );
    ditambahkan = hasil.affectedRows;

    if (daftarIdNonaktif.length > 0) {
      await koneksi.query(
        'UPDATE person SET status = ? WHERE person_id IN (?)',
        ['Nonaktif', daftarIdNonaktif]
      );
    }
  });

  return `${ditambahkan} penugasan ditambahkan (${DATA_PENUGASAN.length - ditambahkan} dilewati).`;
};

module.exports = seedPenugasan;
