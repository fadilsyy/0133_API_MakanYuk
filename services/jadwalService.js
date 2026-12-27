const { denganTransaksi } = require('../config/db');
const personModel = require('../models/personModel');
const periodeModel = require('../models/periodeModel');
const matakuliahModel = require('../models/matakuliahModel');
const jadwalModel = require('../models/jadwalModel');
const pengambilanModel = require('../models/pengambilanModel');
const AppError = require('../utils/appError');
const { petakanPeranPublik } = require('../utils/peran');
const {
  namaHariWIB,
  tanggalHariIniWIB,
  waktuSekarangWIB,
  sudahBerusiaDuaBelasBulan
} = require('../utils/waktu');
const {
  DAFTAR_HARI,
  ambilTeks,
  validasiUname,
  validasiHari,
  validasiKodeMk,
  validasiPeriodeId,
  validasiSemester,
  validasiTahunAjaran,
  validasiAtauLempar
} = require('../utils/validasi');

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

  return daftar.map((item) => ({
    ...item,
    boleh_hapus: sudahBerusiaDuaBelasBulan(item.created_at)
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
    boleh_hapus: sudahBerusiaDuaBelasBulan(item.created_at)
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
      uname: 'Uname bukan Asisten atau Instruktur yang terdaftar'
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
        throw new AppError(422, 'Kapasitas penugasan_id sudah penuh');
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
    boleh_hapus: false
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
    boleh_hapus: sudahBerusiaDuaBelasBulan(jadwalLama.created_at)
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

  const adaYangBelumSetahun = daftarTarget.some(
    (item) => !sudahBerusiaDuaBelasBulan(item.created_at)
  );
  if (adaYangBelumSetahun) {
    throw new AppError(
      422,
      'Data penugasan berusia kurang dari 12 bulan tidak dapat dihapus'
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

    const adaBelumSetahun = daftarAda.some(
      (item) => !sudahBerusiaDuaBelasBulan(item.created_at)
    );
    if (adaBelumSetahun) {
      throw new AppError(
        422,
        'Terdapat data penugasan berusia kurang dari 12 bulan yang tidak dapat dihapus'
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
      semester: periodeAktif ? periodeAktif.semester : null
    };
  }

  const [jumlahMakanSiang, sudahMengambil] = await Promise.all([
    jadwalModel.hitungRingkasanHariIni({
      hari,
      periodeId: periodeAktif.periode_id
    }),
    pengambilanModel.hitungSudahMengambilPadaTanggal({
      hari,
      tanggal,
      periodeId: periodeAktif.periode_id
    })
  ]);

  return {
    hari,
    tanggal,
    jumlah_makan_siang: jumlahMakanSiang,
    sudah_mengambil: sudahMengambil,
    belum_mengambil: Math.max(jumlahMakanSiang - sudahMengambil, 0),
    periode_id: periodeAktif.periode_id,
    tahun_ajaran: periodeAktif.tahun_ajaran,
    semester: periodeAktif.semester
  };
};

const monitoringPengambilanHariIni = async () => {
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
      daftar: []
    };
  }

  const daftar = await pengambilanModel.daftarMonitoringHarian({
    hari,
    tanggal,
    periodeId: periodeAktif.periode_id
  });
  const jumlahMakanSiang = daftar.length;
  const sudahMengambil = daftar.filter((item) => item.sudah_mengambil).length;

  return {
    hari,
    tanggal,
    jumlah_makan_siang: jumlahMakanSiang,
    sudah_mengambil: sudahMengambil,
    belum_mengambil: Math.max(jumlahMakanSiang - sudahMengambil, 0),
    daftar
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
  ringkasanHariIni,
  monitoringPengambilanHariIni
};
