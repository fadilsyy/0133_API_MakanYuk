const bcrypt = require('bcryptjs');

const pool = require('../config/db');
const { sukses, gagal } = require('../utils/respons');
const { namaHariWIB, tanggalHariIniWIB } = require('../utils/waktu');
const {
  bersihkanTeks,
  wajibIsi,
  validasiUname,
  validasiPassword,
  validasiNama,
  validasiNoTlpn,
  validasiAlamat,
  validasiIdTele,
  kumpulkanKesalahan
} = require('../utils/validasi');

const ambilTeks = (nilai) => {
  return typeof nilai === 'string' ? bersihkanTeks(nilai) : '';
};

const ambilPassword = (nilai) => {
  return typeof nilai === 'string' ? nilai : '';
};

const KONFIGURASI_PERAN = {
  asisten: {
    peranDb: 'Asisten Dosen',
    label: 'Asisten'
  },
  instruktur: {
    peranDb: 'Instruktur',
    label: 'Instruktur'
  }
};

const daftarAdmin = async (req, res) => {
  const q = ambilTeks(req.query.q);

  let baris;
  if (q) {
    const pola = `%${q}%`;
    [baris] = await pool.query(
      `SELECT uname, nama_admin, no_tlpn, alamat, peran
       FROM admin
       WHERE peran = ?
         AND (uname LIKE ? OR nama_admin LIKE ? OR no_tlpn LIKE ?)
       ORDER BY nama_admin ASC`,
      ['Admin', pola, pola, pola]
    );
  } else {
    [baris] = await pool.query(
      `SELECT uname, nama_admin, no_tlpn, alamat, peran
       FROM admin
       WHERE peran = ?
       ORDER BY nama_admin ASC`,
      ['Admin']
    );
  }

  return sukses(res, 200, 'Daftar admin berhasil diambil', baris);
};

const tambahAdmin = async (req, res) => {
  const tubuh = req.body || {};
  const uname = ambilTeks(tubuh.uname);
  const password = ambilPassword(tubuh.password);
  const namaAdmin = ambilTeks(tubuh.nama_admin);
  const noTlpn = ambilTeks(tubuh.no_tlpn);
  const alamat = ambilTeks(tubuh.alamat);

  const hasilValidasi = kumpulkanKesalahan({
    uname: validasiUname(uname),
    password: validasiPassword(password),
    nama_admin: validasiNama(namaAdmin, 'Nama admin'),
    no_tlpn: validasiNoTlpn(noTlpn),
    alamat: validasiAlamat(alamat)
  });

  if (!hasilValidasi.valid) {
    return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const [akunAda] = await pool.query(
    'SELECT uname FROM akun WHERE uname = ? LIMIT 1',
    [uname]
  );
  const [teleponAda] = await pool.query(
    'SELECT uname FROM admin WHERE no_tlpn = ? LIMIT 1',
    [noTlpn]
  );

  const kesalahanDuplikat = {};
  if (akunAda.length > 0) {
    kesalahanDuplikat.uname = 'Uname sudah digunakan';
  }
  if (teleponAda.length > 0) {
    kesalahanDuplikat.no_tlpn = 'Nomor telepon sudah digunakan';
  }

  if (Object.keys(kesalahanDuplikat).length > 0) {
    return gagal(res, 409, 'Data sudah digunakan', kesalahanDuplikat);
  }

  const hashPassword = await bcrypt.hash(password, 10);
  const koneksi = await pool.getConnection();

  try {
    await koneksi.beginTransaction();

    await koneksi.query('INSERT INTO akun (uname, pass) VALUES (?, ?)', [
      uname,
      hashPassword
    ]);

    await koneksi.query(
      'INSERT INTO admin (uname, nama_admin, no_tlpn, alamat, peran) VALUES (?, ?, ?, ?, ?)',
      [uname, namaAdmin, noTlpn, alamat, 'Admin']
    );

    await koneksi.commit();
  } catch (err) {
    await koneksi.rollback();

    if (err.code === 'ER_DUP_ENTRY') {
      const konflik = err.message.includes('uq_admin_no_tlpn')
        ? { no_tlpn: 'Nomor telepon sudah digunakan' }
        : { uname: 'Uname sudah digunakan' };
      return gagal(res, 409, 'Data sudah digunakan', konflik);
    }

    throw err;
  } finally {
    koneksi.release();
  }

  return sukses(res, 201, 'Admin berhasil ditambahkan', {
    uname,
    nama_admin: namaAdmin,
    no_tlpn: noTlpn,
    alamat,
    peran: 'Admin'
  });
};

const ubahAdmin = async (req, res) => {
  const unameParam = ambilTeks(req.params.uname);

  const [barisAdmin] = await pool.query(
    'SELECT uname FROM admin WHERE uname = ? AND peran = ? LIMIT 1',
    [unameParam, 'Admin']
  );

  if (barisAdmin.length === 0) {
    return gagal(res, 404, 'Admin tidak ditemukan');
  }

  const unameAsli = barisAdmin[0].uname;
  const tubuh = req.body || {};
  const namaAdmin = ambilTeks(tubuh.nama_admin);
  const noTlpn = ambilTeks(tubuh.no_tlpn);
  const alamat = ambilTeks(tubuh.alamat);

  const hasilValidasi = kumpulkanKesalahan({
    nama_admin: validasiNama(namaAdmin, 'Nama admin'),
    no_tlpn: validasiNoTlpn(noTlpn),
    alamat: validasiAlamat(alamat)
  });

  if (!hasilValidasi.valid) {
    return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const [teleponBentrok] = await pool.query(
    'SELECT uname FROM admin WHERE no_tlpn = ? AND uname <> ? LIMIT 1',
    [noTlpn, unameAsli]
  );

  if (teleponBentrok.length > 0) {
    return gagal(res, 409, 'Data sudah digunakan', {
      no_tlpn: 'Nomor telepon sudah digunakan'
    });
  }

  try {
    await pool.query(
      'UPDATE admin SET nama_admin = ?, no_tlpn = ?, alamat = ? WHERE uname = ? AND peran = ?',
      [namaAdmin, noTlpn, alamat, unameAsli, 'Admin']
    );
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return gagal(res, 409, 'Data sudah digunakan', {
        no_tlpn: 'Nomor telepon sudah digunakan'
      });
    }

    throw err;
  }

  return sukses(res, 200, 'Admin berhasil diperbarui', {
    uname: unameAsli,
    nama_admin: namaAdmin,
    no_tlpn: noTlpn,
    alamat,
    peran: 'Admin'
  });
};

const hapusAdmin = async (req, res) => {
  const unameParam = ambilTeks(req.params.uname);
  const koneksi = await pool.getConnection();

  try {
    await koneksi.beginTransaction();

    const [barisAdmin] = await koneksi.query(
      'SELECT uname FROM admin WHERE uname = ? AND peran = ? LIMIT 1',
      [unameParam, 'Admin']
    );

    if (barisAdmin.length === 0) {
      await koneksi.rollback();
      return gagal(res, 404, 'Admin tidak ditemukan');
    }

    const unameAsli = barisAdmin[0].uname;

    await koneksi.query('DELETE FROM perangkat WHERE uname = ?', [unameAsli]);
    await koneksi.query('DELETE FROM log_broadcast WHERE uname = ?', [unameAsli]);
    await koneksi.query('DELETE FROM admin WHERE uname = ? AND peran = ?', [
      unameAsli,
      'Admin'
    ]);
    await koneksi.query('DELETE FROM akun WHERE uname = ?', [unameAsli]);

    await koneksi.commit();
  } catch (err) {
    await koneksi.rollback();
    throw err;
  } finally {
    koneksi.release();
  }

  return sukses(res, 200, 'Admin berhasil dihapus');
};

const buatHandlerAnggota = (jenis) => {
  const { peranDb, label } = KONFIGURASI_PERAN[jenis];
  const labelKecil = label.toLowerCase();

  const daftar = async (req, res) => {
    const q = ambilTeks(req.query.q);

    let baris;
    if (q) {
      const pola = `%${q}%`;
      [baris] = await pool.query(
        `SELECT uname, nama, id_tele
         FROM asisten
         WHERE peran = ?
           AND (uname LIKE ? OR nama LIKE ? OR id_tele LIKE ?)
         ORDER BY nama ASC`,
        [peranDb, pola, pola, pola]
      );
    } else {
      [baris] = await pool.query(
        `SELECT uname, nama, id_tele
         FROM asisten
         WHERE peran = ?
         ORDER BY nama ASC`,
        [peranDb]
      );
    }

    return sukses(res, 200, `Daftar ${labelKecil} berhasil diambil`, baris);
  };

  const tambah = async (req, res) => {
    const tubuh = req.body || {};
    const uname = ambilTeks(tubuh.uname);
    const password = ambilPassword(tubuh.password);
    const nama = ambilTeks(tubuh.nama);
    const idTele = ambilTeks(tubuh.id_tele);

    const hasilValidasi = kumpulkanKesalahan({
      uname: validasiUname(uname),
      password: validasiPassword(password),
      nama: validasiNama(nama),
      id_tele: validasiIdTele(idTele)
    });

    if (!hasilValidasi.valid) {
      return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
    }

    const [akunAda] = await pool.query(
      'SELECT uname FROM akun WHERE uname = ? LIMIT 1',
      [uname]
    );
    const [teleAda] = await pool.query(
      'SELECT uname FROM asisten WHERE id_tele = ? LIMIT 1',
      [idTele]
    );

    const kesalahanDuplikat = {};
    if (akunAda.length > 0) {
      kesalahanDuplikat.uname = 'Uname sudah digunakan';
    }
    if (teleAda.length > 0) {
      kesalahanDuplikat.id_tele = 'ID Telegram sudah digunakan';
    }

    if (Object.keys(kesalahanDuplikat).length > 0) {
      return gagal(res, 409, 'Data sudah digunakan', kesalahanDuplikat);
    }

    const hashPassword = await bcrypt.hash(password, 10);
    const koneksi = await pool.getConnection();

    try {
      await koneksi.beginTransaction();

      await koneksi.query('INSERT INTO akun (uname, pass) VALUES (?, ?)', [
        uname,
        hashPassword
      ]);

      await koneksi.query(
        'INSERT INTO asisten (uname, nama, id_tele, peran, status) VALUES (?, ?, ?, ?, ?)',
        [uname, nama, idTele, peranDb, 'Aktif']
      );

      await koneksi.commit();
    } catch (err) {
      await koneksi.rollback();

      if (err.code === 'ER_DUP_ENTRY') {
        const konflik = err.message.includes('id_tele')
          ? { id_tele: 'ID Telegram sudah digunakan' }
          : { uname: 'Uname sudah digunakan' };
        return gagal(res, 409, 'Data sudah digunakan', konflik);
      }

      throw err;
    } finally {
      koneksi.release();
    }

    return sukses(res, 201, `${label} berhasil ditambahkan`, {
      uname,
      nama,
      id_tele: idTele
    });
  };

  const ubah = async (req, res) => {
    const unameParam = ambilTeks(req.params.uname);

    const [barisAda] = await pool.query(
      'SELECT uname FROM asisten WHERE uname = ? AND peran = ? LIMIT 1',
      [unameParam, peranDb]
    );

    if (barisAda.length === 0) {
      return gagal(res, 404, `${label} tidak ditemukan`);
    }

    const unameAsli = barisAda[0].uname;
    const tubuh = req.body || {};
    const nama = ambilTeks(tubuh.nama);
    const idTele = ambilTeks(tubuh.id_tele);

    const hasilValidasi = kumpulkanKesalahan({
      nama: validasiNama(nama),
      id_tele: validasiIdTele(idTele)
    });

    if (!hasilValidasi.valid) {
      return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
    }

    const [teleBentrok] = await pool.query(
      'SELECT uname FROM asisten WHERE id_tele = ? AND uname <> ? LIMIT 1',
      [idTele, unameAsli]
    );

    if (teleBentrok.length > 0) {
      return gagal(res, 409, 'Data sudah digunakan', {
        id_tele: 'ID Telegram sudah digunakan'
      });
    }

    try {
      await pool.query(
        'UPDATE asisten SET nama = ?, id_tele = ? WHERE uname = ? AND peran = ?',
        [nama, idTele, unameAsli, peranDb]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return gagal(res, 409, 'Data sudah digunakan', {
          id_tele: 'ID Telegram sudah digunakan'
        });
      }

      throw err;
    }

    return sukses(res, 200, `${label} berhasil diperbarui`, {
      uname: unameAsli,
      nama,
      id_tele: idTele
    });
  };

  const hapus = async (req, res) => {
    const unameParam = ambilTeks(req.params.uname);
    const koneksi = await pool.getConnection();

    try {
      await koneksi.beginTransaction();

      const [barisAda] = await koneksi.query(
        'SELECT uname FROM asisten WHERE uname = ? AND peran = ? LIMIT 1',
        [unameParam, peranDb]
      );

      if (barisAda.length === 0) {
        await koneksi.rollback();
        return gagal(res, 404, `${label} tidak ditemukan`);
      }

      const unameAsli = barisAda[0].uname;

      await koneksi.query('DELETE FROM pengambilan_harian WHERE uname = ?', [unameAsli]);
      await koneksi.query('DELETE FROM penugasan_hari WHERE uname = ?', [unameAsli]);
      await koneksi.query('DELETE FROM perangkat WHERE uname = ?', [unameAsli]);
      await koneksi.query('DELETE FROM log_broadcast WHERE uname = ?', [unameAsli]);
      await koneksi.query('DELETE FROM asisten WHERE uname = ? AND peran = ?', [
        unameAsli,
        peranDb
      ]);
      await koneksi.query('DELETE FROM akun WHERE uname = ?', [unameAsli]);

      await koneksi.commit();
    } catch (err) {
      await koneksi.rollback();
      throw err;
    } finally {
      koneksi.release();
    }

    return sukses(res, 200, `${label} berhasil dihapus`);
  };

  const resetPassword = async (req, res) => {
    const unameParam = ambilTeks(req.params.uname);

    const [barisAda] = await pool.query(
      'SELECT uname FROM asisten WHERE uname = ? AND peran = ? LIMIT 1',
      [unameParam, peranDb]
    );

    if (barisAda.length === 0) {
      return gagal(res, 404, `${label} tidak ditemukan`);
    }

    const unameAsli = barisAda[0].uname;
    const tubuh = req.body || {};
    const passwordBaru = ambilPassword(tubuh.password_baru);

    const hasilValidasi = kumpulkanKesalahan({
      password_baru: validasiPassword(passwordBaru, 'Password baru')
    });

    if (!hasilValidasi.valid) {
      return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
    }

    const hashPassword = await bcrypt.hash(passwordBaru, 10);
    await pool.query('UPDATE akun SET pass = ? WHERE uname = ?', [
      hashPassword,
      unameAsli
    ]);

    return sukses(res, 200, `Password ${labelKecil} berhasil direset`);
  };

  return {
    daftar,
    tambah,
    ubah,
    hapus,
    resetPassword
  };
};

const asisten = buatHandlerAnggota('asisten');
const instruktur = buatHandlerAnggota('instruktur');

const informasiSaya = async (req, res) => {
  const uname = req.pengguna.uname;

  const [barisProfil] = await pool.query(
    `SELECT
      uname,
      nama,
      id_tele,
      CASE WHEN peran = 'Asisten Dosen' THEN 'Asisten' ELSE peran END AS jenis
     FROM asisten
     WHERE uname = ?
     LIMIT 1`,
    [uname]
  );

  if (barisProfil.length === 0) {
    return gagal(res, 404, 'Akun tidak ditemukan');
  }

  const profil = barisProfil[0];

  const [barisPeriode] = await pool.query(
    `SELECT periode_id
     FROM periode_akademik
     ORDER BY tahun_ajaran DESC, FIELD(semester, 'Genap', 'Ganjil') ASC
     LIMIT 1`
  );

  let daftarHari = [];
  if (barisPeriode.length > 0) {
    const [barisHari] = await pool.query(
      `SELECT DISTINCT hari
       FROM penugasan_hari
       WHERE uname = ? AND periode_id = ?
       ORDER BY FIELD(hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC`,
      [profil.uname, barisPeriode[0].periode_id]
    );

    daftarHari = barisHari.map((item) => item.hari);
  }

  const hariIni = namaHariWIB();
  const tanggalHariIni = tanggalHariIniWIB();
  const berjadwalHariIni = daftarHari.includes(hariIni);

  const [barisAmbil] = await pool.query(
    `SELECT pengambilan_id
     FROM pengambilan_harian
     WHERE uname = ? AND tanggal = ?
     LIMIT 1`,
    [profil.uname, tanggalHariIni]
  );

  return sukses(res, 200, 'Informasi pribadi berhasil diambil', {
    uname: profil.uname,
    nama: profil.nama,
    jenis: profil.jenis,
    id_tele: profil.id_tele,
    hari: daftarHari,
    hari_ini: hariIni,
    berjadwal_hari_ini: berjadwalHariIni,
    sudah_mengambil: barisAmbil.length > 0
  });
};

const gantiPasswordSaya = async (req, res) => {
  const uname = req.pengguna.uname;
  const tubuh = req.body || {};
  const passwordLama = ambilPassword(tubuh.password_lama);
  const passwordBaru = ambilPassword(tubuh.password_baru);

  const hasilValidasi = kumpulkanKesalahan({
    password_lama: wajibIsi(passwordLama, 'Password lama'),
    password_baru: validasiPassword(passwordBaru, 'Password baru')
  });

  if (!hasilValidasi.valid) {
    return gagal(res, 400, 'Data tidak valid', hasilValidasi.kesalahan);
  }

  const [barisAkun] = await pool.query(
    'SELECT uname, pass FROM akun WHERE uname = ? LIMIT 1',
    [uname]
  );

  if (barisAkun.length === 0) {
    return gagal(res, 404, 'Akun tidak ditemukan');
  }

  const cocok = await bcrypt.compare(passwordLama, barisAkun[0].pass);
  if (!cocok) {
    return gagal(res, 400, 'Data tidak valid', {
      password_lama: 'Password lama salah'
    });
  }

  const hashBaru = await bcrypt.hash(passwordBaru, 10);
  await pool.query('UPDATE akun SET pass = ? WHERE uname = ?', [
    hashBaru,
    barisAkun[0].uname
  ]);

  return sukses(res, 200, 'Password berhasil diubah');
};

module.exports = {
  daftarAdmin,
  tambahAdmin,
  ubahAdmin,
  hapusAdmin,
  asisten,
  instruktur,
  informasiSaya,
  gantiPasswordSaya
};
