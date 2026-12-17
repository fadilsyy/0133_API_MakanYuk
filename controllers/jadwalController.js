const pool = require('../config/db');
const { sukses, gagal } = require('../utils/respons');
const { namaHariWIB, tanggalHariIniWIB } = require('../utils/waktu');
const {
  DAFTAR_HARI,
  bersihkanTeks,
  validasiUname,
  validasiHari,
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
    `SELECT semester, tahun_ajaran
     FROM penugasan_hari
     ORDER BY tahun_ajaran DESC, FIELD(semester, 'Genap', 'Ganjil') ASC
     LIMIT 1`
  );

  if (baris.length > 0) {
    return {
      semester: baris[0].semester,
      tahun_ajaran: baris[0].tahun_ajaran
    };
  }

  const tanggalWib = tanggalHariIniWIB();
  const tahun = Number(tanggalWib.slice(0, 4));
  const bulan = Number(tanggalWib.slice(5, 7));

  if (bulan >= 8) {
    return { semester: 'Ganjil', tahun_ajaran: `${tahun}/${tahun + 1}` };
  }

  if (bulan === 1) {
    return { semester: 'Ganjil', tahun_ajaran: `${tahun - 1}/${tahun}` };
  }

  return { semester: 'Genap', tahun_ajaran: `${tahun - 1}/${tahun}` };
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

  let sql = `SELECT
      p.uname,
      a.nama,
      CASE WHEN a.peran = 'Asisten Dosen' THEN 'Asisten' ELSE a.peran END AS jenis,
      p.hari
    FROM penugasan_hari p
    INNER JOIN asisten a ON a.uname = p.uname`;

  const parameter = [];
  if (q) {
    const pola = `%${q}%`;
    sql += ' WHERE (a.nama LIKE ? OR p.hari LIKE ?)';
    parameter.push(pola, pola);
  }

  sql +=
    " ORDER BY FIELD(p.hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC, a.nama ASC";

  const [baris] = await pool.query(sql, parameter);
  return sukses(res, 200, 'Daftar jadwal berhasil diambil', baris);
};

const tambahJadwal = async (req, res) => {
  const tubuh = req.body || {};
  const uname = ambilTeks(tubuh.uname);
  const hari = ambilTeks(tubuh.hari);
  const semesterInput = ambilTeks(tubuh.semester);
  const tahunAjaranInput = ambilTeks(tubuh.tahun_ajaran);

  const hasilValidasi = kumpulkanKesalahan({
    uname: validasiUname(uname),
    hari: validasiHari(hari),
    semester: validasiSemester(semesterInput),
    tahun_ajaran: validasiTahunAjaran(tahunAjaranInput)
  });

  if (!hasilValidasi.valid) {
    return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const anggota = await cariAnggota(uname);
  if (!anggota) {
    return gagal(res, 400, 'Data tidak valid', {
      uname: 'Uname bukan Asisten atau Instruktur yang terdaftar'
    });
  }

  const koneksi = await pool.getConnection();

  try {
    await koneksi.beginTransaction();

    let semester = semesterInput;
    let tahunAjaran = tahunAjaranInput;
    if (!semester || !tahunAjaran) {
      const periodeAktif = await tentukanPeriodeAktif(koneksi);
      semester = semester || periodeAktif.semester;
      tahunAjaran = tahunAjaran || periodeAktif.tahun_ajaran;
    }

    const [sudahAda] = await koneksi.query(
      `SELECT penugasan_id
       FROM penugasan_hari
       WHERE uname = ? AND hari = ? AND semester = ? AND tahun_ajaran = ?
       LIMIT 1`,
      [anggota.uname, hari, semester, tahunAjaran]
    );

    if (sudahAda.length > 0) {
      await koneksi.rollback();
      return gagal(res, 409, 'Jadwal sudah ada', {
        hari: 'Jadwal untuk hari tersebut sudah ada'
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

    const penugasanId = `PH-${String(nomorBaru).padStart(3, '0')}`;

    await koneksi.query(
      'INSERT INTO penugasan_hari (penugasan_id, uname, hari, semester, tahun_ajaran) VALUES (?, ?, ?, ?, ?)',
      [penugasanId, anggota.uname, hari, semester, tahunAjaran]
    );

    await koneksi.commit();
  } catch (err) {
    await koneksi.rollback();

    if (err.code === 'ER_DUP_ENTRY') {
      return gagal(res, 409, 'Jadwal sudah ada', {
        hari: 'Jadwal untuk hari tersebut sudah ada'
      });
    }

    throw err;
  } finally {
    koneksi.release();
  }

  return sukses(res, 201, 'Jadwal berhasil ditambahkan', {
    uname: anggota.uname,
    nama: anggota.nama,
    jenis: anggota.jenis,
    hari
  });
};

const ubahJadwal = async (req, res) => {
  const unameParam = ambilTeks(req.params.uname);
  const hariLamaParam = ambilTeks(req.params.hari);
  const hariBaru = ambilTeks((req.body || {}).hari);

  if (!DAFTAR_HARI.includes(hariLamaParam)) {
    return gagal(res, 404, 'Jadwal tidak ditemukan');
  }

  const [barisLama] = await pool.query(
    `SELECT
      p.penugasan_id,
      p.uname,
      p.hari,
      p.semester,
      p.tahun_ajaran,
      a.nama,
      CASE WHEN a.peran = 'Asisten Dosen' THEN 'Asisten' ELSE a.peran END AS jenis
    FROM penugasan_hari p
    INNER JOIN asisten a ON a.uname = p.uname
    WHERE p.uname = ? AND p.hari = ?
    ORDER BY p.tahun_ajaran DESC, FIELD(p.semester, 'Genap', 'Ganjil') ASC
    LIMIT 1`,
    [unameParam, hariLamaParam]
  );

  if (barisLama.length === 0) {
    return gagal(res, 404, 'Jadwal tidak ditemukan');
  }

  const jadwalLama = barisLama[0];
  const pesanHari = validasiHari(hariBaru);
  if (pesanHari) {
    return gagal(res, 400, 'Data tidak valid', { hari: pesanHari });
  }

  if (hariBaru !== jadwalLama.hari) {
    const [sudahAda] = await pool.query(
      `SELECT penugasan_id
       FROM penugasan_hari
       WHERE uname = ? AND hari = ? AND semester = ? AND tahun_ajaran = ?
       LIMIT 1`,
      [jadwalLama.uname, hariBaru, jadwalLama.semester, jadwalLama.tahun_ajaran]
    );

    if (sudahAda.length > 0) {
      return gagal(res, 409, 'Jadwal sudah ada', {
        hari: 'Pengguna sudah memiliki jadwal pada hari tersebut'
      });
    }

    try {
      await pool.query(
        'UPDATE penugasan_hari SET hari = ? WHERE penugasan_id = ?',
        [hariBaru, jadwalLama.penugasan_id]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return gagal(res, 409, 'Jadwal sudah ada', {
          hari: 'Pengguna sudah memiliki jadwal pada hari tersebut'
        });
      }

      throw err;
    }
  }

  return sukses(res, 200, 'Jadwal berhasil diperbarui', {
    uname: jadwalLama.uname,
    nama: jadwalLama.nama,
    jenis: jadwalLama.jenis,
    hari: hariBaru
  });
};

const hapusJadwal = async (req, res) => {
  const unameParam = ambilTeks(req.params.uname);
  const hariParam = ambilTeks(req.params.hari);

  if (!DAFTAR_HARI.includes(hariParam)) {
    return gagal(res, 404, 'Jadwal tidak ditemukan');
  }

  const koneksi = await pool.getConnection();

  try {
    await koneksi.beginTransaction();

    const [barisId] = await koneksi.query(
      'SELECT penugasan_id FROM penugasan_hari WHERE uname = ? AND hari = ?',
      [unameParam, hariParam]
    );

    if (barisId.length === 0) {
      await koneksi.rollback();
      return gagal(res, 404, 'Jadwal tidak ditemukan');
    }

    const daftarId = barisId.map((item) => item.penugasan_id);
    const placeholders = daftarId.map(() => '?').join(', ');

    await koneksi.query(
      `DELETE FROM pengambilan_harian WHERE penugasan_id IN (${placeholders})`,
      daftarId
    );
    await koneksi.query(
      `DELETE FROM penugasan_hari WHERE penugasan_id IN (${placeholders})`,
      daftarId
    );

    await koneksi.commit();
  } catch (err) {
    await koneksi.rollback();
    throw err;
  } finally {
    koneksi.release();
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

  const [baris] = await pool.query(
    'SELECT COUNT(DISTINCT uname) AS jumlah FROM penugasan_hari WHERE hari = ?',
    [hari]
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
