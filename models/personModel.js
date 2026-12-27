const pool = require('../config/db');
const { buatPolaLike } = require('../utils/validasi');

const cariLoginByUname = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT person_id, uname, pass, nama, jenis_personel, status
     FROM person
     WHERE uname = ?
     LIMIT 1`,
    [uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariProfilByUname = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT person_id, uname, nama, jenis_personel, status
     FROM person
     WHERE uname = ?
     LIMIT 1`,
    [uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariPassByUname = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT person_id, uname, pass
     FROM person
     WHERE uname = ?
     LIMIT 1`,
    [uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariSuperAdmin = async (koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT person_id, uname
     FROM person
     WHERE jenis_personel = ?
     LIMIT 1`,
    ['Super Admin']
  );

  return baris.length > 0 ? baris[0] : null;
};

const daftarAdmin = async (q, koneksi = pool) => {
  const kondisi = ['jenis_personel = ?'];
  const parameter = ['Admin'];

  if (q) {
    const pola = buatPolaLike(q);
    kondisi.push('(uname LIKE ? OR nama LIKE ? OR no_tlpn LIKE ?)');
    parameter.push(pola, pola, pola);
  }

  const [baris] = await koneksi.query(
    `SELECT
      person_id,
      uname,
      nama AS nama_admin,
      no_tlpn,
      alamat,
      jenis_personel AS peran,
      status
     FROM person
     WHERE ${kondisi.join(' AND ')}
     ORDER BY nama ASC`,
    parameter
  );

  return baris;
};

const cariAdminByUname = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT
      person_id,
      uname,
      nama AS nama_admin,
      no_tlpn,
      alamat,
      jenis_personel AS peran,
      status
     FROM person
     WHERE uname = ? AND jenis_personel = ?
     LIMIT 1`,
    [uname, 'Admin']
  );

  return baris.length > 0 ? baris[0] : null;
};

const daftarByPeran = async (peranDb, q, koneksi = pool) => {
  const kondisi = ['jenis_personel = ?'];
  const parameter = [peranDb];

  if (q) {
    const pola = buatPolaLike(q);
    kondisi.push('(uname LIKE ? OR nama LIKE ? OR id_tele LIKE ?)');
    parameter.push(pola, pola, pola);
  }

  const [baris] = await koneksi.query(
    `SELECT person_id, uname, nama, id_tele, status
     FROM person
     WHERE ${kondisi.join(' AND ')}
     ORDER BY nama ASC`,
    parameter
  );

  return baris;
};

const cariByUnameDanPeran = async (uname, peranDb, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT person_id, uname, nama, id_tele, jenis_personel AS peran, status
     FROM person
     WHERE uname = ? AND jenis_personel = ?
     LIMIT 1`,
    [uname, peranDb]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariPenerimaByUname = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT person_id, uname, nama, id_tele, jenis_personel AS peran, status
     FROM person
     WHERE uname = ? AND jenis_personel IN ('Asisten Dosen', 'Instruktur')
     LIMIT 1`,
    [uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cekKolomUnikAda = async (kolom, nilai, kecualikanPersonId = null, koneksi = pool) => {
  const kondisi = [`${kolom} = ?`];
  const parameter = [nilai];

  if (kecualikanPersonId) {
    kondisi.push('person_id <> ?');
    parameter.push(kecualikanPersonId);
  }

  const [baris] = await koneksi.query(
    `SELECT person_id FROM person WHERE ${kondisi.join(' AND ')} LIMIT 1`,
    parameter
  );

  return baris.length > 0;
};

const cekUnameAda = (uname, koneksi = pool) =>
  cekKolomUnikAda('uname', uname, null, koneksi);

const cekNoTlpnAda = (noTlpn, kecualikanPersonId = null, koneksi = pool) =>
  cekKolomUnikAda('no_tlpn', noTlpn, kecualikanPersonId, koneksi);

const cekIdTeleAda = (idTele, kecualikanPersonId = null, koneksi = pool) =>
  cekKolomUnikAda('id_tele', idTele, kecualikanPersonId, koneksi);

const daftarUnameAda = async (daftarUname, koneksi = pool) => {
  if (daftarUname.length === 0) {
    return [];
  }

  const [baris] = await koneksi.query(
    'SELECT uname FROM person WHERE uname IN (?)',
    [daftarUname]
  );

  return baris.map((item) => item.uname);
};

const ambilNomorIdBerikutnya = async (koneksi) => {
  const [barisMaks] = await koneksi.query(
    'SELECT MAX(CAST(SUBSTRING(person_id, 4) AS UNSIGNED)) AS maks_id FROM person FOR UPDATE'
  );

  return Number(barisMaks[0]?.maks_id || 0) + 1;
};

const tambahPerson = async (
  {
    personId,
    uname,
    hashPassword,
    nama,
    jenisPersonel,
    noTlpn = null,
    alamat = null,
    idTele = null,
    status = 'Aktif'
  },
  koneksi = pool
) => {
  await koneksi.query(
    `INSERT INTO person (
      person_id, uname, pass, nama, jenis_personel, no_tlpn, alamat, id_tele, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [personId, uname, hashPassword, nama, jenisPersonel, noTlpn, alamat, idTele, status]
  );
};

const ubahAdmin = async (personId, { nama, noTlpn, alamat, status }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    `UPDATE person
     SET nama = ?, no_tlpn = ?, alamat = ?, status = ?
     WHERE person_id = ? AND jenis_personel = ?`,
    [nama, noTlpn, alamat, status, personId, 'Admin']
  );

  return hasil.affectedRows;
};

const ubahPenerima = async (personId, { nama, idTele, status }, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    `UPDATE person
     SET nama = ?, id_tele = ?, status = ?
     WHERE person_id = ? AND jenis_personel IN ('Asisten Dosen', 'Instruktur')`,
    [nama, idTele, status, personId]
  );

  return hasil.affectedRows;
};

const ubahPassword = async (personId, hashPassword, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'UPDATE person SET pass = ? WHERE person_id = ?',
    [hashPassword, personId]
  );

  return hasil.affectedRows;
};

const hapusPerson = async (personId, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM person WHERE person_id = ?',
    [personId]
  );

  return hasil.affectedRows;
};

const hapusPerangkatByPersonId = async (personId, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'DELETE FROM perangkat WHERE person_id = ?',
    [personId]
  );

  return hasil.affectedRows;
};

module.exports = {
  cariLoginByUname,
  cariProfilByUname,
  cariPassByUname,
  cariSuperAdmin,
  daftarAdmin,
  cariAdminByUname,
  daftarByPeran,
  cariByUnameDanPeran,
  cariPenerimaByUname,
  cekUnameAda,
  daftarUnameAda,
  cekNoTlpnAda,
  cekIdTeleAda,
  ambilNomorIdBerikutnya,
  tambahPerson,
  ubahAdmin,
  ubahPenerima,
  ubahPassword,
  hapusPerson,
  hapusPerangkatByPersonId
};
