const { hapusLogLamaOtomatis } = require('../services/logService');

const INTERVAL_24_JAM_MS = 24 * 60 * 60 * 1000;
let timerHapusLog = null;

const hapusLogLama = async () => {
  try {
    const { batasWaktu, jumlahTerhapus } = await hapusLogLamaOtomatis();

    if (jumlahTerhapus > 0) {
      console.log(
        `[hapusLogLama] Menghapus ${jumlahTerhapus} log sebelum ${batasWaktu} WIB.`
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

const hentikanHapusLogLama = () => {
  if (timerHapusLog) {
    clearInterval(timerHapusLog);
    timerHapusLog = null;
  }
};

module.exports = {
  mulaiHapusLogLama,
  hentikanHapusLogLama,
  hapusLogLama
};
