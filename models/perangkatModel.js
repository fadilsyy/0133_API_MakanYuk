const pool = require('../config/db');

const simpanToken = async ({ fcmToken, personId }, koneksi = pool) => {
  await koneksi.query(
    `INSERT INTO perangkat (fcm_token, person_id)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE person_id = VALUES(person_id)`,
    [fcmToken, personId]
  );
};

const hapusTokenMilik = async ({ fcmToken, personId }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM perangkat WHERE fcm_token = ? AND person_id = ?',
    [fcmToken, personId]
  );

  return hasil.affectedRows;
};

const hapusBanyakToken = async (daftarToken, koneksi = pool) => {
  if (daftarToken.length === 0) {
    return 0;
  }

  const [hasil] = await koneksi.query(
    'DELETE FROM perangkat WHERE fcm_token IN (?)',
    [daftarToken]
  );

  return hasil.affectedRows;
};

const daftarTargetBroadcast = async ({ hari, tanggal, periodeId }, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT
      p.person_id,
      p.uname,
      p.nama,
      pr.fcm_token
     FROM (
       SELECT DISTINCT pn.person_id
       FROM penugasan pn
       WHERE pn.hari = ? AND pn.periode_id = ?
     ) j
     INNER JOIN person p
       ON p.person_id = j.person_id
      AND p.status = 'Aktif'
      AND p.jenis_personel IN ('Asisten Dosen', 'Instruktur')
     LEFT JOIN pengambilan_harian pg
       ON pg.person_id = p.person_id AND pg.tanggal = ?
     LEFT JOIN perangkat pr
       ON pr.person_id = p.person_id
     WHERE pg.pengambilan_id IS NULL
     ORDER BY p.nama ASC`,
    [hari, periodeId, tanggal]
  );

  const peta = new Map();
  for (const row of baris) {
    if (!peta.has(row.person_id)) {
      peta.set(row.person_id, {
        person_id: row.person_id,
        uname: row.uname,
        nama: row.nama,
        tokens: []
      });
    }
    if (row.fcm_token) {
      peta.get(row.person_id).tokens.push(row.fcm_token);
    }
  }

  return [...peta.values()];
};

module.exports = {
  simpanToken,
  hapusTokenMilik,
  hapusBanyakToken,
  daftarTargetBroadcast
};
