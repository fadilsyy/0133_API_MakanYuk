const pool = require('../../config/db');

const DATA_PERANGKAT = [
  ['rizky.pratama', 'fcm_mky_rizky_pratama_01_token_valid_2026'],
  ['nadia.putri', 'fcm_mky_nadia_putri_02_token_valid_2026'],
  ['fajar.nugroho', 'fcm_mky_fajar_nugroho_03_token_valid_2026'],
  ['siti.rahma', 'fcm_mky_siti_rahma_04_token_valid_2026'],
  ['dimas.saputra', 'fcm_mky_dimas_saputra_05_token_valid_2026'],
  ['aulia.azzahra', 'fcm_mky_aulia_azzahra_06_token_valid_2026'],
  ['bagas.wijaya', 'fcm_mky_bagas_wijaya_07_token_valid_2026'],
  ['intan.permata', 'fcm_mky_intan_permata_08_token_valid_2026'],
  ['rehan.hidayat', 'fcm_mky_rehan_hidayat_09_token_valid_2026'],
  ['salma.hanifah', 'fcm_mky_salma_hanifah_10_token_valid_2026'],
  ['ilham.maulana', 'fcm_mky_ilham_maulana_11_token_valid_2026'],
  ['dewi.lestari', 'fcm_mky_dewi_lestari_12_token_valid_2026'],
  ['farhan.akbar', 'fcm_mky_farhan_akbar_13_token_valid_2026'],
  ['tiara.kusuma', 'fcm_mky_tiara_kusuma_14_token_valid_2026'],
  ['yusuf.hakim', 'fcm_mky_yusuf_hakim_15_token_valid_2026'],
  ['ins.budi', 'fcm_mky_ins_budi_16_token_valid_2026'],
  ['ins.rina', 'fcm_mky_ins_rina_17_token_valid_2026'],
  ['ins.agus', 'fcm_mky_ins_agus_18_token_valid_2026'],
  ['ins.maya', 'fcm_mky_ins_maya_19_token_valid_2026'],
  ['ins.hendra', 'fcm_mky_ins_hendra_20_token_valid_2026']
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
