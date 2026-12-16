const pool = require('../config/db');
const { batasTigaBulanLaluWIB } = require('../utils/waktu');

const INTERVAL_24_JAM_MS = 24 * 60 * 60 * 1000;
let timerHapusLog = null;

const hapusLogLama = async () => {
  try {
    const batasWaktu = batasTigaBulanLaluWIB();
    const [hasil] = await pool.query(
      'DELETE FROM log_broadcast WHERE waktu_kirim < ?',
      [batasWaktu]
    );

    if (hasil.affectedRows > 0) {
      console.log(
        `[hapusLogLama] Menghapus ${hasil.affectedRows} log sebelum ${batasWaktu} WIB.`
      );
    }
  } catch (err) {
    console.error('[hapusLogLama] Gagal menghapus log lama:', err);
  }
};

const mulaiHapusLogLama = () => {
  hapusLogLama();

  if (!timerHapusLog) {
    timerHapusLog = setInterval(() => {
      hapusLogLama();
    }, INTERVAL_24_JAM_MS);
  }
};

module.exports = {
  mulaiHapusLogLama,
  hapusLogLama
};
