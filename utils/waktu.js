// Utilitas waktu WIB (UTC+7 eksplisit, tidak bergantung zona waktu mesin)

const OFFSET_WIB_MS = 7 * 60 * 60 * 1000;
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

const waktuSekarangWIB = () => formatWaktuWIB(new Date());

const tanggalHariIniWIB = () => formatWaktuWIB(new Date()).slice(0, 10);

const namaHariWIB = (tanggal = new Date()) => {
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

const batasBulanLaluWIB = (jumlahBulan, referensi = new Date()) => {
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

const batasDuaBelasBulanLaluWIB = (referensi = new Date()) => {
  return batasBulanLaluWIB(12, referensi);
};

const batasDuaPuluhEmpatBulanLaluWIB = (referensi = new Date()) => {
  return batasBulanLaluWIB(24, referensi);
};

const sudahBerusiaDuaBelasBulan = (teksWaktuWIB, referensi = new Date()) => {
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

module.exports = {
  formatWaktuWIB,
  waktuSekarangWIB,
  tanggalHariIniWIB,
  namaHariWIB,
  parseWaktuWIB,
  batasBulanLaluWIB,
  batasDuaBelasBulanLaluWIB,
  batasDuaPuluhEmpatBulanLaluWIB,
  sudahBerusiaDuaBelasBulan
};
