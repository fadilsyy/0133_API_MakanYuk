// Utilitas validasi field bersama, sinkron dengan CHECK constraint schema.sql

const AppError = require('./appError');
const { parseWaktuWIB } = require('./waktu');

const DAFTAR_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DAFTAR_STATUS = ['Aktif', 'Nonaktif'];
const DAFTAR_SEMESTER = ['Ganjil', 'Genap'];

const BATAS_WAKTU_LOG_MIN = '2024-01-01 00:00:00';
const BATAS_WAKTU_LOG_MAKS = '2100-12-31 23:59:59';

const bersihkanTeks = (nilai) => {
  if (nilai === undefined || nilai === null) {
    return '';
  }

  return String(nilai).trim();
};

const ambilTeks = (nilai) => {
  return typeof nilai === 'string' ? bersihkanTeks(nilai) : '';
};

const ambilPassword = (nilai) => {
  return typeof nilai === 'string' ? nilai : '';
};

const wajibIsi = (nilai, label) => {
  if (bersihkanTeks(nilai) === '') {
    return `${label} wajib diisi`;
  }

  return null;
};

const panjangMinimal = (nilai, min, label) => {
  if ([...String(nilai)].length < min) {
    return `${label} minimal ${min} karakter`;
  }

  return null;
};

const panjangMaksimal = (nilai, maks, label) => {
  if ([...bersihkanTeks(nilai)].length > maks) {
    return `${label} maksimal ${maks} karakter`;
  }

  return null;
};

const validasiUname = (nilai, label = 'Uname') => {
  const bersih = bersihkanTeks(nilai);
  const pesanDasar =
    wajibIsi(bersih, label) ||
    panjangMinimal(bersih, 3, label) ||
    panjangMaksimal(bersih, 15, label);
  if (pesanDasar) {
    return pesanDasar;
  }

  if (!/^[A-Za-z0-9._-]+$/.test(bersih) || /--|\.\./.test(bersih)) {
    return `${label} hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung tanpa -- atau ..`;
  }

  return null;
};

const validasiPassword = (nilai, label = 'Password') => {
  const teks = String(nilai === undefined || nilai === null ? '' : nilai);
  const pesan = wajibIsi(teks, label) || panjangMinimal(teks, 8, label);
  if (pesan) {
    return pesan;
  }

  if (teks.length > 72) {
    return `${label} maksimal 72 karakter`;
  }

  return null;
};

const validasiNama = (nilai, label = 'Nama') => {
  const bersih = bersihkanTeks(nilai);
  const pesanDasar =
    wajibIsi(bersih, label) ||
    panjangMinimal(bersih, 2, label) ||
    panjangMaksimal(bersih, 50, label);
  if (pesanDasar) {
    return pesanDasar;
  }

  if (!/^[\p{L}][\p{L}\p{N} .,-]{1,49}$/u.test(bersih) || bersih.includes('--')) {
    return `${label} harus diawali huruf dan hanya boleh memuat huruf, angka, spasi, titik, koma, atau tanda hubung tanpa --`;
  }

  return null;
};

const validasiNoTlpn = (nilai, label = 'Nomor telepon') => {
  const bersih = bersihkanTeks(nilai);
  const pesanDasar =
    wajibIsi(bersih, label) ||
    panjangMinimal(bersih, 10, label) ||
    panjangMaksimal(bersih, 15, label);
  if (pesanDasar) {
    return pesanDasar;
  }

  if (!/^(\+62|62|0)[0-9]{8,14}$/.test(bersih)) {
    return `${label} harus diawali +62, 62, atau 0 diikuti 8 sampai 14 digit angka`;
  }

  return null;
};

const validasiAlamat = (nilai, label = 'Alamat') => {
  const bersih = bersihkanTeks(nilai);
  const pesanDasar =
    wajibIsi(bersih, label) ||
    panjangMinimal(bersih, 5, label) ||
    panjangMaksimal(bersih, 255, label);
  if (pesanDasar) {
    return pesanDasar;
  }

  if (!/^[\p{L}\p{N}][\p{L}\p{N} .,/()#-]{4,254}$/u.test(bersih) || /--|\/\*|\*\//.test(bersih)) {
    return `${label} memuat karakter yang tidak diizinkan`;
  }

  return null;
};

const validasiIdTele = (nilai, label = 'ID Telegram') => {
  const bersih = bersihkanTeks(nilai);
  const pesanDasar =
    wajibIsi(bersih, label) ||
    panjangMinimal(bersih, 5, label) ||
    panjangMaksimal(bersih, 20, label);
  if (pesanDasar) {
    return pesanDasar;
  }

  if (!/^([0-9]{5,20}|@?[A-Za-z][A-Za-z0-9_]{4,19})$/.test(bersih)) {
    return `${label} harus berupa 5-20 digit angka atau username Telegram valid`;
  }

  return null;
};

const validasiStatus = (nilai) => {
  const bersih = bersihkanTeks(nilai);
  if (!bersih) {
    return null;
  }

  if (!DAFTAR_STATUS.includes(bersih)) {
    return 'Status harus bernilai Aktif atau Nonaktif';
  }

  return null;
};

const validasiHari = (nilai) => {
  const pesanWajib = wajibIsi(nilai, 'Hari');
  if (pesanWajib) {
    return pesanWajib;
  }

  if (!DAFTAR_HARI.includes(bersihkanTeks(nilai))) {
    return 'Hari harus antara Senin sampai Sabtu';
  }

  return null;
};

const validasiKodeMk = (nilai, label = 'Kode mata kuliah') => {
  const bersih = bersihkanTeks(nilai);
  const pesanDasar =
    wajibIsi(bersih, label) ||
    panjangMinimal(bersih, 2, label) ||
    panjangMaksimal(bersih, 15, label);
  if (pesanDasar) {
    return pesanDasar;
  }

  if (!/^[A-Za-z0-9._-]+$/.test(bersih) || /--|\.\./.test(bersih)) {
    return `${label} hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung tanpa -- atau ..`;
  }

  return null;
};

const validasiNamaMatakuliah = (nilai, label = 'Nama mata kuliah') => {
  const bersih = bersihkanTeks(nilai);
  const pesanDasar =
    wajibIsi(bersih, label) ||
    panjangMinimal(bersih, 2, label) ||
    panjangMaksimal(bersih, 100, label);
  if (pesanDasar) {
    return pesanDasar;
  }

  if (!/^[\p{L}\p{N}][\p{L}\p{N} .,&()/+-]{1,99}$/u.test(bersih) || /--|\/\*|\*\//.test(bersih)) {
    return `${label} memuat karakter yang tidak diizinkan`;
  }

  return null;
};

const validasiPeriodeId = (nilai) => {
  const teks = bersihkanTeks(nilai);
  if (!teks) {
    return null;
  }

  if (!/^PR-\d{3}$/.test(teks)) {
    return 'Format ID periode harus PR-001';
  }

  return null;
};

const validasiSemester = (nilai) => {
  const teks = bersihkanTeks(nilai);
  if (!teks) {
    return null;
  }

  if (!DAFTAR_SEMESTER.includes(teks)) {
    return 'Semester harus bernilai Ganjil atau Genap';
  }

  return null;
};

const validasiTahunAjaran = (nilai) => {
  const teks = bersihkanTeks(nilai);
  if (!teks) {
    return null;
  }

  const cocok = /^(\d{4})\/(\d{4})$/.exec(teks);
  if (!cocok || Number(cocok[1]) + 1 !== Number(cocok[2])) {
    return 'Tahun ajaran harus berformat YYYY/YYYY dengan tahun kedua berurutan';
  }

  return null;
};

const validasiWaktuKirim = (nilai) => {
  const bersih = bersihkanTeks(nilai);
  const pesanWajib = wajibIsi(bersih, 'Waktu kirim');
  if (pesanWajib) {
    return pesanWajib;
  }

  if (
    !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(bersih) ||
    parseWaktuWIB(bersih) === null
  ) {
    return 'Waktu kirim harus berformat YYYY-MM-DD HH:mm:ss dengan tanggal valid';
  }

  if (bersih < BATAS_WAKTU_LOG_MIN || bersih > BATAS_WAKTU_LOG_MAKS) {
    return 'Waktu kirim harus berada antara tahun 2024 sampai 2100';
  }

  return null;
};

const validasiKeterangan = (nilai) => {
  if (nilai === undefined || nilai === null) {
    return { nilai: null, pesan: null };
  }

  if (typeof nilai !== 'string') {
    return { nilai: null, pesan: 'Keterangan harus berupa teks' };
  }

  const bersih = bersihkanTeks(nilai);
  if (bersih === '') {
    return { nilai: null, pesan: null };
  }

  const pesanPanjang = panjangMaksimal(bersih, 255, 'Keterangan');
  if (pesanPanjang) {
    return { nilai: null, pesan: pesanPanjang };
  }

  if (
    /[<>"'`\\]/.test(bersih) ||
    /[\u0000-\u001F\u007F]/.test(bersih) ||
    /--|\/\*|\*\//.test(bersih) ||
    /(javascript:|data:|vbscript:)/i.test(bersih) ||
    /^[=+@]/.test(bersih)
  ) {
    return { nilai: null, pesan: 'Keterangan memuat karakter atau awalan yang tidak diizinkan' };
  }

  return { nilai: bersih, pesan: null };
};

const kumpulkanKesalahan = (peta) => {
  const kesalahan = {};

  for (const [kunci, pesan] of Object.entries(peta)) {
    if (pesan) {
      kesalahan[kunci] = pesan;
    }
  }

  return {
    valid: Object.keys(kesalahan).length === 0,
    kesalahan
  };
};

const validasiAtauLempar = (peta) => {
  const hasil = kumpulkanKesalahan(peta);
  if (!hasil.valid) {
    throw new AppError(400, 'Data tidak valid', hasil.kesalahan);
  }
};

const buatPolaLike = (teks) => {
  return `%${String(teks).replace(/[\\%_]/g, '\\$&')}%`;
};

module.exports = {
  DAFTAR_HARI,
  DAFTAR_STATUS,
  DAFTAR_SEMESTER,
  bersihkanTeks,
  ambilTeks,
  ambilPassword,
  wajibIsi,
  panjangMinimal,
  panjangMaksimal,
  validasiUname,
  validasiPassword,
  validasiNama,
  validasiNoTlpn,
  validasiAlamat,
  validasiIdTele,
  validasiStatus,
  validasiHari,
  validasiKodeMk,
  validasiNamaMatakuliah,
  validasiPeriodeId,
  validasiSemester,
  validasiTahunAjaran,
  validasiWaktuKirim,
  validasiKeterangan,
  kumpulkanKesalahan,
  validasiAtauLempar,
  buatPolaLike
};
