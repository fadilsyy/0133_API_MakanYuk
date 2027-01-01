// Utilitas waktu WIB (UTC+7 eksplisit, tidak bergantung zona waktu mesin)

const OFFSET_WIB_MS = 7 * 60 * 60 * 1000;
const SATU_HARI_MS = 24 * 60 * 60 * 1000;
const JAM_MULAI_QR_WIB = 7;
const JAM_SELESAI_QR_WIB = 19;
const DAFTAR_NAMA_HARI = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu'
];

const padDua = (angka) => String(angka).padStart(2, '0');

const keObjekWIB = (tanggal = new Date()) => {
  return new Date(tanggal.getTime() + OFFSET_WIB_MS);
};

const formatWaktuWIB = (tanggal = new Date()) => {
  const wib = keObjekWIB(tanggal);
  const tahun = wib.getUTCFullYear();
  const bulan = padDua(wib.getUTCMonth() + 1);
  const hari = padDua(wib.getUTCDate());
  const jam = padDua(wib.getUTCHours());
  const menit = padDua(wib.getUTCMinutes());
  const detik = padDua(wib.getUTCSeconds());

  return `${tahun}-${bulan}-${hari} ${jam}:${menit}:${detik}`;
};

const waktuSekarangWIB = () => formatWaktuWIB(waktuAcuan());

const tanggalHariIniWIB = () => formatWaktuWIB(waktuAcuan()).slice(0, 10);

const namaHariWIB = (tanggal = waktuAcuan()) => {
  const wib = keObjekWIB(tanggal);
  return DAFTAR_NAMA_HARI[wib.getUTCDay()];
};

const parseWaktuWIB = (teksWaktu) => {
  if (typeof teksWaktu !== 'string') {
    return null;
  }

  const cocok = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(
    teksWaktu.trim()
  );
  if (!cocok) {
    return null;
  }

  const tahun = Number(cocok[1]);
  const bulan = Number(cocok[2]);
  const hari = Number(cocok[3]);
  const jam = Number(cocok[4]);
  const menit = Number(cocok[5]);
  const detik = Number(cocok[6]);

  const utcMs = Date.UTC(tahun, bulan - 1, hari, jam, menit, detik);
  const cek = new Date(utcMs);

  // Pastikan komponen tanggal tidak meluap (misal 31 Februari)
  if (
    cek.getUTCFullYear() !== tahun ||
    cek.getUTCMonth() !== bulan - 1 ||
    cek.getUTCDate() !== hari ||
    cek.getUTCHours() !== jam ||
    cek.getUTCMinutes() !== menit ||
    cek.getUTCSeconds() !== detik
  ) {
    return null;
  }

  return new Date(utcMs - OFFSET_WIB_MS);
};

const waktuAcuan = () => {
  const simulasi = process.env.SIMULASI_WAKTU_WIB;
  if (typeof simulasi === 'string' && simulasi.trim() !== '') {
    const hasil = parseWaktuWIB(simulasi);
    if (hasil) return hasil;
  }
  return new Date();
};

const batasBulanLaluWIB = (jumlahBulan, referensi = waktuAcuan()) => {
  const wib = keObjekWIB(referensi);
  const targetBulanTotal = wib.getUTCFullYear() * 12 + wib.getUTCMonth() - jumlahBulan;
  const tahun = Math.floor(targetBulanTotal / 12);
  const bulan = ((targetBulanTotal % 12) + 12) % 12;

  // Batasi tanggal agar tidak meluap ke bulan berikutnya (misal 31 Mei -> 28/29 Feb)
  const hariTerakhirBulan = new Date(Date.UTC(tahun, bulan + 1, 0)).getUTCDate();
  const hari = Math.min(wib.getUTCDate(), hariTerakhirBulan);

  const batasUtcMs = Date.UTC(
    tahun,
    bulan,
    hari,
    wib.getUTCHours(),
    wib.getUTCMinutes(),
    wib.getUTCSeconds()
  );

  return formatWaktuWIB(new Date(batasUtcMs - OFFSET_WIB_MS));
};

const batasDuaBelasBulanLaluWIB = (referensi = waktuAcuan()) => {
  return batasBulanLaluWIB(12, referensi);
};

const batasDuaPuluhEmpatBulanLaluWIB = (referensi = waktuAcuan()) => {
  return batasBulanLaluWIB(24, referensi);
};

const sudahBerusiaDuaBelasBulan = (teksWaktuWIB, referensi = waktuAcuan()) => {
  const teksNormal =
    typeof teksWaktuWIB === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(teksWaktuWIB.trim())
      ? `${teksWaktuWIB.trim()} 00:00:00`
      : teksWaktuWIB;

  const waktu = parseWaktuWIB(teksNormal);
  const batas = parseWaktuWIB(batasDuaBelasBulanLaluWIB(referensi));

  if (!waktu || !batas) {
    return false;
  }

  return waktu.getTime() <= batas.getTime();
};

const formatTanggalUTC = (tanggal) => {
  const tahun = tanggal.getUTCFullYear();
  const bulan = padDua(tanggal.getUTCMonth() + 1);
  const hari = padDua(tanggal.getUTCDate());
  return `${tahun}-${bulan}-${hari}`;
};

const ambilJendelaQrAktifWIB = (referensi = waktuAcuan()) => {
  const wib = keObjekWIB(referensi);
  const hari = DAFTAR_NAMA_HARI[wib.getUTCDay()];

  // QR dan broadcast aktif pukul 07.00–19.00 WIB (Senin–Sabtu)
  if (
    hari === 'Minggu' ||
    wib.getUTCHours() < JAM_MULAI_QR_WIB ||
    wib.getUTCHours() >= JAM_SELESAI_QR_WIB
  ) {
    return null;
  }

  const tanggal = formatTanggalUTC(wib);

  return {
    tanggal,
    hari,
    dibuat_pada: `${tanggal} 07:00:00`,
    berlaku_hingga: `${tanggal} 19:00:00`
  };
};

const msMenujuBatasSelesaiQrWIB = (referensi = waktuAcuan()) => {
  const wib = keObjekWIB(referensi);
  const targetWibMs = Date.UTC(
    wib.getUTCFullYear(),
    wib.getUTCMonth(),
    wib.getUTCDate(),
    JAM_SELESAI_QR_WIB,
    0,
    0,
    0
  );

  return Math.max(targetWibMs - wib.getTime(), 0);
};

const msMenujuJamTujuhBerikutnyaWIB = (referensi = waktuAcuan()) => {
  const wib = keObjekWIB(referensi);
  let targetWibMs = Date.UTC(
    wib.getUTCFullYear(),
    wib.getUTCMonth(),
    wib.getUTCDate(),
    JAM_MULAI_QR_WIB,
    0,
    0,
    0
  );

  if (targetWibMs <= wib.getTime()) {
    targetWibMs += SATU_HARI_MS;
  }

  return Math.max(targetWibMs - wib.getTime(), 1000);
};

module.exports = {
  waktuAcuan,
  formatWaktuWIB,
  waktuSekarangWIB,
  tanggalHariIniWIB,
  namaHariWIB,
  parseWaktuWIB,
  batasBulanLaluWIB,
  batasDuaBelasBulanLaluWIB,
  batasDuaPuluhEmpatBulanLaluWIB,
  sudahBerusiaDuaBelasBulan,
  ambilJendelaQrAktifWIB,
  msMenujuBatasSelesaiQrWIB,
  msMenujuJamTujuhBerikutnyaWIB
};
