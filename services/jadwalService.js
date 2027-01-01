const { denganTransaksi } = require('../config/db');
const personModel = require('../models/personModel');
const periodeModel = require('../models/periodeModel');
const matakuliahModel = require('../models/matakuliahModel');
const jadwalModel = require('../models/jadwalModel');
const pengambilanModel = require('../models/pengambilanModel');
const AppError = require('../utils/appError');
const {
  TEMPLATE_CSV_JADWAL_NAMA,
  TEMPLATE_CSV_JADWAL_KONTEN,
  parseCsv
} = require('../utils/csv');
const { petakanPeranPublik } = require('../utils/peran');
const {
  namaHariWIB,
  tanggalHariIniWIB,
  waktuSekarangWIB,
  sudahBerusiaDuaBelasBulan
} = require('../utils/waktu');
const {
  DAFTAR_HARI,
  bersihkanTeks,
  ambilTeks,
  validasiUname,
  validasiHari,
  validasiKodeMk,
  validasiPeriodeId,
  validasiSemester,
  validasiTahunAjaran,
  validasiAtauLempar
} = require('../utils/validasi');

const bolehHapusPenugasan = (item) => {
  return sudahBerusiaDuaBelasBulan(item.created_at) || !Boolean(item.ada_transaksi);
};

const tanganiErrorDuplikatJadwal = (err, pesanHari) => {
  const duplikatUnik =
    err.code === 'ER_DUP_ENTRY' &&
    err.message.includes('uq_penugasan_person_mk_hari_periode');
  const duplikatTrigger =
    (err.code === 'ER_SIGNAL_EXCEPTION' || err.errno === 1644) &&
    err.message.includes('Duplikasi hari mengajar');

  if (duplikatUnik || duplikatTrigger) {
    throw new AppError(409, 'Jadwal sudah ada', { hari: pesanHari });
  }
};

const cariPeriode = async (koneksi, { periodeId, semester, tahunAjaran }) => {
  if (periodeId) {
    return periodeModel.cariById(periodeId, koneksi);
  }

  if (semester && tahunAjaran) {
    return periodeModel.cariBySemesterTahun(semester, tahunAjaran, koneksi);
  }

  return periodeModel.ambilPeriodeAktif(koneksi);
};

const daftarMatakuliah = async () => {
  return matakuliahModel.daftarMatakuliah();
};

const daftarJadwal = async (query = {}) => {
  const q = ambilTeks(query.q);
  const unameParam = ambilTeks(query.uname);
  const periodeIdParam = ambilTeks(query.periode_id);

  validasiAtauLempar({
    uname: unameParam ? validasiUname(unameParam) : null,
    periode_id: validasiPeriodeId(periodeIdParam)
  });

  let periodeIdTarget = periodeIdParam;
  if (!periodeIdTarget) {
    const periodeAktif = await periodeModel.ambilPeriodeAktif();
    if (!periodeAktif) {
      return [];
    }

    periodeIdTarget = periodeAktif.periode_id;
  }

  const daftar = await jadwalModel.daftarJadwal({
    periodeId: periodeIdTarget,
    uname: unameParam,
    q
  });

  return daftar.map(({ ada_transaksi: _adaTransaksi, ...item }) => ({
    ...item,
    boleh_hapus: sudahBerusiaDuaBelasBulan(item.created_at) || !Boolean(_adaTransaksi)
  }));
};

const detailJadwalPengguna = async (unameInput, query = {}) => {
  const unameParam = ambilTeks(unameInput);
  const periodeIdParam = ambilTeks(query.periode_id);

  validasiAtauLempar({
    uname: validasiUname(unameParam),
    periode_id: validasiPeriodeId(periodeIdParam)
  });

  const penerima = await personModel.cariPenerimaByUname(unameParam);
  if (!penerima) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  const periode = periodeIdParam
    ? await periodeModel.cariById(periodeIdParam)
    : await periodeModel.ambilPeriodeAktif();
  if (!periode) {
    throw new AppError(404, 'Periode akademik tidak ditemukan');
  }

  const daftar = await jadwalModel.daftarJadwal({
    periodeId: periode.periode_id,
    uname: penerima.uname,
    q: ''
  });
  if (daftar.length === 0) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  const daftarJadwalItem = daftar.map((item) => ({
    penugasan_id: item.penugasan_id,
    kode_mk: item.kode_mk,
    nama_matakuliah: item.nama_matakuliah,
    hari: item.hari,
    created_at: item.created_at,
    boleh_hapus: bolehHapusPenugasan(item)
  }));

  return {
    person_id: penerima.person_id,
    uname: penerima.uname,
    nama: penerima.nama,
    jenis: petakanPeranPublik(penerima.peran),
    status: penerima.status,
    periode_id: periode.periode_id,
    tahun_ajaran: periode.tahun_ajaran,
    semester: periode.semester,
    boleh_hapus_semua: daftarJadwalItem.every((item) => item.boleh_hapus),
    daftar_jadwal: daftarJadwalItem
  };
};

const tambahJadwal = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const hari = ambilTeks(tubuh.hari);
  const kodeMk = ambilTeks(tubuh.kode_mk);
  const periodeIdInput = ambilTeks(tubuh.periode_id);
  const semesterInput = ambilTeks(tubuh.semester);
  const tahunAjaranInput = ambilTeks(tubuh.tahun_ajaran);

  const petaKesalahan = {
    uname: validasiUname(uname),
    hari: validasiHari(hari),
    kode_mk: validasiKodeMk(kodeMk),
    periode_id: validasiPeriodeId(periodeIdInput),
    semester: validasiSemester(semesterInput),
    tahun_ajaran: validasiTahunAjaran(tahunAjaranInput)
  };

  if (!periodeIdInput && (semesterInput || tahunAjaranInput)) {
    if (!semesterInput && !petaKesalahan.semester) {
      petaKesalahan.semester = 'Semester wajib diisi bersama tahun ajaran';
    }
    if (!tahunAjaranInput && !petaKesalahan.tahun_ajaran) {
      petaKesalahan.tahun_ajaran = 'Tahun ajaran wajib diisi bersama semester';
    }
  }

  validasiAtauLempar(petaKesalahan);

  const [anggota, matakuliah] = await Promise.all([
    personModel.cariPenerimaByUname(uname),
    matakuliahModel.cariByKode(kodeMk)
  ]);

  if (!anggota) {
    throw new AppError(400, 'Data tidak valid', {
      uname: 'Username bukan Asisten atau Instruktur yang terdaftar'
    });
  }

  if (anggota.status !== 'Aktif') {
    throw new AppError(400, 'Data tidak valid', {
      uname: 'Akun Asisten atau Instruktur tidak aktif'
    });
  }

  if (!matakuliah) {
    throw new AppError(400, 'Data tidak valid', {
      kode_mk: 'Mata kuliah tidak ditemukan'
    });
  }

  let penugasanId;
  let periode;
  const createdAt = waktuSekarangWIB();

  try {
    await denganTransaksi(async (koneksi) => {
      periode = await cariPeriode(koneksi, {
        periodeId: periodeIdInput,
        semester: semesterInput,
        tahunAjaran: tahunAjaranInput
      });

      if (!periode) {
        const kesalahanPeriode = periodeIdInput
          ? { periode_id: 'Periode akademik tidak ditemukan' }
          : semesterInput && tahunAjaranInput
            ? {
                semester: 'Periode akademik untuk semester dan tahun ajaran tersebut tidak ditemukan',
                tahun_ajaran: 'Periode akademik untuk semester dan tahun ajaran tersebut tidak ditemukan'
              }
            : { periode_id: 'Periode akademik aktif belum tersedia' };

        throw new AppError(400, 'Data tidak valid', kesalahanPeriode);
      }

      const duplikat = await jadwalModel.cekDuplikat(
        {
          personId: anggota.person_id,
          kodeMk: matakuliah.kode_mk,
          hari,
          periodeId: periode.periode_id
        },
        koneksi
      );

      if (duplikat) {
        throw new AppError(409, 'Jadwal sudah ada', {
          hari: 'Jadwal untuk mata kuliah dan hari tersebut sudah ada'
        });
      }

      const nomorBaru = await jadwalModel.ambilNomorIdBerikutnya(koneksi);
      if (nomorBaru > 999) {
        throw new AppError(422, 'Kapasitas data jadwal sudah penuh');
      }

      penugasanId = `PN-${String(nomorBaru).padStart(3, '0')}`;

      await jadwalModel.tambahJadwal(
        {
          penugasanId,
          personId: anggota.person_id,
          kodeMk: matakuliah.kode_mk,
          periodeId: periode.periode_id,
          hari,
          createdAt
        },
        koneksi
      );
    });
  } catch (err) {
    tanganiErrorDuplikatJadwal(err, 'Jadwal untuk mata kuliah dan hari tersebut sudah ada');
    throw err;
  }

  const adaTransaksi = await jadwalModel.cekAdaTransaksi(
    anggota.person_id,
    periode.periode_id
  );

  return {
    penugasan_id: penugasanId,
    person_id: anggota.person_id,
    uname: anggota.uname,
    nama: anggota.nama,
    jenis: petakanPeranPublik(anggota.peran),
    status: anggota.status,
    kode_mk: matakuliah.kode_mk,
    nama_matakuliah: matakuliah.nama_matakuliah,
    hari,
    periode_id: periode.periode_id,
    tahun_ajaran: periode.tahun_ajaran,
    semester: periode.semester,
    created_at: createdAt,
    boleh_hapus: !adaTransaksi
  };
};

const ubahJadwal = async (unameInput, hariLamaInput, tubuh = {}, query = {}) => {
  const unameParam = ambilTeks(unameInput);
  const hariLamaParam = ambilTeks(hariLamaInput);
  const hariBaru = ambilTeks(tubuh.hari);
  const kodeMkFilter = ambilTeks(tubuh.kode_mk || query.kode_mk);
  const kodeMkBaru = ambilTeks(tubuh.kode_mk_baru);
  const periodeIdFilter = ambilTeks(tubuh.periode_id || query.periode_id);

  if (!DAFTAR_HARI.includes(hariLamaParam)) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  validasiAtauLempar({
    hari: validasiHari(hariBaru),
    kode_mk: kodeMkFilter ? validasiKodeMk(kodeMkFilter) : null,
    kode_mk_baru: kodeMkBaru ? validasiKodeMk(kodeMkBaru, 'Kode mata kuliah baru') : null,
    periode_id: validasiPeriodeId(periodeIdFilter)
  });

  const jadwalLama = await jadwalModel.cariJadwalSpesifik({
    uname: unameParam,
    hari: hariLamaParam,
    kodeMk: kodeMkFilter,
    periodeId: periodeIdFilter
  });

  if (!jadwalLama) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  if (jadwalLama.status !== 'Aktif') {
    throw new AppError(400, 'Data tidak valid', {
      uname: 'Akun Asisten atau Instruktur tidak aktif'
    });
  }

  let targetMk = {
    kode_mk: jadwalLama.kode_mk,
    nama_matakuliah: jadwalLama.nama_matakuliah
  };

  if (kodeMkBaru && kodeMkBaru !== jadwalLama.kode_mk) {
    const mkBaru = await matakuliahModel.cariByKode(kodeMkBaru);
    if (!mkBaru) {
      throw new AppError(400, 'Data tidak valid', {
        kode_mk_baru: 'Mata kuliah baru tidak ditemukan'
      });
    }

    targetMk = mkBaru;
  }

  if (hariBaru !== jadwalLama.hari || targetMk.kode_mk !== jadwalLama.kode_mk) {
    const duplikat = await jadwalModel.cekDuplikat({
      personId: jadwalLama.person_id,
      kodeMk: targetMk.kode_mk,
      hari: hariBaru,
      periodeId: jadwalLama.periode_id,
      kecualikanPenugasanId: jadwalLama.penugasan_id
    });

    if (duplikat) {
      throw new AppError(409, 'Jadwal sudah ada', {
        hari: 'Pengguna sudah memiliki jadwal mata kuliah pada hari tersebut'
      });
    }

    try {
      await jadwalModel.ubahJadwal(jadwalLama.penugasan_id, {
        hari: hariBaru,
        kodeMk: targetMk.kode_mk
      });
    } catch (err) {
      tanganiErrorDuplikatJadwal(
        err,
        'Pengguna sudah memiliki jadwal mata kuliah pada hari tersebut'
      );
      throw err;
    }
  }

  return {
    penugasan_id: jadwalLama.penugasan_id,
    person_id: jadwalLama.person_id,
    uname: jadwalLama.uname,
    nama: jadwalLama.nama,
    jenis: jadwalLama.jenis,
    status: jadwalLama.status,
    kode_mk: targetMk.kode_mk,
    nama_matakuliah: targetMk.nama_matakuliah,
    hari: hariBaru,
    periode_id: jadwalLama.periode_id,
    tahun_ajaran: jadwalLama.tahun_ajaran,
    semester: jadwalLama.semester,
    created_at: jadwalLama.created_at,
    boleh_hapus: bolehHapusPenugasan(jadwalLama)
  };
};

const hapusJadwal = async (unameInput, hariInput, tubuh = {}, query = {}) => {
  const unameParam = ambilTeks(unameInput);
  const hariParam = ambilTeks(hariInput);
  const kodeMk = ambilTeks(query.kode_mk || tubuh.kode_mk);
  const periodeIdParam = ambilTeks(query.periode_id || tubuh.periode_id);

  if (!DAFTAR_HARI.includes(hariParam)) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  validasiAtauLempar({
    kode_mk: kodeMk ? validasiKodeMk(kodeMk) : null,
    periode_id: validasiPeriodeId(periodeIdParam)
  });

  let periodeIdTarget = periodeIdParam;
  if (!periodeIdTarget) {
    const periodeAktif = await periodeModel.ambilPeriodeAktif();
    periodeIdTarget = periodeAktif ? periodeAktif.periode_id : '';
  }

  const daftarTarget = await jadwalModel.daftarTargetHapus({
    uname: unameParam,
    hari: hariParam,
    kodeMk,
    periodeId: periodeIdTarget
  });

  if (daftarTarget.length === 0) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  const adaYangTerkunci = daftarTarget.some((item) => !bolehHapusPenugasan(item));
  if (adaYangTerkunci) {
    throw new AppError(
      422,
      'Jadwal yang sudah memiliki riwayat aktivitas kurang dari 12 bulan tidak dapat dihapus'
    );
  }

  const terhapus = await jadwalModel.hapusByIds(
    daftarTarget.map((item) => item.penugasan_id)
  );

  if (terhapus === 0) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }
};

const MAKS_HAPUS_BANYAK = 500;

const hapusBanyakJadwal = async (tubuh = {}) => {
  const mentah = tubuh.penugasan_id;
  if (!Array.isArray(mentah) || mentah.length === 0) {
    throw new AppError(400, 'Data tidak valid', {
      penugasan_id: 'Pilih minimal satu jadwal yang valid untuk dihapus'
    });
  }

  const daftarId = [];
  for (const item of mentah) {
    const id = ambilTeks(item);
    if (!/^PN-\d{3}$/.test(id)) {
      throw new AppError(400, 'Data tidak valid', {
        penugasan_id: 'Pilih minimal satu jadwal yang valid untuk dihapus'
      });
    }
    daftarId.push(id);
  }

  const daftarIdUnik = [...new Set(daftarId)];
  if (daftarIdUnik.length > MAKS_HAPUS_BANYAK) {
    throw new AppError(400, 'Data tidak valid', {
      penugasan_id: `Maksimal ${MAKS_HAPUS_BANYAK} jadwal dapat dihapus dalam satu permintaan`
    });
  }

  return denganTransaksi(async (koneksi) => {
    const daftarAda = await jadwalModel.daftarByIds(daftarIdUnik, koneksi);
    if (daftarAda.length === 0) {
      throw new AppError(404, 'Jadwal tidak ditemukan');
    }

    const adaYangTerkunci = daftarAda.some((item) => !bolehHapusPenugasan(item));
    if (adaYangTerkunci) {
      throw new AppError(
        422,
        'Terdapat jadwal yang sudah memiliki riwayat aktivitas kurang dari 12 bulan dan tidak dapat dihapus'
      );
    }

    const jumlahTerhapus = await jadwalModel.hapusByIds(
      daftarAda.map((item) => item.penugasan_id),
      koneksi
    );

    return { jumlah_terhapus: jumlahTerhapus };
  });
};

const ringkasanHariIni = async () => {
  const hari = namaHariWIB();
  const tanggal = tanggalHariIniWIB();
  const periodeAktif = await periodeModel.ambilPeriodeAktif();

  if (hari === 'Minggu' || !periodeAktif) {
    return {
      hari,
      tanggal,
      jumlah_makan_siang: 0,
      sudah_mengambil: 0,
      belum_mengambil: 0,
      periode_id: periodeAktif ? periodeAktif.periode_id : null,
      tahun_ajaran: periodeAktif ? periodeAktif.tahun_ajaran : null,
      semester: periodeAktif ? periodeAktif.semester : null,
      daftar_penerima: []
    };
  }

  const daftarPenerima = await pengambilanModel.daftarStatusPengambilanHariIni({
    hari,
    tanggal,
    periodeId: periodeAktif.periode_id
  });
  const jumlahMakanSiang = daftarPenerima.length;
  const sudahMengambil = daftarPenerima.filter((item) => item.sudah_mengambil).length;

  return {
    hari,
    tanggal,
    jumlah_makan_siang: jumlahMakanSiang,
    sudah_mengambil: sudahMengambil,
    belum_mengambil: Math.max(jumlahMakanSiang - sudahMengambil, 0),
    periode_id: periodeAktif.periode_id,
    tahun_ajaran: periodeAktif.tahun_ajaran,
    semester: periodeAktif.semester,
    daftar_penerima: daftarPenerima
  };
};

const KOLOM_WAJIB_CSV_JADWAL = ['username', 'kode_mk', 'hari'];
const LABEL_KOLOM_CSV_JADWAL = {
  username: 'Username',
  kode_mk: 'Kode Mata Kuliah',
  hari: 'Hari'
};
const MAKS_BARIS_CSV_JADWAL = 500;
const MAKS_PENUGASAN_CSV_JADWAL = 500;
const MAKS_ERROR_CSV_JADWAL = 20;
const PETA_HARI_NORMAL = Object.fromEntries(DAFTAR_HARI.map((h) => [h.toLowerCase(), h]));

const parseDaftarHariCsv = (nilai) => {
  const teks = bersihkanTeks(nilai);
  if (teks === '') {
    return { error: 'Hari wajib diisi' };
  }

  const bagian = teks.split(';');
  const daftarHari = [];
  const terlihat = new Set();

  for (const segmen of bagian) {
    const bersih = segmen.trim();
    if (bersih === '') {
      return {
        error: 'Format daftar hari tidak valid, periksa tanda pemisah (;)'
      };
    }

    const hariNormal = PETA_HARI_NORMAL[bersih.toLowerCase()];
    if (!hariNormal) {
      return {
        error: `Hari '${bersih}' tidak valid (harus antara Senin sampai Sabtu)`
      };
    }

    if (terlihat.has(hariNormal)) {
      return {
        error: `Hari '${hariNormal}' duplikat pada baris yang sama`
      };
    }

    terlihat.add(hariNormal);
    daftarHari.push(hariNormal);
  }

  return { daftarHari };
};

const ambilTemplateCsv = () => ({
  nama_berkas: TEMPLATE_CSV_JADWAL_NAMA,
  konten_csv: TEMPLATE_CSV_JADWAL_KONTEN
});

const imporJadwalCsv = async (tubuh = {}) => {
  if (typeof tubuh.csv !== 'string' || tubuh.csv.trim() === '') {
    throw new AppError(400, 'Berkas CSV wajib diisi');
  }

  const periodeIdInput = ambilTeks(tubuh.periode_id);
  validasiAtauLempar({
    periode_id: validasiPeriodeId(periodeIdInput)
  });

  const periode = await cariPeriode(undefined, { periodeId: periodeIdInput });
  if (!periode) {
    throw new AppError(400, 'Data tidak valid', {
      periode_id: periodeIdInput
        ? 'Periode akademik tidak ditemukan'
        : 'Periode akademik aktif belum tersedia'
    });
  }

  const hasilParse = parseCsv(tubuh.csv);
  if (hasilParse.error) {
    throw new AppError(400, hasilParse.error);
  }

  const indeks = {};
  for (const kolomWajib of KOLOM_WAJIB_CSV_JADWAL) {
    const posisi = [];
    hasilParse.header.forEach((nama, i) => {
      if (nama === kolomWajib) posisi.push(i);
    });
    if (posisi.length !== 1) {
      throw new AppError(400, 'Baris judul CSV wajib memuat kolom: username, kode_mk, hari');
    }
    indeks[kolomWajib] = posisi[0];
  }

  const { header, baris } = hasilParse;
  if (baris.length === 0) {
    throw new AppError(400, 'Berkas CSV tidak memuat data jadwal');
  }
  if (baris.length > MAKS_BARIS_CSV_JADWAL) {
    throw new AppError(
      400,
      `Maksimal ${MAKS_BARIS_CSV_JADWAL} baris data dalam satu kali impor CSV`
    );
  }

  const kesalahan = {};
  let totalKesalahan = 0;
  const catatError = (nomorBaris, kolom, pesan) => {
    totalKesalahan += 1;
    if (Object.keys(kesalahan).length < MAKS_ERROR_CSV_JADWAL) {
      const kunciDasar = `baris_${nomorBaris}_${kolom}`;
      const kunci = Object.prototype.hasOwnProperty.call(kesalahan, kunciDasar)
        ? `${kunciDasar}_${totalKesalahan}`
        : kunciDasar;
      const labelKolom = LABEL_KOLOM_CSV_JADWAL[kolom] || kolom;
      kesalahan[kunci] =
        kolom === 'baris'
          ? `Baris ${nomorBaris}: ${pesan}`
          : `Baris ${nomorBaris} (${labelKolom}): ${pesan}`;
    }
  };

  const kombinasiCsvTerlihat = new Set();
  const kandidat = [];

  for (const item of baris) {
    const { nomorBaris, kolom } = item;
    if (kolom.length !== header.length) {
      catatError(nomorBaris, 'baris', 'Jumlah kolom tidak sesuai baris judul');
      continue;
    }

    const uname = bersihkanTeks(kolom[indeks.username]);
    const kodeMk = bersihkanTeks(kolom[indeks.kode_mk]);
    const hariMentah = kolom[indeks.hari];

    const errUname = validasiUname(uname, 'Username');
    const errKodeMk = validasiKodeMk(kodeMk, 'Kode mata kuliah');
    const hasilHari = parseDaftarHariCsv(hariMentah);

    let barisValid = true;
    if (errUname) {
      catatError(nomorBaris, 'username', errUname);
      barisValid = false;
    }
    if (errKodeMk) {
      catatError(nomorBaris, 'kode_mk', errKodeMk);
      barisValid = false;
    }
    if (hasilHari.error) {
      catatError(nomorBaris, 'hari', hasilHari.error);
      barisValid = false;
    }

    if (barisValid) {
      for (const hari of hasilHari.daftarHari) {
        const kunciCsv = `${uname.toLowerCase()}|${kodeMk.toLowerCase()}|${hari}`;
        if (kombinasiCsvTerlihat.has(kunciCsv)) {
          catatError(
            nomorBaris,
            'hari',
            `Jadwal untuk mata kuliah dan hari ${hari} duplikat di dalam berkas CSV`
          );
        } else {
          kombinasiCsvTerlihat.add(kunciCsv);
          kandidat.push({ nomorBaris, uname, kodeMk, hari });
        }
      }
    }
  }

  if (kandidat.length > MAKS_PENUGASAN_CSV_JADWAL) {
    throw new AppError(
      400,
      `Maksimal ${MAKS_PENUGASAN_CSV_JADWAL} jadwal dalam satu kali impor CSV`
    );
  }

  const dataSiap = [];
  if (kandidat.length > 0) {
    const daftarUnameUnik = [...new Set(kandidat.map((k) => k.uname))];
    const daftarKodeMkUnik = [...new Set(kandidat.map((k) => k.kodeMk))];
    const [daftarPerson, daftarMk] = await Promise.all([
      personModel.daftarByUnames(daftarUnameUnik),
      matakuliahModel.daftarByKodes(daftarKodeMkUnik)
    ]);

    const petaPerson = new Map(daftarPerson.map((p) => [p.uname.toLowerCase(), p]));
    const petaMk = new Map(daftarMk.map((m) => [m.kode_mk.toLowerCase(), m]));

    const daftarPersonIdAktif = [
      ...new Set(
        daftarPerson
          .filter(
            (p) =>
              (p.jenis_personel === 'Asisten Dosen' ||
                p.jenis_personel === 'Instruktur') &&
              p.status === 'Aktif'
          )
          .map((p) => p.person_id)
      )
    ];

    const daftarJadwalDb = await jadwalModel.daftarPenugasanPadaPeriode({
      periodeId: periode.periode_id,
      daftarPersonId: daftarPersonIdAktif
    });
    const setJadwalDb = new Set(
      daftarJadwalDb.map(
        (j) => `${j.person_id}|${j.kode_mk.toLowerCase()}|${j.hari}`
      )
    );

    const barisErrorUnameTerlapor = new Set();
    const barisErrorMkTerlapor = new Set();

    for (const k of kandidat) {
      const person = petaPerson.get(k.uname.toLowerCase());
      let personValid = true;
      if (!person) {
        personValid = false;
        if (!barisErrorUnameTerlapor.has(k.nomorBaris)) {
          barisErrorUnameTerlapor.add(k.nomorBaris);
          catatError(k.nomorBaris, 'username', 'Username tidak terdaftar');
        }
      } else if (
        person.jenis_personel !== 'Asisten Dosen' &&
        person.jenis_personel !== 'Instruktur'
      ) {
        personValid = false;
        if (!barisErrorUnameTerlapor.has(k.nomorBaris)) {
          barisErrorUnameTerlapor.add(k.nomorBaris);
          catatError(
            k.nomorBaris,
            'username',
            'Username bukan Asisten atau Instruktur yang terdaftar'
          );
        }
      } else if (person.status !== 'Aktif') {
        personValid = false;
        if (!barisErrorUnameTerlapor.has(k.nomorBaris)) {
          barisErrorUnameTerlapor.add(k.nomorBaris);
          catatError(
            k.nomorBaris,
            'username',
            'Akun Asisten atau Instruktur tidak aktif'
          );
        }
      }

      const mk = petaMk.get(k.kodeMk.toLowerCase());
      if (!mk && !barisErrorMkTerlapor.has(k.nomorBaris)) {
        barisErrorMkTerlapor.add(k.nomorBaris);
        catatError(k.nomorBaris, 'kode_mk', 'Mata kuliah tidak ditemukan');
      }

      if (personValid && mk) {
        const kunciDb = `${person.person_id}|${mk.kode_mk.toLowerCase()}|${k.hari}`;
        if (setJadwalDb.has(kunciDb)) {
          catatError(
            k.nomorBaris,
            'hari',
            `Jadwal untuk mata kuliah dan hari ${k.hari} sudah ada pada periode ini`
          );
        } else {
          dataSiap.push({
            nomorBaris: k.nomorBaris,
            personId: person.person_id,
            kodeMk: mk.kode_mk,
            hari: k.hari
          });
        }
      }
    }
  }

  if (totalKesalahan > 0) {
    if (totalKesalahan > MAKS_ERROR_CSV_JADWAL) {
      kesalahan.lainnya = `Dan ${totalKesalahan - MAKS_ERROR_CSV_JADWAL} kesalahan lainnya`;
    }
    throw new AppError(
      400,
      `Impor dibatalkan: ditemukan ${totalKesalahan} kesalahan pada berkas CSV`,
      kesalahan
    );
  }

  try {
    await denganTransaksi(async (koneksi) => {
      const nomorAwal = await jadwalModel.ambilNomorIdBerikutnya(koneksi);
      if (nomorAwal + dataSiap.length - 1 > 999) {
        throw new AppError(
          422,
          'Kapasitas data jadwal tidak mencukupi untuk jumlah impor'
        );
      }

      const createdAt = waktuSekarangWIB();
      for (let i = 0; i < dataSiap.length; i += 1) {
        const row = dataSiap[i];
        await jadwalModel.tambahJadwal(
          {
            penugasanId: `PN-${String(nomorAwal + i).padStart(3, '0')}`,
            personId: row.personId,
            kodeMk: row.kodeMk,
            periodeId: periode.periode_id,
            hari: row.hari,
            createdAt
          },
          koneksi
        );
      }
    });
  } catch (err) {
    const duplikatUnik =
      err.code === 'ER_DUP_ENTRY' &&
      err.message.includes('uq_penugasan_person_mk_hari_periode');
    const duplikatTrigger =
      (err.code === 'ER_SIGNAL_EXCEPTION' || err.errno === 1644) &&
      err.message.includes('Duplikasi hari mengajar');

    if (duplikatUnik || duplikatTrigger) {
      throw new AppError(
        409,
        'Impor dibatalkan: terdapat jadwal yang sudah ada pada periode tersebut'
      );
    }
    throw err;
  }

  return {
    jumlah_berhasil: dataSiap.length,
    jumlah_baris: new Set(dataSiap.map((item) => item.nomorBaris)).size,
    jumlah_pengguna: new Set(dataSiap.map((item) => item.personId)).size,
    periode_id: periode.periode_id,
    semester: periode.semester,
    tahun_ajaran: periode.tahun_ajaran
  };
};

module.exports = {
  daftarMatakuliah,
  daftarJadwal,
  detailJadwalPengguna,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal,
  hapusBanyakJadwal,
  ambilTemplateCsv,
  imporJadwalCsv,
  ringkasanHariIni
};
