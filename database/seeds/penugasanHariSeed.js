const pool = require('../../config/db');

const DATA_PENUGASAN = [
  // Asisten Dosen
  ['PH-001', 'rizky.pratama', 'MK-001', 'PR-001', 'Senin'],
  ['PH-002', 'rizky.pratama', 'MK-002', 'PR-001', 'Rabu'],
  ['PH-003', 'rizky.pratama', 'MK-003', 'PR-001', 'Jumat'],
  ['PH-004', 'nadia.putri', 'MK-001', 'PR-001', 'Senin'],
  ['PH-005', 'nadia.putri', 'MK-004', 'PR-001', 'Kamis'],
  ['PH-006', 'fajar.nugroho', 'MK-002', 'PR-001', 'Selasa'],
  ['PH-007', 'fajar.nugroho', 'MK-005', 'PR-001', 'Kamis'],
  ['PH-008', 'fajar.nugroho', 'MK-006', 'PR-001', 'Sabtu'],
  ['PH-009', 'siti.rahma', 'MK-003', 'PR-001', 'Senin'],
  ['PH-010', 'siti.rahma', 'MK-004', 'PR-001', 'Selasa'],
  ['PH-011', 'dimas.saputra', 'MK-005', 'PR-001', 'Selasa'],
  ['PH-012', 'dimas.saputra', 'MK-007', 'PR-001', 'Jumat'],
  ['PH-013', 'aulia.azzahra', 'MK-006', 'PR-001', 'Rabu'],
  ['PH-014', 'aulia.azzahra', 'MK-008', 'PR-001', 'Jumat'],
  ['PH-015', 'bagas.wijaya', 'MK-007', 'PR-001', 'Rabu'],
  ['PH-016', 'bagas.wijaya', 'MK-001', 'PR-001', 'Sabtu'],
  ['PH-017', 'intan.permata', 'MK-008', 'PR-001', 'Senin'],
  ['PH-018', 'intan.permata', 'MK-002', 'PR-001', 'Kamis'],
  ['PH-019', 'intan.permata', 'MK-003', 'PR-001', 'Sabtu'],
  ['PH-020', 'rehan.hidayat', 'MK-001', 'PR-001', 'Selasa'],
  ['PH-021', 'rehan.hidayat', 'MK-004', 'PR-001', 'Rabu'],
  ['PH-022', 'salma.hanifah', 'MK-003', 'PR-001', 'Kamis'],
  ['PH-023', 'salma.hanifah', 'MK-005', 'PR-001', 'Jumat'],
  ['PH-024', 'ilham.maulana', 'MK-004', 'PR-001', 'Senin'],
  ['PH-025', 'ilham.maulana', 'MK-006', 'PR-001', 'Jumat'],
  ['PH-026', 'dewi.lestari', 'MK-007', 'PR-001', 'Selasa'],
  ['PH-027', 'dewi.lestari', 'MK-008', 'PR-001', 'Sabtu'],
  ['PH-028', 'farhan.akbar', 'MK-005', 'PR-001', 'Rabu'],
  ['PH-029', 'farhan.akbar', 'MK-001', 'PR-001', 'Kamis'],
  ['PH-030', 'tiara.kusuma', 'MK-006', 'PR-001', 'Kamis'],
  ['PH-031', 'tiara.kusuma', 'MK-002', 'PR-001', 'Sabtu'],
  ['PH-032', 'yusuf.hakim', 'MK-005', 'PR-001', 'Senin'],
  ['PH-033', 'yusuf.hakim', 'MK-008', 'PR-001', 'Selasa'],
  ['PH-034', 'yusuf.hakim', 'MK-001', 'PR-001', 'Jumat'],
  // Instruktur
  ['PH-035', 'ins.budi', 'MK-002', 'PR-001', 'Senin'],
  ['PH-036', 'ins.budi', 'MK-003', 'PR-001', 'Rabu'],
  ['PH-037', 'ins.budi', 'MK-004', 'PR-001', 'Jumat'],
  ['PH-038', 'ins.rina', 'MK-003', 'PR-001', 'Selasa'],
  ['PH-039', 'ins.rina', 'MK-007', 'PR-001', 'Kamis'],
  ['PH-040', 'ins.agus', 'MK-006', 'PR-001', 'Senin'],
  ['PH-041', 'ins.agus', 'MK-008', 'PR-001', 'Kamis'],
  ['PH-042', 'ins.agus', 'MK-004', 'PR-001', 'Sabtu'],
  ['PH-043', 'ins.maya', 'MK-006', 'PR-001', 'Selasa'],
  ['PH-044', 'ins.maya', 'MK-008', 'PR-001', 'Rabu'],
  ['PH-045', 'ins.maya', 'MK-002', 'PR-001', 'Jumat'],
  ['PH-046', 'ins.hendra', 'MK-001', 'PR-001', 'Rabu'],
  ['PH-047', 'ins.hendra', 'MK-005', 'PR-001', 'Sabtu']
];

const pastikanDependensi = async () => {
  const [[periode]] = await pool.query(
    'SELECT COUNT(*) AS jumlah FROM periode_akademik WHERE periode_id = ?',
    ['PR-001']
  );
  if (Number(periode.jumlah) === 0) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed periode_akademik terlebih dahulu.');
  }

  const [[matakuliah]] = await pool.query('SELECT COUNT(*) AS jumlah FROM matakuliah');
  if (Number(matakuliah.jumlah) === 0) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed matakuliah terlebih dahulu.');
  }

  const [[asisten]] = await pool.query('SELECT COUNT(*) AS jumlah FROM asisten');
  if (Number(asisten.jumlah) === 0) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed asisten terlebih dahulu.');
  }
};

const seedPenugasanHari = async () => {
  await pastikanDependensi();

  let ditambahkan = 0;
  for (const [penugasanId, uname, matakuliahId, periodeId, hari] of DATA_PENUGASAN) {
    const [hasil] = await pool.query(
      'INSERT IGNORE INTO penugasan_hari (penugasan_id, uname, matakuliah_id, periode_id, hari) VALUES (?, ?, ?, ?, ?)',
      [penugasanId, uname, matakuliahId, periodeId, hari]
    );
    ditambahkan += hasil.affectedRows;
  }

  return `${ditambahkan} penugasan hari ditambahkan (${DATA_PENUGASAN.length - ditambahkan} dilewati).`;
};

module.exports = seedPenugasanHari;
