// Utilitas validasi field bersama berdasarkan batas skema dan kontrak API

const DAFTAR_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const bersihkanTeks = (nilai) => {
  if (nilai === undefined || nilai === null) {
    return '';
  }

  return String(nilai).trim();
};

const wajibIsi = (nilai, label) => {
  if (bersihkanTeks(nilai) === '') {
    return `${label} wajib diisi`;
  }

  return null;
};

const panjangMinimal = (nilai, min, label) => {
  if (String(nilai).length < min) {
    return `${label} minimal ${min} karakter`;
  }

  return null;
};

const panjangMaksimal = (nilai, maks, label) => {
  if (bersihkanTeks(nilai).length > maks) {
    return `${label} maksimal ${maks} karakter`;
  }

  return null;
};

const validasiUname = (nilai) => {
  return wajibIsi(nilai, 'Uname') || panjangMaksimal(nilai, 15, 'Uname');
};

const validasiPassword = (nilai, label = 'Password') => {
  const pesan = wajibIsi(nilai, label) || panjangMinimal(nilai, 8, label);
  if (pesan) {
    return pesan;
  }

  if (String(nilai).length > 72) {
    return `${label} maksimal 72 karakter`;
  }

  return null;
};

const validasiNama = (nilai, label = 'Nama') => {
  return wajibIsi(nilai, label) || panjangMaksimal(nilai, 50, label);
};

const validasiNoTlpn = (nilai) => {
  return (
    wajibIsi(nilai, 'Nomor telepon') ||
    panjangMaksimal(nilai, 15, 'Nomor telepon')
  );
};

const validasiAlamat = (nilai) => {
  return wajibIsi(nilai, 'Alamat') || panjangMaksimal(nilai, 255, 'Alamat');
};

const validasiIdTele = (nilai) => {
  return (
    wajibIsi(nilai, 'ID Telegram') ||
    panjangMaksimal(nilai, 20, 'ID Telegram')
  );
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

const validasiMatakuliahId = (nilai) => {
  const pesanWajib = wajibIsi(nilai, 'ID mata kuliah');
  if (pesanWajib) {
    return pesanWajib;
  }

  if (!/^MK-\d{3}$/.test(bersihkanTeks(nilai))) {
    return 'Format ID mata kuliah harus MK-001';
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

module.exports = {
  DAFTAR_HARI,
  bersihkanTeks,
  wajibIsi,
  panjangMinimal,
  panjangMaksimal,
  validasiUname,
  validasiPassword,
  validasiNama,
  validasiNoTlpn,
  validasiAlamat,
  validasiIdTele,
  validasiHari,
  validasiMatakuliahId,
  validasiPeriodeId,
  kumpulkanKesalahan
};
