const pool = require('../config/db');
const { sukses, gagal } = require('../utils/respons');
const { namaHariWIB } = require('../utils/waktu');
const {
  bersihkanTeks,
  validasiUname,
  validasiHari,
  kumpulkanKesalahan
} = require('../utils/validasi');

const ambilTeks = (nilai) => {
  return typeof nilai === 'string' ? bersihkanTeks(nilai) : '';
};

const cariAnggota = async (uname) => {
  const [baris] = await pool.query(
    `SELECT uname, nama, 'Asisten' AS jenis FROM asisten WHERE uname = ?
     UNION ALL
     SELECT uname, nama, 'Instruktur' AS jenis FROM instruktur WHERE uname = ?
     LIMIT 1`,
    [uname, uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariJadwalHari = async (hari) => {
  const [baris] = await pool.query(
    'SELECT id_jadwal, hari FROM jadwal WHERE hari = ? LIMIT 1',
    [hari]
  );

  return baris.length > 0 ? baris[0] : null;
};

const daftarJadwal = async (req, res) => {
  const q = ambilTeks(req.query.q);

  let sql = `SELECT
      p.uname,
      COALESCE(a.nama, i.nama) AS nama,
      CASE WHEN a.uname IS NOT NULL THEN 'Asisten' ELSE 'Instruktur' END AS jenis,
      j.hari
    FROM penugasan_hari p
    INNER JOIN jadwal j ON j.id_jadwal = p.id_jadwal
    LEFT JOIN asisten a ON a.uname = p.uname
    LEFT JOIN instruktur i ON i.uname = p.uname
    WHERE (a.uname IS NOT NULL OR i.uname IS NOT NULL)`;

  const parameter = [];
  if (q) {
    const pola = `%${q}%`;
    sql += ' AND (COALESCE(a.nama, i.nama) LIKE ? OR j.hari LIKE ?)';
    parameter.push(pola, pola);
  }

  sql += ' ORDER BY j.id_jadwal ASC, nama ASC';

  const [baris] = await pool.query(sql, parameter);
  return sukses(res, 200, 'Daftar jadwal berhasil diambil', baris);
};

const tambahJadwal = async (req, res) => {
  const tubuh = req.body || {};
  const uname = ambilTeks(tubuh.uname);
  const hari = ambilTeks(tubuh.hari);

  const hasilValidasi = kumpulkanKesalahan({
    uname: validasiUname(uname),
    hari: validasiHari(hari)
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

  const dataJadwal = await cariJadwalHari(hari);
  if (!dataJadwal) {
    return gagal(res, 400, 'Data tidak valid', {
      hari: 'Hari jadwal tidak ditemukan'
    });
  }

  const [sudahAda] = await pool.query(
    'SELECT uname FROM penugasan_hari WHERE uname = ? AND id_jadwal = ? LIMIT 1',
    [anggota.uname, dataJadwal.id_jadwal]
  );

  if (sudahAda.length > 0) {
    return gagal(res, 409, 'Jadwal sudah ada', {
      hari: 'Jadwal untuk hari tersebut sudah ada'
    });
  }

  try {
    await pool.query(
      'INSERT INTO penugasan_hari (uname, id_jadwal) VALUES (?, ?)',
      [anggota.uname, dataJadwal.id_jadwal]
    );
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return gagal(res, 409, 'Jadwal sudah ada', {
        hari: 'Jadwal untuk hari tersebut sudah ada'
      });
    }

    throw err;
  }

  return sukses(res, 201, 'Jadwal berhasil ditambahkan', {
    uname: anggota.uname,
    nama: anggota.nama,
    jenis: anggota.jenis,
    hari: dataJadwal.hari
  });
};

const ubahJadwal = async (req, res) => {
  const unameParam = ambilTeks(req.params.uname);
  const hariLamaParam = ambilTeks(req.params.hari);
  const hariBaru = ambilTeks((req.body || {}).hari);

  const [barisLama] = await pool.query(
    `SELECT
      p.uname,
      p.id_jadwal,
      COALESCE(a.nama, i.nama) AS nama,
      CASE WHEN a.uname IS NOT NULL THEN 'Asisten' ELSE 'Instruktur' END AS jenis
    FROM penugasan_hari p
    INNER JOIN jadwal j ON j.id_jadwal = p.id_jadwal
    LEFT JOIN asisten a ON a.uname = p.uname
    LEFT JOIN instruktur i ON i.uname = p.uname
    WHERE p.uname = ? AND j.hari = ? AND (a.uname IS NOT NULL OR i.uname IS NOT NULL)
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

  const jadwalBaru = await cariJadwalHari(hariBaru);
  if (!jadwalBaru) {
    return gagal(res, 400, 'Data tidak valid', {
      hari: 'Hari jadwal tidak ditemukan'
    });
  }

  if (jadwalBaru.id_jadwal !== jadwalLama.id_jadwal) {
    const [sudahAda] = await pool.query(
      'SELECT uname FROM penugasan_hari WHERE uname = ? AND id_jadwal = ? LIMIT 1',
      [jadwalLama.uname, jadwalBaru.id_jadwal]
    );

    if (sudahAda.length > 0) {
      return gagal(res, 409, 'Jadwal sudah ada', {
        hari: 'Pengguna sudah memiliki jadwal pada hari tersebut'
      });
    }

    try {
      await pool.query(
        'UPDATE penugasan_hari SET id_jadwal = ? WHERE uname = ? AND id_jadwal = ?',
        [jadwalBaru.id_jadwal, jadwalLama.uname, jadwalLama.id_jadwal]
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
    hari: jadwalBaru.hari
  });
};

const hapusJadwal = async (req, res) => {
  const unameParam = ambilTeks(req.params.uname);
  const hariParam = ambilTeks(req.params.hari);

  const dataJadwal = await cariJadwalHari(hariParam);
  if (!dataJadwal) {
    return gagal(res, 404, 'Jadwal tidak ditemukan');
  }

  const [hasil] = await pool.query(
    'DELETE FROM penugasan_hari WHERE uname = ? AND id_jadwal = ?',
    [unameParam, dataJadwal.id_jadwal]
  );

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

  const [baris] = await pool.query(
    `SELECT COUNT(DISTINCT p.uname) AS jumlah
     FROM penugasan_hari p
     INNER JOIN jadwal j ON j.id_jadwal = p.id_jadwal
     WHERE j.hari = ?`,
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
