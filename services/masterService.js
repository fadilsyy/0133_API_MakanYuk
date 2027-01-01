const { denganTransaksi } = require('../config/db');
const matakuliahModel = require('../models/matakuliahModel');
const periodeModel = require('../models/periodeModel');
const AppError = require('../utils/appError');
const { simpanPeriodeAktifId } = require('../utils/periodeAktifStore');
const {
  ambilTeks,
  wajibIsi,
  validasiKodeMk,
  validasiNamaMatakuliah,
  validasiPeriodeId,
  validasiSemester,
  validasiTahunAjaran,
  validasiAtauLempar
} = require('../utils/validasi');

const daftarMatakuliah = async (qInput) => {
  return matakuliahModel.daftarMatakuliah(ambilTeks(qInput));
};

const tambahMatakuliah = async (tubuh = {}) => {
  const kodeMk = ambilTeks(tubuh.kode_mk);
  const namaMatakuliah = ambilTeks(tubuh.nama_matakuliah);

  validasiAtauLempar({
    kode_mk: validasiKodeMk(kodeMk),
    nama_matakuliah: validasiNamaMatakuliah(namaMatakuliah)
  });

  const sudahAda = await matakuliahModel.cariByKode(kodeMk);
  if (sudahAda) {
    throw new AppError(409, 'Data sudah digunakan', {
      kode_mk: 'Kode mata kuliah sudah digunakan'
    });
  }

  try {
    await matakuliahModel.tambahMatakuliah({ kodeMk, namaMatakuliah });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
      throw new AppError(409, 'Data sudah digunakan', {
        kode_mk: 'Kode mata kuliah sudah digunakan'
      });
    }
    throw err;
  }

  return {
    kode_mk: kodeMk,
    nama_matakuliah: namaMatakuliah,
    boleh_hapus: true
  };
};

const ubahMatakuliah = async (kodeMkInput, tubuh = {}) => {
  const kodeMk = ambilTeks(kodeMkInput);
  const ada = await matakuliahModel.cariByKode(kodeMk);
  if (!ada) {
    throw new AppError(404, 'Mata kuliah tidak ditemukan');
  }

  const namaMatakuliah = ambilTeks(tubuh.nama_matakuliah);
  validasiAtauLempar({
    nama_matakuliah: validasiNamaMatakuliah(namaMatakuliah)
  });

  await matakuliahModel.ubahMatakuliah(ada.kode_mk, { namaMatakuliah });

  return {
    kode_mk: ada.kode_mk,
    nama_matakuliah: namaMatakuliah
  };
};

const hapusMatakuliah = async (kodeMkInput) => {
  const kodeMk = ambilTeks(kodeMkInput);
  const ada = await matakuliahModel.cariByKode(kodeMk);
  if (!ada) {
    throw new AppError(404, 'Mata kuliah tidak ditemukan');
  }

  const dipakai = await matakuliahModel.dipakaiDiPenugasan(ada.kode_mk);
  if (dipakai) {
    throw new AppError(
      422,
      'Mata kuliah masih digunakan pada jadwal mengajar dan tidak dapat dihapus'
    );
  }

  await matakuliahModel.hapusMatakuliah(ada.kode_mk);
};

const MAKS_HAPUS_BANYAK = 500;

const hapusBanyakMatakuliah = async (tubuh = {}) => {
  const mentah = tubuh.kode_mk;
  if (!Array.isArray(mentah) || mentah.length === 0) {
    throw new AppError(400, 'Data tidak valid', {
      kode_mk: 'Pilih minimal satu mata kuliah yang valid untuk dihapus'
    });
  }

  const daftarKode = [];
  for (const item of mentah) {
    const kode = ambilTeks(item);
    if (!kode || validasiKodeMk(kode)) {
      throw new AppError(400, 'Data tidak valid', {
        kode_mk: 'Pilih minimal satu mata kuliah yang valid untuk dihapus'
      });
    }
    daftarKode.push(kode);
  }

  const daftarUnik = [...new Set(daftarKode)];
  if (daftarUnik.length > MAKS_HAPUS_BANYAK) {
    throw new AppError(400, 'Data tidak valid', {
      kode_mk: `Maksimal ${MAKS_HAPUS_BANYAK} mata kuliah dapat dihapus dalam satu permintaan`
    });
  }

  return denganTransaksi(async (koneksi) => {
    const daftarAda = await matakuliahModel.daftarByKodes(daftarUnik, koneksi);
    if (daftarAda.length === 0) {
      throw new AppError(404, 'Mata kuliah tidak ditemukan');
    }

    const kodeAda = daftarAda.map((item) => item.kode_mk);
    const kodeDipakai = await matakuliahModel.daftarKodeDipakai(kodeAda, koneksi);
    if (kodeDipakai.length > 0) {
      throw new AppError(
        422,
        'Terdapat mata kuliah yang masih digunakan pada jadwal mengajar dan tidak dapat dihapus'
      );
    }

    const jumlahTerhapus = await matakuliahModel.hapusByKodes(kodeAda, koneksi);
    return { jumlah_terhapus: jumlahTerhapus };
  });
};

const ambilBooleanOpsional = (nilai, namaField) => {
  if (nilai === undefined || nilai === null) {
    return false;
  }
  if (typeof nilai === 'boolean') {
    return nilai;
  }
  throw new AppError(400, 'Data tidak valid', {
    [namaField]: 'Nilai tidak valid'
  });
};

const daftarPeriode = async (qInput) => {
  const [daftar, aktif] = await Promise.all([
    periodeModel.daftarPeriode(ambilTeks(qInput)),
    periodeModel.ambilPeriodeAktif()
  ]);
  const idAktif = aktif ? aktif.periode_id : null;

  return daftar
    .map((item) => ({
      ...item,
      aktif: item.periode_id === idAktif,
      boleh_hapus: Boolean(item.boleh_hapus) && item.periode_id !== idAktif
    }))
    .sort((a, b) => Number(b.aktif) - Number(a.aktif));
};

const tambahPeriode = async (tubuh = {}) => {
  const tahunAjaran = ambilTeks(tubuh.tahun_ajaran);
  const semester = ambilTeks(tubuh.semester);
  const jadikanAktif = ambilBooleanOpsional(tubuh.jadikan_aktif, 'jadikan_aktif');

  validasiAtauLempar({
    tahun_ajaran: wajibIsi(tahunAjaran, 'Tahun ajaran') || validasiTahunAjaran(tahunAjaran),
    semester: wajibIsi(semester, 'Semester') || validasiSemester(semester)
  });

  const sudahAda = await periodeModel.cariBySemesterTahun(semester, tahunAjaran);
  if (sudahAda) {
    throw new AppError(409, 'Data sudah digunakan', {
      semester: 'Periode akademik untuk tahun ajaran dan semester tersebut sudah ada'
    });
  }

  // Kunci periode aktif sebelumnya ke JSON sebelum periode baru ditambahkan
  const aktifSebelum = await periodeModel.ambilPeriodeAktif();

  let periodeId;
  try {
    await denganTransaksi(async (koneksi) => {
      const nomorBaru = await periodeModel.ambilNomorIdBerikutnya(koneksi);
      if (nomorBaru > 999) {
        throw new AppError(422, 'Kapasitas data periode sudah penuh');
      }
      periodeId = `PR-${String(nomorBaru).padStart(3, '0')}`;
      await periodeModel.tambahPeriode(
        { periodeId, tahunAjaran, semester },
        koneksi
      );
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
      throw new AppError(409, 'Data sudah digunakan', {
        semester: 'Periode akademik untuk tahun ajaran dan semester tersebut sudah ada'
      });
    }
    throw err;
  }

  if (jadikanAktif || !aktifSebelum) {
    simpanPeriodeAktifId(periodeId);
  }

  const aktif = await periodeModel.ambilPeriodeAktif();
  const sedangAktif = aktif ? aktif.periode_id === periodeId : false;
  return {
    periode_id: periodeId,
    tahun_ajaran: tahunAjaran,
    semester,
    aktif: sedangAktif,
    boleh_hapus: !sedangAktif
  };
};

const ubahPeriode = async (periodeIdInput, tubuh = {}) => {
  const periodeId = ambilTeks(periodeIdInput);
  const ada = await periodeModel.cariById(periodeId);
  if (!ada) {
    throw new AppError(404, 'Periode akademik tidak ditemukan');
  }

  const tahunAjaran = ambilTeks(tubuh.tahun_ajaran);
  const semester = ambilTeks(tubuh.semester);
  const jadikanAktif = ambilBooleanOpsional(tubuh.jadikan_aktif, 'jadikan_aktif');

  validasiAtauLempar({
    tahun_ajaran: wajibIsi(tahunAjaran, 'Tahun ajaran') || validasiTahunAjaran(tahunAjaran),
    semester: wajibIsi(semester, 'Semester') || validasiSemester(semester)
  });

  if (tahunAjaran !== ada.tahun_ajaran || semester !== ada.semester) {
    const bentrok = await periodeModel.cariBySemesterTahun(semester, tahunAjaran);
    if (bentrok && bentrok.periode_id !== ada.periode_id) {
      throw new AppError(409, 'Data sudah digunakan', {
        semester: 'Periode akademik untuk tahun ajaran dan semester tersebut sudah ada'
      });
    }
  }

  try {
    await periodeModel.ubahPeriode(ada.periode_id, { tahunAjaran, semester });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || err.errno === 1062) {
      throw new AppError(409, 'Data sudah digunakan', {
        semester: 'Periode akademik untuk tahun ajaran dan semester tersebut sudah ada'
      });
    }
    throw err;
  }

  if (jadikanAktif === true) {
    simpanPeriodeAktifId(ada.periode_id);
  }

  const [aktif, dipakai] = await Promise.all([
    periodeModel.ambilPeriodeAktif(),
    periodeModel.dipakaiDiTransaksi(ada.periode_id)
  ]);
  const sedangAktif = aktif ? aktif.periode_id === ada.periode_id : false;
  return {
    periode_id: ada.periode_id,
    tahun_ajaran: tahunAjaran,
    semester,
    aktif: sedangAktif,
    boleh_hapus: !dipakai && !sedangAktif
  };
};

const aktifkanPeriode = async (periodeIdInput) => {
  const periodeId = ambilTeks(periodeIdInput);
  const ada = await periodeModel.cariById(periodeId);
  if (!ada) {
    throw new AppError(404, 'Periode akademik tidak ditemukan');
  }

  simpanPeriodeAktifId(ada.periode_id);

  return {
    periode_id: ada.periode_id,
    tahun_ajaran: ada.tahun_ajaran,
    semester: ada.semester,
    aktif: true,
    boleh_hapus: false
  };
};

const hapusPeriode = async (periodeIdInput) => {
  const periodeId = ambilTeks(periodeIdInput);
  const ada = await periodeModel.cariById(periodeId);
  if (!ada) {
    throw new AppError(404, 'Periode akademik tidak ditemukan');
  }

  const aktif = await periodeModel.ambilPeriodeAktif();
  if (aktif && aktif.periode_id === ada.periode_id) {
    throw new AppError(
      422,
      'Periode akademik yang sedang aktif tidak dapat dihapus. Aktifkan periode lain terlebih dahulu.'
    );
  }

  const dipakai = await periodeModel.dipakaiDiTransaksi(ada.periode_id);
  if (dipakai) {
    throw new AppError(
      422,
      'Periode akademik masih digunakan pada data jadwal atau pengambilan dan tidak dapat dihapus'
    );
  }

  await periodeModel.hapusPeriode(ada.periode_id);
};

const hapusBanyakPeriode = async (tubuh = {}) => {
  const mentah = tubuh.periode_id;
  if (!Array.isArray(mentah) || mentah.length === 0) {
    throw new AppError(400, 'Data tidak valid', {
      periode_id: 'Pilih minimal satu periode yang valid untuk dihapus'
    });
  }

  const daftarId = [];
  for (const item of mentah) {
    const id = ambilTeks(item);
    if (!id || validasiPeriodeId(id)) {
      throw new AppError(400, 'Data tidak valid', {
        periode_id: 'Pilih minimal satu periode yang valid untuk dihapus'
      });
    }
    daftarId.push(id);
  }

  const daftarUnik = [...new Set(daftarId)];
  if (daftarUnik.length > MAKS_HAPUS_BANYAK) {
    throw new AppError(400, 'Data tidak valid', {
      periode_id: `Maksimal ${MAKS_HAPUS_BANYAK} periode dapat dihapus dalam satu permintaan`
    });
  }

  return denganTransaksi(async (koneksi) => {
    const daftarAda = await periodeModel.daftarByIds(daftarUnik, koneksi);
    if (daftarAda.length === 0) {
      throw new AppError(404, 'Periode akademik tidak ditemukan');
    }

    const idAda = daftarAda.map((item) => item.periode_id);
    const aktif = await periodeModel.ambilPeriodeAktif(koneksi);
    if (aktif && idAda.includes(aktif.periode_id)) {
      throw new AppError(
        422,
        'Periode akademik yang sedang aktif tidak dapat dihapus. Aktifkan periode lain terlebih dahulu.'
      );
    }

    const idDipakai = await periodeModel.daftarIdDipakai(idAda, koneksi);
    if (idDipakai.length > 0) {
      throw new AppError(
        422,
        'Terdapat periode akademik yang masih digunakan pada jadwal atau pengambilan dan tidak dapat dihapus'
      );
    }

    const jumlahTerhapus = await periodeModel.hapusByIds(idAda, koneksi);
    return { jumlah_terhapus: jumlahTerhapus };
  });
};

module.exports = {
  daftarMatakuliah,
  tambahMatakuliah,
  ubahMatakuliah,
  hapusMatakuliah,
  hapusBanyakMatakuliah,
  daftarPeriode,
  tambahPeriode,
  ubahPeriode,
  aktifkanPeriode,
  hapusPeriode,
  hapusBanyakPeriode
};
