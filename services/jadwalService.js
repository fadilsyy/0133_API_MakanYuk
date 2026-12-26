const { denganTransaksi } = require('../config/db');
const asistenModel = require('../models/asistenModel');
const periodeModel = require('../models/periodeModel');
const matakuliahModel = require('../models/matakuliahModel');
const jadwalModel = require('../models/jadwalModel');
const AppError = require('../utils/appError');
const { petakanPeranPublik } = require('../utils/peran');
const {
  namaHariWIB,
  waktuSekarangWIB,
  sudahBerusiaDuaBelasBulan
} = require('../utils/waktu');
const {
  DAFTAR_HARI,
  ambilTeks,
  validasiUname,
  validasiHari,
  validasiMatakuliahId,
  validasiPeriodeId,
  validasiSemester,
  validasiTahunAjaran,
  validasiAtauLempar
} = require('../utils/validasi');

const tanganiErrorDuplikatJadwal = (err, pesanHari) => {
  const duplikatUnik =
    err.code === 'ER_DUP_ENTRY' &&
    err.message.includes('uq_penugasan_uname_mk_hari_periode');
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

  return jadwalModel.daftarJadwal({
    periodeId: periodeIdTarget,
    uname: unameParam,
    q
  });
};

const tambahJadwal = async (tubuh = {}) => {
  const uname = ambilTeks(tubuh.uname);
  const hari = ambilTeks(tubuh.hari);
  const matakuliahId = ambilTeks(tubuh.matakuliah_id);
  const periodeIdInput = ambilTeks(tubuh.periode_id);
  const semesterInput = ambilTeks(tubuh.semester);
  const tahunAjaranInput = ambilTeks(tubuh.tahun_ajaran);

  const petaKesalahan = {
    uname: validasiUname(uname),
    hari: validasiHari(hari),
    matakuliah_id: validasiMatakuliahId(matakuliahId),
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
    asistenModel.cariAnggotaByUname(uname),
    matakuliahModel.cariById(matakuliahId)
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
      matakuliah_id: 'Mata kuliah tidak ditemukan'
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
          uname: anggota.uname,
          matakuliahId: matakuliah.matakuliah_id,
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

      penugasanId = `PH-${String(nomorBaru).padStart(3, '0')}`;

      await jadwalModel.tambahJadwal(
        {
          penugasanId,
          uname: anggota.uname,
          matakuliahId: matakuliah.matakuliah_id,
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
    uname: anggota.uname,
    nama: anggota.nama,
    jenis: petakanPeranPublik(anggota.peran),
    matakuliah_id: matakuliah.matakuliah_id,
    kode_mk: matakuliah.kode_mk,
    nama_matakuliah: matakuliah.nama_matakuliah,
    hari,
    periode_id: periode.periode_id,
    tahun_ajaran: periode.tahun_ajaran,
    semester: periode.semester,
    created_at: createdAt
  };
};

const ubahJadwal = async (unameInput, hariLamaInput, tubuh = {}, query = {}) => {
  const unameParam = ambilTeks(unameInput);
  const hariLamaParam = ambilTeks(hariLamaInput);
  const hariBaru = ambilTeks(tubuh.hari);
  const matakuliahIdFilter = ambilTeks(tubuh.matakuliah_id || query.matakuliah_id);
  const matakuliahIdBaru = ambilTeks(tubuh.matakuliah_id_baru);
  const periodeIdFilter = ambilTeks(tubuh.periode_id || query.periode_id);

  if (!DAFTAR_HARI.includes(hariLamaParam)) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  validasiAtauLempar({
    hari: validasiHari(hariBaru),
    matakuliah_id: matakuliahIdFilter ? validasiMatakuliahId(matakuliahIdFilter) : null,
    matakuliah_id_baru: matakuliahIdBaru ? validasiMatakuliahId(matakuliahIdBaru) : null,
    periode_id: validasiPeriodeId(periodeIdFilter)
  });

  const jadwalLama = await jadwalModel.cariJadwalSpesifik({
    uname: unameParam,
    hari: hariLamaParam,
    matakuliahId: matakuliahIdFilter,
    periodeId: periodeIdFilter
  });

  if (!jadwalLama) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  let targetMk = {
    matakuliah_id: jadwalLama.matakuliah_id,
    kode_mk: jadwalLama.kode_mk,
    nama_matakuliah: jadwalLama.nama_matakuliah
  };

  if (matakuliahIdBaru && matakuliahIdBaru !== jadwalLama.matakuliah_id) {
    const mkBaru = await matakuliahModel.cariById(matakuliahIdBaru);
    if (!mkBaru) {
      throw new AppError(400, 'Data tidak valid', {
        matakuliah_id_baru: 'Mata kuliah baru tidak ditemukan'
      });
    }

    targetMk = mkBaru;
  }

  if (hariBaru !== jadwalLama.hari || targetMk.matakuliah_id !== jadwalLama.matakuliah_id) {
    const duplikat = await jadwalModel.cekDuplikat({
      uname: jadwalLama.uname,
      matakuliahId: targetMk.matakuliah_id,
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
        matakuliahId: targetMk.matakuliah_id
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
    uname: jadwalLama.uname,
    nama: jadwalLama.nama,
    jenis: jadwalLama.jenis,
    matakuliah_id: targetMk.matakuliah_id,
    kode_mk: targetMk.kode_mk,
    nama_matakuliah: targetMk.nama_matakuliah,
    hari: hariBaru,
    periode_id: jadwalLama.periode_id,
    tahun_ajaran: jadwalLama.tahun_ajaran,
    semester: jadwalLama.semester
  };
};

const hapusJadwal = async (unameInput, hariInput, tubuh = {}, query = {}) => {
  const unameParam = ambilTeks(unameInput);
  const hariParam = ambilTeks(hariInput);
  const matakuliahId = ambilTeks(query.matakuliah_id || tubuh.matakuliah_id);
  const periodeIdParam = ambilTeks(query.periode_id || tubuh.periode_id);

  if (!DAFTAR_HARI.includes(hariParam)) {
    throw new AppError(404, 'Jadwal tidak ditemukan');
  }

  validasiAtauLempar({
    matakuliah_id: matakuliahId ? validasiMatakuliahId(matakuliahId) : null,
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
    matakuliahId,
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

const ringkasanHariIni = async () => {
  const hari = namaHariWIB();

  if (hari === 'Minggu') {
    return {
      hari: 'Minggu',
      jumlah_makan_siang: 0
    };
  }

  const periodeAktif = await periodeModel.ambilPeriodeAktif();
  if (!periodeAktif) {
    return {
      hari,
      jumlah_makan_siang: 0
    };
  }

  const jumlahMakanSiang = await jadwalModel.hitungRingkasanHariIni({
    hari,
    periodeId: periodeAktif.periode_id
  });

  return {
    hari,
    jumlah_makan_siang: jumlahMakanSiang
  };
};

module.exports = {
  daftarJadwal,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal,
  ringkasanHariIni
};
