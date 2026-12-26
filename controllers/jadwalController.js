const pool = require('../config/db');
const { sukses, gagal } = require('../utils/respons');
const { namaHariWIB } = require('../utils/waktu');
const {
  DAFTAR_HARI,
  bersihkanTeks,
  validasiUname,
  validasiHari,
  validasiMatakuliahId,
  validasiPeriodeId,
  kumpulkanKesalahan
} = require('../utils/validasi');

const ambilTeks = (nilai) => {
  return typeof nilai === 'string' ? bersihkanTeks(nilai) : '';
};

const validasiSemester = (nilai) => {
  if (!nilai) {
    return null;
  }

  if (!['Ganjil', 'Genap'].includes(nilai)) {
    return 'Semester harus bernilai Ganjil atau Genap';
  }

  return null;
};

const validasiTahunAjaran = (nilai) => {
  if (!nilai) {
    return null;
  }

  const cocok = /^(\d{4})\/(\d{4})$/.exec(nilai);
  if (!cocok || Number(cocok[1]) + 1 !== Number(cocok[2])) {
    return 'Tahun ajaran harus berformat YYYY/YYYY dengan tahun kedua berurutan';
  }

  return null;
};

const tentukanPeriodeAktif = async (koneksi) => {
  const [baris] = await koneksi.query(
    `SELECT periode_id, tahun_ajaran, semester
     FROM periode_akademik
     ORDER BY tahun_ajaran DESC, FIELD(semester, 'Genap', 'Ganjil') ASC
     LIMIT 1`
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariPeriode = async (koneksi, { periodeId, semester, tahunAjaran }) => {
  if (periodeId) {
    const [baris] = await koneksi.query(
      `SELECT periode_id, tahun_ajaran, semester
       FROM periode_akademik
       WHERE periode_id = ?
       LIMIT 1`,
      [periodeId]
    );

    return baris.length > 0 ? baris[0] : null;
  }

  if (semester && tahunAjaran) {
    const [baris] = await koneksi.query(
      `SELECT periode_id, tahun_ajaran, semester
       FROM periode_akademik
       WHERE semester = ? AND tahun_ajaran = ?
       LIMIT 1`,
      [semester, tahunAjaran]
    );

    return baris.length > 0 ? baris[0] : null;
  }

  return tentukanPeriodeAktif(koneksi);
};

const cariMatakuliah = async (koneksi, matakuliahId) => {
  const [baris] = await koneksi.query(
    `SELECT matakuliah_id, kode_mk, nama_matakuliah
     FROM matakuliah
     WHERE matakuliah_id = ?
     LIMIT 1`,
    [matakuliahId]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariAnggota = async (uname) => {
  const [baris] = await pool.query(
    `SELECT
      uname,
      nama,
      CASE WHEN peran = 'Asisten Dosen' THEN 'Asisten' ELSE peran END AS jenis
     FROM asisten
     WHERE uname = ?
     LIMIT 1`,
    [uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const daftarJadwal = async (req, res) => {
  const q = ambilTeks(req.query.q);
  const periodeIdParam = ambilTeks(req.query.periode_id);

  if (periodeIdParam) {
    const pesanPeriode = validasiPeriodeId(periodeIdParam);
    if (pesanPeriode) {
      return gagal(res, 400, 'Data tidak valid', { periode_id: pesanPeriode });
    }
  }

  let periodeIdTarget = periodeIdParam;
  if (!periodeIdTarget) {
    const periodeAktif = await tentukanPeriodeAktif(pool);
    if (!periodeAktif) {
      return sukses(res, 200, 'Daftar jadwal berhasil diambil', []);
    }

    periodeIdTarget = periodeAktif.periode_id;
  }

  let sql = `SELECT
      p.penugasan_id,
      p.uname,
      a.nama,
      CASE WHEN a.peran = 'Asisten Dosen' THEN 'Asisten' ELSE a.peran END AS jenis,
      p.matakuliah_id,
      mk.kode_mk,
      mk.nama_matakuliah,
      p.hari,
      p.periode_id,
      pa.tahun_ajaran,
      pa.semester
    FROM penugasan_hari p
    INNER JOIN asisten a ON a.uname = p.uname
    INNER JOIN matakuliah mk ON mk.matakuliah_id = p.matakuliah_id
    INNER JOIN periode_akademik pa ON pa.periode_id = p.periode_id
    WHERE p.periode_id = ?`;

  const parameter = [periodeIdTarget];
  if (q) {
    const pola = `%${q}%`;
    sql += ' AND (a.nama LIKE ? OR p.hari LIKE ? OR mk.kode_mk LIKE ? OR mk.nama_matakuliah LIKE ?)';
    parameter.push(pola, pola, pola, pola);
  }

  sql +=
    " ORDER BY FIELD(p.hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC, a.nama ASC, mk.kode_mk ASC";

  const [baris] = await pool.query(sql, parameter);
  return sukses(res, 200, 'Daftar jadwal berhasil diambil', baris);
};

const tambahJadwal = async (req, res) => {
  const tubuh = req.body || {};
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

  const hasilValidasi = kumpulkanKesalahan(petaKesalahan);

  if (!hasilValidasi.valid) {
    return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const anggota = await cariAnggota(uname);
  if (!anggota) {
    return gagal(res, 400, 'Data tidak valid', {
      uname: 'Uname bukan Asisten atau Instruktur yang terdaftar'
    });
  }

  const matakuliah = await cariMatakuliah(pool, matakuliahId);
  if (!matakuliah) {
    return gagal(res, 400, 'Data tidak valid', {
      matakuliah_id: 'Mata kuliah tidak ditemukan'
    });
  }

  const koneksi = await pool.getConnection();
  let penugasanId;
  let periode;

  try {
    await koneksi.beginTransaction();

    periode = await cariPeriode(koneksi, {
      periodeId: periodeIdInput,
      semester: semesterInput,
      tahunAjaran: tahunAjaranInput
    });

    if (!periode) {
      await koneksi.rollback();
      const kesalahanPeriode = periodeIdInput
        ? { periode_id: 'Periode akademik tidak ditemukan' }
        : semesterInput && tahunAjaranInput
          ? {
              semester: 'Periode akademik untuk semester dan tahun ajaran tersebut tidak ditemukan',
              tahun_ajaran: 'Periode akademik untuk semester dan tahun ajaran tersebut tidak ditemukan'
            }
          : { periode_id: 'Periode akademik aktif belum tersedia' };

      return gagal(res, 400, 'Data tidak valid', kesalahanPeriode);
    }

    const [sudahAda] = await koneksi.query(
      `SELECT penugasan_id
       FROM penugasan_hari
       WHERE uname = ? AND matakuliah_id = ? AND hari = ? AND periode_id = ?
       LIMIT 1`,
      [anggota.uname, matakuliah.matakuliah_id, hari, periode.periode_id]
    );

    if (sudahAda.length > 0) {
      await koneksi.rollback();
      return gagal(res, 409, 'Jadwal sudah ada', {
        hari: 'Jadwal untuk mata kuliah dan hari tersebut sudah ada'
      });
    }

    const [barisMaks] = await koneksi.query(
      'SELECT MAX(CAST(SUBSTRING(penugasan_id, 4) AS UNSIGNED)) AS maks_id FROM penugasan_hari FOR UPDATE'
    );
    const nomorBaru = Number(barisMaks[0]?.maks_id || 0) + 1;

    if (nomorBaru > 999) {
      await koneksi.rollback();
      return gagal(res, 422, 'Kapasitas penugasan_id sudah penuh');
    }

    penugasanId = `PH-${String(nomorBaru).padStart(3, '0')}`;

    await koneksi.query(
      'INSERT INTO penugasan_hari (penugasan_id, uname, matakuliah_id, periode_id, hari) VALUES (?, ?, ?, ?, ?)',
      [penugasanId, anggota.uname, matakuliah.matakuliah_id, periode.periode_id, hari]
    );

    await koneksi.commit();
  } catch (err) {
    await koneksi.rollback();

    if (err.code === 'ER_DUP_ENTRY') {
      return gagal(res, 409, 'Jadwal sudah ada', {
        hari: 'Jadwal untuk mata kuliah dan hari tersebut sudah ada'
      });
    }

    throw err;
  } finally {
    koneksi.release();
  }

  return sukses(res, 201, 'Jadwal berhasil ditambahkan', {
    penugasan_id: penugasanId,
    uname: anggota.uname,
    nama: anggota.nama,
    jenis: anggota.jenis,
    matakuliah_id: matakuliah.matakuliah_id,
    kode_mk: matakuliah.kode_mk,
    nama_matakuliah: matakuliah.nama_matakuliah,
    hari,
    periode_id: periode.periode_id,
    tahun_ajaran: periode.tahun_ajaran,
    semester: periode.semester
  });
};

const ubahJadwal = async (req, res) => {
  const unameParam = ambilTeks(req.params.uname);
  const hariLamaParam = ambilTeks(req.params.hari);
  const tubuh = req.body || {};
  const hariBaru = ambilTeks(tubuh.hari);
  const matakuliahIdFilter = ambilTeks(tubuh.matakuliah_id || req.query.matakuliah_id);
  const matakuliahIdBaru = ambilTeks(tubuh.matakuliah_id_baru);
  const periodeIdFilter = ambilTeks(tubuh.periode_id || req.query.periode_id);

  if (!DAFTAR_HARI.includes(hariLamaParam)) {
    return gagal(res, 404, 'Jadwal tidak ditemukan');
  }

  const hasilValidasi = kumpulkanKesalahan({
    hari: validasiHari(hariBaru),
    matakuliah_id: matakuliahIdFilter ? validasiMatakuliahId(matakuliahIdFilter) : null,
    matakuliah_id_baru: matakuliahIdBaru ? validasiMatakuliahId(matakuliahIdBaru) : null,
    periode_id: validasiPeriodeId(periodeIdFilter)
  });

  if (!hasilValidasi.valid) {
    return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  let sqlCari = `SELECT
      p.penugasan_id,
      p.uname,
      p.matakuliah_id,
      mk.kode_mk,
      mk.nama_matakuliah,
      p.hari,
      p.periode_id,
      pa.tahun_ajaran,
      pa.semester,
      a.nama,
      CASE WHEN a.peran = 'Asisten Dosen' THEN 'Asisten' ELSE a.peran END AS jenis
    FROM penugasan_hari p
    INNER JOIN asisten a ON a.uname = p.uname
    INNER JOIN matakuliah mk ON mk.matakuliah_id = p.matakuliah_id
    INNER JOIN periode_akademik pa ON pa.periode_id = p.periode_id
    WHERE p.uname = ? AND p.hari = ?`;
  const parameterCari = [unameParam, hariLamaParam];

  if (matakuliahIdFilter) {
    sqlCari += ' AND p.matakuliah_id = ?';
    parameterCari.push(matakuliahIdFilter);
  }

  if (periodeIdFilter) {
    sqlCari += ' AND p.periode_id = ?';
    parameterCari.push(periodeIdFilter);
  }

  sqlCari +=
    " ORDER BY pa.tahun_ajaran DESC, FIELD(pa.semester, 'Genap', 'Ganjil') ASC, p.penugasan_id DESC LIMIT 1";

  const [barisLama] = await pool.query(sqlCari, parameterCari);

  if (barisLama.length === 0) {
    return gagal(res, 404, 'Jadwal tidak ditemukan');
  }

  const jadwalLama = barisLama[0];
  let targetMk = {
    matakuliah_id: jadwalLama.matakuliah_id,
    kode_mk: jadwalLama.kode_mk,
    nama_matakuliah: jadwalLama.nama_matakuliah
  };

  if (matakuliahIdBaru && matakuliahIdBaru !== jadwalLama.matakuliah_id) {
    const mkBaru = await cariMatakuliah(pool, matakuliahIdBaru);
    if (!mkBaru) {
      return gagal(res, 400, 'Data tidak valid', {
        matakuliah_id_baru: 'Mata kuliah baru tidak ditemukan'
      });
    }

    targetMk = mkBaru;
  }

  if (hariBaru !== jadwalLama.hari || targetMk.matakuliah_id !== jadwalLama.matakuliah_id) {
    const [sudahAda] = await pool.query(
      `SELECT penugasan_id
       FROM penugasan_hari
       WHERE uname = ? AND matakuliah_id = ? AND hari = ? AND periode_id = ? AND penugasan_id <> ?
       LIMIT 1`,
      [
        jadwalLama.uname,
        targetMk.matakuliah_id,
        hariBaru,
        jadwalLama.periode_id,
        jadwalLama.penugasan_id
      ]
    );

    if (sudahAda.length > 0) {
      return gagal(res, 409, 'Jadwal sudah ada', {
        hari: 'Pengguna sudah memiliki jadwal mata kuliah pada hari tersebut'
      });
    }

    try {
      await pool.query(
        'UPDATE penugasan_hari SET hari = ?, matakuliah_id = ? WHERE penugasan_id = ?',
        [hariBaru, targetMk.matakuliah_id, jadwalLama.penugasan_id]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return gagal(res, 409, 'Jadwal sudah ada', {
          hari: 'Pengguna sudah memiliki jadwal mata kuliah pada hari tersebut'
        });
      }

      throw err;
    }
  }

  return sukses(res, 200, 'Jadwal berhasil diperbarui', {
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
  });
};

const hapusJadwal = async (req, res) => {
  const unameParam = ambilTeks(req.params.uname);
  const hariParam = ambilTeks(req.params.hari);
  const tubuh = req.body || {};
  const matakuliahId = ambilTeks(req.query.matakuliah_id || tubuh.matakuliah_id);
  const periodeIdParam = ambilTeks(req.query.periode_id || tubuh.periode_id);

  if (!DAFTAR_HARI.includes(hariParam)) {
    return gagal(res, 404, 'Jadwal tidak ditemukan');
  }

  const hasilValidasi = kumpulkanKesalahan({
    matakuliah_id: matakuliahId ? validasiMatakuliahId(matakuliahId) : null,
    periode_id: validasiPeriodeId(periodeIdParam)
  });

  if (!hasilValidasi.valid) {
    return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  let sqlHapus = 'DELETE FROM penugasan_hari WHERE uname = ? AND hari = ?';
  const parameterHapus = [unameParam, hariParam];

  if (matakuliahId) {
    sqlHapus += ' AND matakuliah_id = ?';
    parameterHapus.push(matakuliahId);
  }

  let periodeIdTarget = periodeIdParam;
  if (!periodeIdTarget) {
    const periodeAktif = await tentukanPeriodeAktif(pool);
    periodeIdTarget = periodeAktif ? periodeAktif.periode_id : '';
  }

  if (periodeIdTarget) {
    sqlHapus += ' AND periode_id = ?';
    parameterHapus.push(periodeIdTarget);
  }

  const [hasil] = await pool.query(sqlHapus, parameterHapus);

  if (hasil.affectedRows === 0) {
    return gagal(res, 404, 'Jadwal tidak ditemukan');
  }

  return sukses(res, 200, 'Jadwal berhasil dihapus');
};

const ringkasanHariIni = async (req, res) => {
  const hari = namaHariWIB();

  if (hari === 'Minggu') {
    return sukses(res, 200, 'Ringkasan hari ini berhasil diambil', {
      hari: 'Minggu',
      jumlah_makan_siang: 0
    });
  }

  const periodeAktif = await tentukanPeriodeAktif(pool);
  if (!periodeAktif) {
    return sukses(res, 200, 'Ringkasan hari ini berhasil diambil', {
      hari,
      jumlah_makan_siang: 0
    });
  }

  const [baris] = await pool.query(
    'SELECT COUNT(DISTINCT uname) AS jumlah FROM penugasan_hari WHERE hari = ? AND periode_id = ?',
    [hari, periodeAktif.periode_id]
  );

  return sukses(res, 200, 'Ringkasan hari ini berhasil diambil', {
    hari,
    jumlah_makan_siang: Number(baris[0]?.jumlah || 0)
  });
};

module.exports = {
  daftarJadwal,
  tambahJadwal,
  ubahJadwal,
  hapusJadwal,
  ringkasanHariIni
};
