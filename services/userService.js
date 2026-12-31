const bcrypt = require('bcryptjs');

const { denganTransaksi } = require('../config/db');
const personModel = require('../models/personModel');
const periodeModel = require('../models/periodeModel');
const jadwalModel = require('../models/jadwalModel');
const pengambilanModel = require('../models/pengambilanModel');
const logModel = require('../models/logModel');
const AppError = require('../utils/appError');
const { KONFIGURASI_ANGGOTA, petakanPeranPublik } = require('../utils/peran');
const { buatPasanganToken } = require('../utils/token');
const {
  namaHariWIB,
  tanggalHariIniWIB,
  batasDuaBelasBulanLaluWIB
} = require('../utils/waktu');
const {
  bersihkanTeks,
  ambilTeks,
  ambilPassword,
  wajibIsi,
  validasiUname,
  validasiPassword,
  validasiNama,
  validasiNoTlpn,
  validasiAlamat,
  validasiIdTele,
  validasiStatus,
  validasiAtauLempar
} = require('../utils/validasi');
const { TEMPLATE_CSV_NAMA, TEMPLATE_CSV_KONTEN, parseCsv } = require('../utils/csv');

const generatePersonId = async (koneksi) => {
  const nomorBaru = await personModel.ambilNomorIdBerikutnya(koneksi);
  if (nomorBaru > 999) {
    throw new AppError(422, 'Kapasitas data akun sudah penuh');
  }

  return `PS-${String(nomorBaru).padStart(3, '0')}`;
};

const MAKS_HAPUS_BANYAK = 500;

const validasiDaftarUname = (mentah) => {
  if (!Array.isArray(mentah) || mentah.length === 0) {
    throw new AppError(400, 'Data tidak valid', {
      uname: 'Pilih minimal satu akun yang valid untuk dihapus'
    });
  }

  const daftar = [];
  for (const item of mentah) {
    const uname = ambilTeks(item);
    if (!uname || validasiUname(uname)) {
      throw new AppError(400, 'Data tidak valid', {
        uname: 'Pilih minimal satu akun yang valid untuk dihapus'
      });
    }
    daftar.push(uname);
  }

  const unik = [...new Set(daftar)];
  if (unik.length > MAKS_HAPUS_BANYAK) {
    throw new AppError(400, 'Data tidak valid', {
      uname: `Maksimal ${MAKS_HAPUS_BANYAK} akun dapat dihapus dalam satu permintaan`
    });
  }

  return unik;
};

const daftarAdmin = async (qInput) => {
  return personModel.daftarAdmin(ambilTeks(qInput), batasDuaBelasBulanLaluWIB());
};

const detailAdmin = async (unameInput) => {
  const adminAda = await personModel.cariAdminByUname(
    ambilTeks(unameInput),
    undefined,
    batasDuaBelasBulanLaluWIB()
  );
  if (!adminAda) {
    throw new AppError(404, 'Admin tidak ditemukan');
  }

  return adminAda;
};

const tambahAdmin = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const password = ambilPassword(tubuh.password);
  const namaAdmin = ambilTeks(tubuh.nama_admin);
  const noTlpn = ambilTeks(tubuh.no_tlpn);
  const alamat = ambilTeks(tubuh.alamat);

  validasiAtauLempar({
    uname: validasiUname(uname),
    password: validasiPassword(password),
    nama_admin: validasiNama(namaAdmin, 'Nama admin'),
    no_tlpn: validasiNoTlpn(noTlpn),
    alamat: validasiAlamat(alamat)
  });

  const [unameAda, teleponAda] = await Promise.all([
    personModel.cekUnameAda(uname),
    personModel.cekNoTlpnAda(noTlpn)
  ]);

  const kesalahanDuplikat = {};
  if (unameAda) {
    kesalahanDuplikat.uname = 'Username sudah digunakan';
  }
  if (teleponAda) {
    kesalahanDuplikat.no_tlpn = 'Nomor telepon sudah digunakan';
  }
  if (Object.keys(kesalahanDuplikat).length > 0) {
    throw new AppError(409, 'Data sudah digunakan', kesalahanDuplikat);
  }

  const hashPassword = await bcrypt.hash(password, 10);
  let personId;

  try {
    await denganTransaksi(async (koneksi) => {
      personId = await generatePersonId(koneksi);
      await personModel.tambahPerson(
        {
          personId,
          uname,
          hashPassword,
          nama: namaAdmin,
          jenisPersonel: 'Admin',
          noTlpn,
          alamat,
          idTele: null,
          status: 'Aktif'
        },
        koneksi
      );
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      const konflik = err.message.includes('uq_person_no_tlpn')
        ? { no_tlpn: 'Nomor telepon sudah digunakan' }
        : { uname: 'Username sudah digunakan' };
      throw new AppError(409, 'Data sudah digunakan', konflik);
    }

    throw err;
  }

  return {
    person_id: personId,
    uname,
    nama_admin: namaAdmin,
    no_tlpn: noTlpn,
    alamat,
    peran: 'Admin',
    status: 'Aktif',
    boleh_hapus: true
  };
};

const ubahAdmin = async (unameInput, tubuh = {}) => {
  const adminAda = await personModel.cariAdminByUname(ambilTeks(unameInput));
  if (!adminAda) {
    throw new AppError(404, 'Admin tidak ditemukan');
  }

  const namaAdmin = ambilTeks(tubuh.nama_admin);
  const noTlpn = ambilTeks(tubuh.no_tlpn);
  const alamat = ambilTeks(tubuh.alamat);
  const statusInput =
    tubuh.status !== undefined && tubuh.status !== null
      ? ambilTeks(tubuh.status)
      : '';

  validasiAtauLempar({
    nama_admin: validasiNama(namaAdmin, 'Nama admin'),
    no_tlpn: validasiNoTlpn(noTlpn),
    alamat: validasiAlamat(alamat),
    status:
      tubuh.status !== undefined && tubuh.status !== null && statusInput === ''
        ? 'Status harus bernilai Aktif atau Nonaktif'
        : validasiStatus(statusInput)
  });

  const statusFinal = statusInput || adminAda.status;
  if (noTlpn !== adminAda.no_tlpn) {
    const teleponBentrok = await personModel.cekNoTlpnAda(noTlpn, adminAda.person_id);
    if (teleponBentrok) {
      throw new AppError(409, 'Data sudah digunakan', {
        no_tlpn: 'Nomor telepon sudah digunakan'
      });
    }
  }

  try {
    await personModel.ubahAdmin(adminAda.person_id, {
      nama: namaAdmin,
      noTlpn,
      alamat,
      status: statusFinal
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'Data sudah digunakan', {
        no_tlpn: 'Nomor telepon sudah digunakan'
      });
    }

    throw err;
  }

  return {
    person_id: adminAda.person_id,
    uname: adminAda.uname,
    nama_admin: namaAdmin,
    no_tlpn: noTlpn,
    alamat,
    peran: 'Admin',
    status: statusFinal
  };
};

const hapusAdmin = async (unameInput) => {
  const unameParam = ambilTeks(unameInput);

  await denganTransaksi(async (koneksi) => {
    const adminAda = await personModel.cariAdminByUname(unameParam, koneksi);
    if (!adminAda) {
      throw new AppError(404, 'Admin tidak ditemukan');
    }

    const adaLogBaru = await logModel.adaTransaksiBaruByPersonId(
      adminAda.person_id,
      batasDuaBelasBulanLaluWIB(),
      koneksi
    );

    if (adaLogBaru) {
      throw new AppError(
        422,
        'Akun masih memiliki riwayat aktivitas berusia kurang dari 12 bulan dan tidak dapat dihapus'
      );
    }

    await personModel.hapusPerangkatByPersonId(adminAda.person_id, koneksi);
    await logModel.hapusByPersonId(adminAda.person_id, koneksi);
    await personModel.hapusPerson(adminAda.person_id, koneksi);
  });
};

const hapusBanyakAdmin = async (tubuh = {}) => {
  const daftarUname = validasiDaftarUname(tubuh.uname);

  return denganTransaksi(async (koneksi) => {
    const daftarAda = await personModel.daftarAdminByUnames(daftarUname, koneksi);
    if (daftarAda.length === 0) {
      throw new AppError(404, 'Admin tidak ditemukan');
    }

    const batas12 = batasDuaBelasBulanLaluWIB();
    for (const admin of daftarAda) {
      const adaLogBaru = await logModel.adaTransaksiBaruByPersonId(
        admin.person_id,
        batas12,
        koneksi
      );
      if (adaLogBaru) {
        throw new AppError(
          422,
          'Terdapat akun Admin yang masih memiliki riwayat aktivitas berusia kurang dari 12 bulan dan tidak dapat dihapus'
        );
      }
    }

    for (const admin of daftarAda) {
      await personModel.hapusPerangkatByPersonId(admin.person_id, koneksi);
      await logModel.hapusByPersonId(admin.person_id, koneksi);
      await personModel.hapusPerson(admin.person_id, koneksi);
    }

    return { jumlah_terhapus: daftarAda.length };
  });
};

const resetPasswordAdmin = async (unameInput, tubuh = {}) => {
  const adminAda = await personModel.cariAdminByUname(ambilTeks(unameInput));
  if (!adminAda) {
    throw new AppError(404, 'Admin tidak ditemukan');
  }

  const passwordBaru = ambilPassword(tubuh.password_baru);
  validasiAtauLempar({
    password_baru: validasiPassword(passwordBaru, 'Password baru')
  });

  const hashPassword = await bcrypt.hash(passwordBaru, 10);
  await personModel.ubahPassword(adminAda.person_id, hashPassword);
};

const daftarAnggota = async (jenis, qInput) => {
  const { peranDb } = KONFIGURASI_ANGGOTA[jenis];
  const batas12 = batasDuaBelasBulanLaluWIB();
  return personModel.daftarByPeran(peranDb, ambilTeks(qInput), {
    batasDuaBelasBulan: batas12,
    batasTanggalDuaBelasBulan: batas12.slice(0, 10)
  });
};

const tambahAnggota = async (jenis, tubuh = {}) => {
  const { peranDb } = KONFIGURASI_ANGGOTA[jenis];
  const uname = ambilTeks(tubuh.uname);
  const password = ambilPassword(tubuh.password);
  const nama = ambilTeks(tubuh.nama);
  const idTele = ambilTeks(tubuh.id_tele);

  validasiAtauLempar({
    uname: validasiUname(uname),
    password: validasiPassword(password),
    nama: validasiNama(nama),
    id_tele: validasiIdTele(idTele)
  });

  const [unameAda, teleAda] = await Promise.all([
    personModel.cekUnameAda(uname),
    personModel.cekIdTeleAda(idTele)
  ]);

  const kesalahanDuplikat = {};
  if (unameAda) {
    kesalahanDuplikat.uname = 'Username sudah digunakan';
  }
  if (teleAda) {
    kesalahanDuplikat.id_tele = 'ID Telegram sudah digunakan';
  }
  if (Object.keys(kesalahanDuplikat).length > 0) {
    throw new AppError(409, 'Data sudah digunakan', kesalahanDuplikat);
  }

  const hashPassword = await bcrypt.hash(password, 10);
  let personId;

  try {
    await denganTransaksi(async (koneksi) => {
      personId = await generatePersonId(koneksi);
      await personModel.tambahPerson(
        {
          personId,
          uname,
          hashPassword,
          nama,
          jenisPersonel: peranDb,
          noTlpn: null,
          alamat: null,
          idTele,
          status: 'Aktif'
        },
        koneksi
      );
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      const konflik = err.message.includes('uq_person_id_tele')
        ? { id_tele: 'ID Telegram sudah digunakan' }
        : { uname: 'Username sudah digunakan' };
      throw new AppError(409, 'Data sudah digunakan', konflik);
    }

    throw err;
  }

  return {
    person_id: personId,
    uname,
    nama,
    id_tele: idTele,
    status: 'Aktif',
    boleh_hapus: true
  };
};

const ubahAnggota = async (jenis, unameInput, tubuh = {}) => {
  const { peranDb, label } = KONFIGURASI_ANGGOTA[jenis];
  const anggotaAda = await personModel.cariByUnameDanPeran(
    ambilTeks(unameInput),
    peranDb
  );

  if (!anggotaAda) {
    throw new AppError(404, `${label} tidak ditemukan`);
  }

  const nama = ambilTeks(tubuh.nama);
  const idTele = ambilTeks(tubuh.id_tele);
  const statusInput =
    tubuh.status !== undefined && tubuh.status !== null
      ? ambilTeks(tubuh.status)
      : '';

  validasiAtauLempar({
    nama: validasiNama(nama),
    id_tele: validasiIdTele(idTele),
    status:
      tubuh.status !== undefined && tubuh.status !== null && statusInput === ''
        ? 'Status harus bernilai Aktif atau Nonaktif'
        : validasiStatus(statusInput)
  });

  const statusFinal = statusInput || anggotaAda.status;
  if (idTele !== anggotaAda.id_tele) {
    const teleBentrok = await personModel.cekIdTeleAda(idTele, anggotaAda.person_id);
    if (teleBentrok) {
      throw new AppError(409, 'Data sudah digunakan', {
        id_tele: 'ID Telegram sudah digunakan'
      });
    }
  }

  try {
    await personModel.ubahPenerima(anggotaAda.person_id, {
      nama,
      idTele,
      status: statusFinal
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'Data sudah digunakan', {
        id_tele: 'ID Telegram sudah digunakan'
      });
    }

    throw err;
  }

  return {
    person_id: anggotaAda.person_id,
    uname: anggotaAda.uname,
    nama,
    id_tele: idTele,
    status: statusFinal
  };
};

const hapusAnggota = async (jenis, unameInput) => {
  const { peranDb, label } = KONFIGURASI_ANGGOTA[jenis];
  const unameParam = ambilTeks(unameInput);

  await denganTransaksi(async (koneksi) => {
    const anggotaAda = await personModel.cariByUnameDanPeran(
      unameParam,
      peranDb,
      koneksi
    );
    if (!anggotaAda) {
      throw new AppError(404, `${label} tidak ditemukan`);
    }

    const personId = anggotaAda.person_id;
    const batas12 = batasDuaBelasBulanLaluWIB();
    const batasTanggal12 = batas12.slice(0, 10);

    const [jumlahPeriode, adaPenugasanBaru, adaPengambilanBaru, adaLogBaru] =
      await Promise.all([
        jadwalModel.hitungJumlahPeriode(personId, koneksi),
        jadwalModel.adaTransaksiBaruByPersonId(personId, batas12, koneksi),
        pengambilanModel.adaTransaksiBaruByPersonId(personId, batasTanggal12, koneksi),
        logModel.adaTransaksiBaruByPersonId(personId, batas12, koneksi)
      ]);

    if (jumlahPeriode >= 2) {
      throw new AppError(
        422,
        'Data penerima sudah memiliki riwayat 2 semester atau lebih dan tidak dapat dihapus'
      );
    }

    if (adaPenugasanBaru || adaPengambilanBaru || adaLogBaru) {
      throw new AppError(
        422,
        'Akun masih memiliki jadwal atau riwayat aktivitas berusia kurang dari 12 bulan dan tidak dapat dihapus'
      );
    }

    await pengambilanModel.hapusByPersonId(personId, koneksi);
    await jadwalModel.hapusByPersonId(personId, koneksi);
    await personModel.hapusPerangkatByPersonId(personId, koneksi);
    await logModel.hapusByPersonId(personId, koneksi);
    await personModel.hapusPerson(personId, koneksi);
  });
};

const hapusBanyakAnggota = async (jenis, tubuh = {}) => {
  const { peranDb, label } = KONFIGURASI_ANGGOTA[jenis];
  const daftarUname = validasiDaftarUname(tubuh.uname);

  return denganTransaksi(async (koneksi) => {
    const daftarAda = await personModel.daftarByUnamesDanPeran(
      daftarUname,
      peranDb,
      koneksi
    );
    if (daftarAda.length === 0) {
      throw new AppError(404, `${label} tidak ditemukan`);
    }

    const batas12 = batasDuaBelasBulanLaluWIB();
    const batasTanggal12 = batas12.slice(0, 10);

    for (const anggota of daftarAda) {
      const [jumlahPeriode, adaPenugasanBaru, adaPengambilanBaru, adaLogBaru] =
        await Promise.all([
          jadwalModel.hitungJumlahPeriode(anggota.person_id, koneksi),
          jadwalModel.adaTransaksiBaruByPersonId(anggota.person_id, batas12, koneksi),
          pengambilanModel.adaTransaksiBaruByPersonId(
            anggota.person_id,
            batasTanggal12,
            koneksi
          ),
          logModel.adaTransaksiBaruByPersonId(anggota.person_id, batas12, koneksi)
        ]);

      if (jumlahPeriode >= 2) {
        throw new AppError(
          422,
          'Terdapat akun penerima yang sudah memiliki riwayat 2 semester atau lebih dan tidak dapat dihapus'
        );
      }

      if (adaPenugasanBaru || adaPengambilanBaru || adaLogBaru) {
        throw new AppError(
          422,
          'Terdapat akun yang masih memiliki jadwal atau riwayat aktivitas berusia kurang dari 12 bulan dan tidak dapat dihapus'
        );
      }
    }

    for (const anggota of daftarAda) {
      await pengambilanModel.hapusByPersonId(anggota.person_id, koneksi);
      await jadwalModel.hapusByPersonId(anggota.person_id, koneksi);
      await personModel.hapusPerangkatByPersonId(anggota.person_id, koneksi);
      await logModel.hapusByPersonId(anggota.person_id, koneksi);
      await personModel.hapusPerson(anggota.person_id, koneksi);
    }

    return { jumlah_terhapus: daftarAda.length };
  });
};

const resetPasswordAnggota = async (jenis, unameInput, tubuh = {}) => {
  const { peranDb, label } = KONFIGURASI_ANGGOTA[jenis];
  const anggotaAda = await personModel.cariByUnameDanPeran(
    ambilTeks(unameInput),
    peranDb
  );

  if (!anggotaAda) {
    throw new AppError(404, `${label} tidak ditemukan`);
  }

  const passwordBaru = ambilPassword(tubuh.password_baru);
  validasiAtauLempar({
    password_baru: validasiPassword(passwordBaru, 'Password baru')
  });

  const hashPassword = await bcrypt.hash(passwordBaru, 10);
  await personModel.ubahPassword(anggotaAda.person_id, hashPassword);
};

const informasiSaya = async (uname) => {
  const hariIni = namaHariWIB();
  const tanggalHariIni = tanggalHariIniWIB();

  const [profil, periodeAktif] = await Promise.all([
    personModel.cariPenerimaByUname(uname),
    periodeModel.ambilPeriodeAktif()
  ]);

  if (!profil || profil.status !== 'Aktif') {
    throw new AppError(404, 'Akun tidak ditemukan');
  }

  const [daftarHari, sudahMengambil] = await Promise.all([
    periodeAktif
      ? jadwalModel.daftarHariMengajar(profil.person_id, periodeAktif.periode_id)
      : Promise.resolve([]),
    pengambilanModel.sudahMengambilPadaTanggal(profil.person_id, tanggalHariIni)
  ]);

  return {
    person_id: profil.person_id,
    uname: profil.uname,
    nama: profil.nama,
    jenis: petakanPeranPublik(profil.peran),
    id_tele: profil.id_tele,
    hari: daftarHari,
    hari_ini: hariIni,
    berjadwal_hari_ini: daftarHari.includes(hariIni),
    sudah_mengambil: sudahMengambil
  };
};

const gantiPasswordSaya = async (uname, tubuh = {}) => {
  const passwordLama = ambilPassword(tubuh.password_lama);
  const passwordBaru = ambilPassword(tubuh.password_baru);

  validasiAtauLempar({
    password_lama: wajibIsi(passwordLama, 'Password lama'),
    password_baru: validasiPassword(passwordBaru, 'Password baru')
  });

  const akun = await personModel.cariLoginByUname(uname);
  if (!akun || akun.status !== 'Aktif') {
    throw new AppError(404, 'Akun tidak ditemukan');
  }

  const cocok = await bcrypt.compare(passwordLama, akun.pass);
  if (!cocok) {
    throw new AppError(400, 'Data tidak valid', {
      password_lama: 'Password lama salah'
    });
  }

  const hashBaru = await bcrypt.hash(passwordBaru, 10);
  await personModel.ubahPassword(akun.person_id, hashBaru);

  return buatPasanganToken(
    {
      uname: akun.uname,
      peran: petakanPeranPublik(akun.jenis_personel)
    },
    hashBaru
  );
};

const KOLOM_WAJIB_CSV = ['username', 'password', 'nama', 'telegram', 'role'];
const LABEL_KOLOM_CSV_ANGGOTA = {
  username: 'Username',
  password: 'Password',
  nama: 'Nama',
  telegram: 'ID Telegram',
  role: 'Peran'
};
const MAKS_BARIS_CSV = 500;
const MAKS_ERROR_CSV = 20;

const ambilTemplateCsv = () => ({
  nama_berkas: TEMPLATE_CSV_NAMA,
  konten_csv: TEMPLATE_CSV_KONTEN
});

const imporAnggotaCsv = async (tubuh = {}) => {
  if (typeof tubuh.csv !== 'string' || tubuh.csv.trim() === '') {
    throw new AppError(400, 'Berkas CSV wajib diisi');
  }

  const hasilParse = parseCsv(tubuh.csv);
  if (hasilParse.error) {
    throw new AppError(400, hasilParse.error);
  }

  const indeks = {};
  for (const kolomWajib of KOLOM_WAJIB_CSV) {
    const posisi = [];
    hasilParse.header.forEach((nama, i) => {
      if (nama === kolomWajib) posisi.push(i);
    });
    if (posisi.length !== 1) {
      throw new AppError(
        400,
        'Baris judul CSV wajib memuat kolom: username, password, nama, telegram, role'
      );
    }
    indeks[kolomWajib] = posisi[0];
  }

  const { header, baris } = hasilParse;
  if (baris.length === 0) {
    throw new AppError(400, 'Berkas CSV tidak memuat data anggota');
  }
  if (baris.length > MAKS_BARIS_CSV) {
    throw new AppError(400, `Maksimal ${MAKS_BARIS_CSV} baris data dalam satu kali impor CSV`);
  }

  const kesalahan = {};
  let totalKesalahan = 0;
  const catatError = (nomorBaris, kolom, pesan) => {
    totalKesalahan += 1;
    if (Object.keys(kesalahan).length < MAKS_ERROR_CSV) {
      const labelKolom = LABEL_KOLOM_CSV_ANGGOTA[kolom] || kolom;
      kesalahan[`baris_${nomorBaris}_${kolom}`] =
        kolom === 'baris'
          ? `Baris ${nomorBaris}: ${pesan}`
          : `Baris ${nomorBaris} (${labelKolom}): ${pesan}`;
    }
  };

  const unameTerlihat = new Set();
  const idTeleTerlihat = new Set();
  const kandidat = [];

  for (const item of baris) {
    const { nomorBaris, kolom } = item;
    if (kolom.length !== header.length) {
      catatError(nomorBaris, 'baris', 'Jumlah kolom tidak sesuai baris judul');
      continue;
    }

    const uname = bersihkanTeks(kolom[indeks.username]);
    const password = String(kolom[indeks.password] ?? '');
    const nama = bersihkanTeks(kolom[indeks.nama]);
    const idTele = bersihkanTeks(kolom[indeks.telegram]);
    const jenis = bersihkanTeks(kolom[indeks.role]);

    const errUname = validasiUname(uname, 'Username');
    const errPassword = validasiPassword(password);
    const errNama = validasiNama(nama);
    const errIdTele = validasiIdTele(idTele, 'Telegram');
    const jenisDb =
      jenis === 'Asisten'
        ? 'Asisten Dosen'
        : jenis === 'Instruktur'
          ? 'Instruktur'
          : null;

    let barisValid = true;
    if (errUname) {
      catatError(nomorBaris, 'username', errUname);
      barisValid = false;
    } else {
      const kunciUname = uname.toLowerCase();
      if (unameTerlihat.has(kunciUname)) {
        catatError(nomorBaris, 'username', 'Username duplikat di dalam berkas CSV');
        barisValid = false;
      } else {
        unameTerlihat.add(kunciUname);
      }
    }

    if (errPassword) {
      catatError(nomorBaris, 'password', errPassword);
      barisValid = false;
    }
    if (errNama) {
      catatError(nomorBaris, 'nama', errNama);
      barisValid = false;
    }

    if (errIdTele) {
      catatError(nomorBaris, 'telegram', errIdTele);
      barisValid = false;
    } else {
      const kunciTele = idTele.toLowerCase();
      if (idTeleTerlihat.has(kunciTele)) {
        catatError(nomorBaris, 'telegram', 'ID Telegram duplikat di dalam berkas CSV');
        barisValid = false;
      } else {
        idTeleTerlihat.add(kunciTele);
      }
    }

    if (!jenisDb) {
      catatError(nomorBaris, 'role', 'Role harus bernilai Asisten atau Instruktur');
      barisValid = false;
    }

    if (barisValid) {
      kandidat.push({ nomorBaris, uname, password, nama, idTele, jenisPersonel: jenisDb });
    }
  }

  if (kandidat.length > 0) {
    const [unameAdaDb, idTeleAdaDb] = await Promise.all([
      personModel.daftarUnameAda(kandidat.map((k) => k.uname)),
      personModel.daftarIdTeleAda(kandidat.map((k) => k.idTele))
    ]);
    const setUnameDb = new Set(unameAdaDb.map((u) => u.toLowerCase()));
    const setIdTeleDb = new Set(idTeleAdaDb.map((t) => t.toLowerCase()));

    for (const k of kandidat) {
      if (setUnameDb.has(k.uname.toLowerCase())) {
        catatError(k.nomorBaris, 'username', 'Username sudah digunakan');
      }
      if (setIdTeleDb.has(k.idTele.toLowerCase())) {
        catatError(k.nomorBaris, 'telegram', 'ID Telegram sudah digunakan');
      }
    }
  }

  if (totalKesalahan > 0) {
    if (totalKesalahan > MAKS_ERROR_CSV) {
      kesalahan.lainnya = `Dan ${totalKesalahan - MAKS_ERROR_CSV} kesalahan lainnya`;
    }
    throw new AppError(
      400,
      `Impor dibatalkan: ditemukan ${totalKesalahan} kesalahan pada berkas CSV`,
      kesalahan
    );
  }

  const dataSiap = [];
  let jumlahAsisten = 0;
  let jumlahInstruktur = 0;
  for (const k of kandidat) {
    const hashPassword = await bcrypt.hash(k.password, 10);
    dataSiap.push({ ...k, hashPassword });
    if (k.jenisPersonel === 'Asisten Dosen') jumlahAsisten += 1;
    else jumlahInstruktur += 1;
  }

  try {
    await denganTransaksi(async (koneksi) => {
      const nomorAwal = await personModel.ambilNomorIdBerikutnya(koneksi);
      if (nomorAwal + dataSiap.length - 1 > 999) {
        throw new AppError(
          422,
          'Kapasitas data akun tidak mencukupi untuk jumlah impor'
        );
      }

      for (let i = 0; i < dataSiap.length; i += 1) {
        const row = dataSiap[i];
        await personModel.tambahPerson(
          {
            personId: `PS-${String(nomorAwal + i).padStart(3, '0')}`,
            uname: row.uname,
            hashPassword: row.hashPassword,
            nama: row.nama,
            jenisPersonel: row.jenisPersonel,
            noTlpn: null,
            alamat: null,
            idTele: row.idTele,
            status: 'Aktif'
          },
          koneksi
        );
      }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new AppError(
        409,
        'Impor dibatalkan: terdapat username atau ID Telegram yang sudah digunakan'
      );
    }
    throw err;
  }

  return {
    jumlah_berhasil: dataSiap.length,
    jumlah_asisten: jumlahAsisten,
    jumlah_instruktur: jumlahInstruktur
  };
};

module.exports = {
  daftarAdmin,
  detailAdmin,
  tambahAdmin,
  ubahAdmin,
  hapusAdmin,
  hapusBanyakAdmin,
  resetPasswordAdmin,
  daftarAnggota,
  tambahAnggota,
  ubahAnggota,
  hapusAnggota,
  hapusBanyakAnggota,
  resetPasswordAnggota,
  ambilTemplateCsv,
  imporAnggotaCsv,
  informasiSaya,
  gantiPasswordSaya
};
