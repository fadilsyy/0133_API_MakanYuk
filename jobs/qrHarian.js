const qrService = require('../services/qrService');
const {
  ambilJendelaQrAktifWIB,
  msMenujuJamTujuhBerikutnyaWIB
} = require('../utils/waktu');

let timerQrHarian = null;

const catatAktivasiQr = async () => {
  try {
    const jendela = ambilJendelaQrAktifWIB();
    if (!jendela) {
      console.log(
        '[qrHarian] Belum ada QR harian aktif (hari Minggu atau sebelum pukul 07.00 WIB).'
      );
      return;
    }

    const { hari, tanggal, jumlah_makan_siang: jumlah } =
      await qrService.ambilQrHarian();
    console.log(
      `[qrHarian] QR harian aktif untuk ${hari}, ${tanggal} (${jumlah} porsi).`
    );
  } catch (err) {
    console.error('[qrHarian] Gagal memeriksa status QR harian:', err.message);
  }
};

const jadwalkanBerikutnya = () => {
  const jedaMs = msMenujuJamTujuhBerikutnyaWIB();
  timerQrHarian = setTimeout(async () => {
    await catatAktivasiQr();
    jadwalkanBerikutnya();
  }, jedaMs);
};

const mulaiPenandaQrHarian = () => {
  catatAktivasiQr();

  if (!timerQrHarian) {
    jadwalkanBerikutnya();
  }
};

const hentikanPenandaQrHarian = () => {
  if (timerQrHarian) {
    clearTimeout(timerQrHarian);
    timerQrHarian = null;
  }
};

module.exports = {
  mulaiPenandaQrHarian,
  hentikanPenandaQrHarian
};
