const { denganTransaksi } = require('../config/db');
const matakuliahModel = require('../models/matakuliahModel');
const periodeModel = require('../models/periodeModel');
const AppError = require('../utils/appError');
const {
  ambilTeks,
  wajibIsi,
  validasiKodeMk,
  validasiNamaMatakuliah,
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
    nama_matakuliah: namaMatakuliah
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

const daftarPeriode = async (qInput) => {
  const [daftar, aktif] = await Promise.all([
    periodeModel.daftarPeriode(ambilTeks(qInput)),
    periodeModel.ambilPeriodeAktif()
  ]);
  const idAktif = aktif ? aktif.periode_id : null;

  return daftar.map((item) => ({
    ...item,
    aktif: item.periode_id === idAktif
  }));
};

const tambahPeriode = async (tubuh = {}) => {
  const tahunAjaran = ambilTeks(tubuh.tahun_ajaran);
  const semester = ambilTeks(tubuh.semester);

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

  let periodeId;
  try {
    await denganTransaksi(async (koneksi) => {
      const nomorBaru = await periodeModel.ambilNomorIdBerikutnya(koneksi);
      if (nomorBaru > 999) {
        throw new AppError(422, 'Kapasitas periode_id sudah penuh');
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

  const aktif = await periodeModel.ambilPeriodeAktif();
  return {
    periode_id: periodeId,
    tahun_ajaran: tahunAjaran,
    semester,
    aktif: aktif ? aktif.periode_id === periodeId : false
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

  const aktif = await periodeModel.ambilPeriodeAktif();
  return {
    periode_id: ada.periode_id,
    tahun_ajaran: tahunAjaran,
    semester,
    aktif: aktif ? aktif.periode_id === ada.periode_id : false
  };
};

const hapusPeriode = async (periodeIdInput) => {
  const periodeId = ambilTeks(periodeIdInput);
  const ada = await periodeModel.cariById(periodeId);
  if (!ada) {
    throw new AppError(404, 'Periode akademik tidak ditemukan');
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

module.exports = {
  daftarMatakuliah,
  tambahMatakuliah,
  ubahMatakuliah,
  hapusMatakuliah,
  daftarPeriode,
  tambahPeriode,
  ubahPeriode,
  hapusPeriode
};
