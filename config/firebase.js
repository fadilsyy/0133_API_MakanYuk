const fs = require('fs');
const path = require('path');

let messagingAktif = null;

const inisialisasiFirebase = () => {
  const pathEnv = String(process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '').trim();
  if (!pathEnv) {
    console.warn('[firebase] FIREBASE_SERVICE_ACCOUNT_PATH belum diisi; fitur broadcast FCM nonaktif.');
    return;
  }

  const pathAbsolut = path.resolve(pathEnv);
  if (!fs.existsSync(pathAbsolut)) {
    console.warn(`[firebase] Berkas service account tidak ditemukan: ${pathAbsolut}; fitur broadcast FCM nonaktif.`);
    return;
  }

  try {
    const { cert, getApp, getApps, initializeApp } = require('firebase-admin/app');
    const { getMessaging } = require('firebase-admin/messaging');
    const kredensial = JSON.parse(fs.readFileSync(pathAbsolut, 'utf8'));
    const app = getApps().length > 0
      ? getApp()
      : initializeApp({ credential: cert(kredensial) });
    messagingAktif = getMessaging(app);
    console.log('[firebase] Firebase Admin siap untuk broadcast FCM.');
  } catch (err) {
    console.warn('[firebase] Gagal menginisialisasi Firebase Admin:', err.message);
    messagingAktif = null;
  }
};

inisialisasiFirebase();

const fcmTersedia = () => messagingAktif !== null;

const ambilMessaging = () => messagingAktif;

module.exports = {
  fcmTersedia,
  ambilMessaging
};
