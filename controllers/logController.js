const pool = require('../config/db');
const { sukses, gagal } = require('../utils/respons');
const {
  waktuSekarangWIB,
  namaHariWIB,
  parseWaktuWIB,
  batasTigaBulanLaluWIB,
  sudahBerusiaTigaBulan
} = require('../utils/waktu');
const {
  bersihkanTeks,
  wajibIsi,
  panjangMaksimal,
  validasiUname,
  kumpulkanKesalahan
} = require('../utils/validasi');

const ambilTeks = (nilai) => {
  return typeof nilai === 'string' ? bersihkanTeks(nilai) : '';
};

const parseIdPositif = (nilai) => {
  const teks = ambilTeks(nilai);
  if (!/^\d+$/.test(teks)) {
    return null;
  }

  const angka = Number(teks);
  return angka > 0 ? angka : null;
};

const cariAnggota = async (uname) => {
  const [baris] = await pool.query(
    `SELECT uname, nama FROM asisten WHERE uname = ?
     UNION ALL
     SELECT uname, nama FROM instruktur WHERE uname = ?
     LIMIT 1`,
    [uname, uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const validasiWaktuKirim = (nilai) => {
  const pesanWajib = wajibIsi(nilai, 'Waktu kirim');
  if (pesanWajib) {
    return pesanWajib;
  }

  if (
    !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(nilai) ||
    parseWaktuWIB(nilai) === null
  ) {
    return 'Waktu kirim harus berformat YYYY-MM-DD HH:mm:ss dengan tanggal valid';
  }

  return null;
};

const validasiKeterangan = (nilai) => {
  if (nilai === undefined || nilai === null) {
    return { nilai: null, pesan: null };
  }

  if (typeof nilai !== 'string') {
    return { nilai: null, pesan: 'Keterangan harus berupa teks' };
  }

  const bersih = bersihkanTeks(nilai);
  const pesan = panjangMaksimal(bersih, 255, 'Keterangan');
  return {
    nilai: bersih === '' ? null : bersih,
    pesan
  };
};

const hitungBatasBulanLaluWIB = (jumlahBulan) => {
  if (jumlahBulan === 3) {
    return batasTigaBulanLaluWIB();
  }

  const sekarang = waktuSekarangWIB();
  const tahunSekarang = Number(sekarang.slice(0, 4));
  const bulanSekarang = Number(sekarang.slice(5, 7)) - 1;
  const tanggalSekarang = Number(sekarang.slice(8, 10));
  const waktuTeks = sekarang.slice(11);

  const totalBulan = tahunSekarang * 12 + bulanSekarang - jumlahBulan;
  const tahun = Math.floor(totalBulan / 12);
  const bulanIndex = ((totalBulan % 12) + 12) % 12;

  const hariTerakhir = new Date(Date.UTC(tahun, bulanIndex + 1, 0)).getUTCDate();
  const tanggal = Math.min(tanggalSekarang, hariTerakhir);

  const bulanTeks = String(bulanIndex + 1).padStart(2, '0');
  const tanggalTeks = String(tanggal).padStart(2, '0');
  return `${tahun}-${bulanTeks}-${tanggalTeks} ${waktuTeks}`;
};

const daftarLog = async (req, res) => {
  const { bulan } = req.query;
  let batasWaktu = null;

  if (bulan !== undefined && bulan !== '') {
    const teksBulan = typeof bulan === 'string' ? bulan.trim() : '';
    if (!['1', '2', '3'].includes(teksBulan)) {
      return gagal(res, 400, 'Data tidak valid', {
        bulan: 'Parameter bulan harus bernilai 1, 2, atau 3'
      });
    }

    batasWaktu = hitungBatasBulanLaluWIB(Number(teksBulan));
  }

  let sql = `SELECT
      l.id_log,
      l.uname,
      COALESCE(a.nama, i.nama) AS nama,
      l.waktu_kirim,
      l.keterangan
    FROM log_broadcast l
    LEFT JOIN asisten a ON a.uname = l.uname
    LEFT JOIN instruktur i ON i.uname = l.uname`;

  const parameter = [];
  if (batasWaktu) {
    sql += ' WHERE l.waktu_kirim >= ?';
    parameter.push(batasWaktu);
  }

  sql += ' ORDER BY l.waktu_kirim DESC, l.id_log DESC';

  const [baris] = await pool.query(sql, parameter);
  const q = ambilTeks(req.query.q).toLowerCase();

  let hasil = baris;
  if (q) {
    hasil = baris.filter((item) => {
      const cocokUname = item.uname.toLowerCase().includes(q);
      const cocokNama = item.nama ? item.nama.toLowerCase().includes(q) : false;
      const tanggal = parseWaktuWIB(item.waktu_kirim);
      const namaHari = tanggal ? namaHariWIB(tanggal).toLowerCase() : '';
      const cocokHari = namaHari.includes(q);

      return cocokUname || cocokNama || cocokHari;
    });
  }

  return sukses(res, 200, 'Daftar log broadcast berhasil diambil', hasil);
};

const tambahLog = async (req, res) => {
  const tubuh = req.body || {};
  const uname = ambilTeks(tubuh.uname);
  const waktuKirim = ambilTeks(tubuh.waktu_kirim);
  const hasilKet = validasiKeterangan(tubuh.keterangan);

  const hasilValidasi = kumpulkanKesalahan({
    uname: validasiUname(uname),
    waktu_kirim: validasiWaktuKirim(waktuKirim),
    keterangan: hasilKet.pesan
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

  const [hasil] = await pool.query(
    'INSERT INTO log_broadcast (uname, waktu_kirim, keterangan) VALUES (?, ?, ?)',
    [anggota.uname, waktuKirim, hasilKet.nilai]
  );

  return sukses(res, 201, 'Log broadcast berhasil ditambahkan', {
    id_log: hasil.insertId,
    uname: anggota.uname,
    nama: anggota.nama,
    waktu_kirim: waktuKirim,
    keterangan: hasilKet.nilai
  });
};

const ubahLog = async (req, res) => {
  const idLog = parseIdPositif(req.params.id);
  if (!idLog) {
    return gagal(res, 404, 'Log broadcast tidak ditemukan');
  }

  const [baris] = await pool.query(
    `SELECT
      l.id_log,
      l.uname,
      COALESCE(a.nama, i.nama) AS nama,
      l.waktu_kirim
    FROM log_broadcast l
    LEFT JOIN asisten a ON a.uname = l.uname
    LEFT JOIN instruktur i ON i.uname = l.uname
    WHERE l.id_log = ?
    LIMIT 1`,
    [idLog]
  );

  if (baris.length === 0) {
    return gagal(res, 404, 'Log broadcast tidak ditemukan');
  }

  const logAda = baris[0];
  const hasilKet = validasiKeterangan((req.body || {}).keterangan);
  if (hasilKet.pesan) {
    return gagal(res, 400, 'Data tidak valid', {
      keterangan: hasilKet.pesan
    });
  }

  await pool.query(
    'UPDATE log_broadcast SET keterangan = ? WHERE id_log = ?',
    [hasilKet.nilai, idLog]
  );

  return sukses(res, 200, 'Log broadcast berhasil diperbarui', {
    id_log: logAda.id_log,
    uname: logAda.uname,
    nama: logAda.nama,
    waktu_kirim: logAda.waktu_kirim,
    keterangan: hasilKet.nilai
  });
};

const hapusLog = async (req, res) => {
  const idLog = parseIdPositif(req.params.id);
  if (!idLog) {
    return gagal(res, 404, 'Log broadcast tidak ditemukan');
  }

  const [baris] = await pool.query(
    'SELECT id_log, waktu_kirim FROM log_broadcast WHERE id_log = ? LIMIT 1',
    [idLog]
  );

  if (baris.length === 0) {
    return gagal(res, 404, 'Log broadcast tidak ditemukan');
  }

  if (sudahBerusiaTigaBulan(baris[0].waktu_kirim)) {
    return gagal(res, 422, 'Log berusia 3 bulan atau lebih tidak dapat dihapus');
  }

  await pool.query('DELETE FROM log_broadcast WHERE id_log = ?', [idLog]);

  return sukses(res, 200, 'Log broadcast berhasil dihapus');
};

module.exports = {
  daftarLog,
  tambahLog,
  ubahLog,
  hapusLog
};
