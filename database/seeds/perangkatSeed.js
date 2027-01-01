const pool = require('../../config/db');

const DATA_PERANGKAT = [
  // Multi-device (2 token)
  ['rizky.pratama', 'fcm_mky_rizky_pratama_01_primary_2026'],
  ['rizky.pratama', 'fcm_mky_rizky_pratama_01_tablet_2026'],
  ['ins.budi', 'fcm_mky_ins_budi_16_primary_2026'],
  ['ins.budi', 'fcm_mky_ins_budi_16_tablet_2026'],
  // 11 akun aktif dengan 1 token
  ['nadia.putri', 'fcm_mky_nadia_putri_02_token_valid_2026'],
  ['fajar.nugroho', 'fcm_mky_fajar_nugroho_03_token_valid_2026'],
  ['siti.rahma', 'fcm_mky_siti_rahma_04_token_valid_2026'],
  ['aulia.azzahra', 'fcm_mky_aulia_azzahra_06_token_valid_2026'],
  ['bagas.wijaya', 'fcm_mky_bagas_wijaya_07_token_valid_2026'],
  ['salma.hanifah', 'fcm_mky_salma_hanifah_10_token_valid_2026'],
  ['ilham.maulana', 'fcm_mky_ilham_maulana_11_token_valid_2026'],
  ['dewi.lestari', 'fcm_mky_dewi_lestari_12_token_valid_2026'],
  ['tiara.kusuma', 'fcm_mky_tiara_kusuma_14_token_valid_2026'],
  ['ins.rina', 'fcm_mky_ins_rina_17_token_valid_2026'],
  ['ins.agus', 'fcm_mky_ins_agus_18_token_valid_2026'],
  // 1 akun Nonaktif berjadwal dengan sisa token lama
  ['yusuf.hakim', 'fcm_mky_yusuf_hakim_15_token_lama_2026']
];

const seedPerangkat = async () => {
  const [daftarPerson] = await pool.query(
    "SELECT person_id, uname FROM person WHERE jenis_personel IN ('Asisten Dosen', 'Instruktur')"
  );
  if (daftarPerson.length === 0) {
    throw new Error('Dependensi belum terpenuhi: jalankan seed asisten terlebih dahulu.');
  }

  const petaPersonId = new Map(daftarPerson.map((p) => [p.uname, p.person_id]));
  const baris = DATA_PERANGKAT.map(([uname, fcmToken]) => {
    const personId = petaPersonId.get(uname);
    if (!personId) {
      throw new Error(`Akun penerima '${uname}' belum ada di tabel person.`);
    }
    return [fcmToken, personId];
  });

  const [hasil] = await pool.query(
    'INSERT IGNORE INTO perangkat (fcm_token, person_id) VALUES ?',
    [baris]
  );

  const ditambahkan = hasil.affectedRows;
  return `${ditambahkan} perangkat ditambahkan (${DATA_PERANGKAT.length - ditambahkan} dilewati).`;
};

module.exports = seedPerangkat;
