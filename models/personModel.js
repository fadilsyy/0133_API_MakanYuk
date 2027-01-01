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

const daftarAdmin = async (q, batasDuaBelasBulan = null, koneksi = pool) => {
  const kondisi = ['jenis_personel = ?'];
  const parameterSelect = [];
  const parameter = ['Admin'];

  let ekspresiBolehHapus = '1 AS boleh_hapus';
  if (batasDuaBelasBulan) {
    ekspresiBolehHapus = `CASE WHEN EXISTS (
      SELECT 1 FROM log_broadcast lb
      WHERE lb.person_id = person.person_id AND lb.waktu_kirim > ?
    ) THEN 0 ELSE 1 END AS boleh_hapus`;
    parameterSelect.push(batasDuaBelasBulan);
  }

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
      status,
      ${ekspresiBolehHapus}
     FROM person
     WHERE ${kondisi.join(' AND ')}
     ORDER BY FIELD(status, 'Aktif', 'Nonaktif') ASC, nama ASC`,
    [...parameterSelect, ...parameter]
  );

  return baris.map((item) => ({
    ...item,
    boleh_hapus: Boolean(item.boleh_hapus)
  }));
};

const cariAdminByUname = async (uname, koneksi = pool, batasDuaBelasBulan = null) => {
  const parameterSelect = [];
  let ekspresiBolehHapus = '1 AS boleh_hapus';
  if (batasDuaBelasBulan) {
    ekspresiBolehHapus = `CASE WHEN EXISTS (
      SELECT 1 FROM log_broadcast lb
      WHERE lb.person_id = person.person_id AND lb.waktu_kirim > ?
    ) THEN 0 ELSE 1 END AS boleh_hapus`;
    parameterSelect.push(batasDuaBelasBulan);
  }

  const [baris] = await koneksi.query(
    `SELECT
      person_id,
      uname,
      nama AS nama_admin,
      no_tlpn,
      alamat,
      jenis_personel AS peran,
      status,
      ${ekspresiBolehHapus}
     FROM person
     WHERE uname = ? AND jenis_personel = ?
     LIMIT 1`,
    [...parameterSelect, uname, 'Admin']
  );

  if (baris.length === 0) {
    return null;
  }

  return {
    ...baris[0],
    boleh_hapus: Boolean(baris[0].boleh_hapus)
  };
};

const daftarAdminByUnames = async (daftarUname, koneksi = pool) => {
  if (daftarUname.length === 0) {
    return [];
  }

  const [baris] = await koneksi.query(
    `SELECT person_id, uname, nama AS nama_admin, status
     FROM person
     WHERE jenis_personel = ? AND uname IN (?)`,
    ['Admin', daftarUname]
  );

  return baris;
};

const daftarByPeran = async (peranDb, q, opsi = {}, koneksi = pool) => {
  const { batasDuaBelasBulan = null, batasTanggalDuaBelasBulan = null } = opsi;
  const kondisi = ['jenis_personel = ?'];
  const parameterSelect = [];
  const parameter = [peranDb];

  let ekspresiBolehHapus = '1 AS boleh_hapus';
  if (batasDuaBelasBulan && batasTanggalDuaBelasBulan) {
    ekspresiBolehHapus = `CASE WHEN (
      (SELECT COUNT(DISTINCT pn.periode_id) FROM penugasan pn WHERE pn.person_id = person.person_id) >= 2
      OR EXISTS (SELECT 1 FROM penugasan pn WHERE pn.person_id = person.person_id AND pn.created_at > ?)
      OR EXISTS (SELECT 1 FROM pengambilan_harian pg WHERE pg.person_id = person.person_id AND pg.tanggal > ?)
      OR EXISTS (SELECT 1 FROM log_broadcast lb WHERE lb.person_id = person.person_id AND lb.waktu_kirim > ?)
    ) THEN 0 ELSE 1 END AS boleh_hapus`;
    parameterSelect.push(
      batasDuaBelasBulan,
      batasTanggalDuaBelasBulan,
      batasDuaBelasBulan
    );
  }

  if (q) {
    const pola = buatPolaLike(q);
    kondisi.push('(uname LIKE ? OR nama LIKE ? OR id_tele LIKE ?)');
    parameter.push(pola, pola, pola);
  }

  const [baris] = await koneksi.query(
    `SELECT person_id, uname, nama, id_tele, status, ${ekspresiBolehHapus}
     FROM person
     WHERE ${kondisi.join(' AND ')}
     ORDER BY FIELD(status, 'Aktif', 'Nonaktif') ASC, nama ASC`,
    [...parameterSelect, ...parameter]
  );

  return baris.map((item) => ({
    ...item,
    boleh_hapus: Boolean(item.boleh_hapus)
  }));
};

const daftarByUnames = async (daftarUname, koneksi = pool) => {
  if (daftarUname.length === 0) {
    return [];
  }

  const [baris] = await koneksi.query(
    `SELECT person_id, uname, jenis_personel, status
     FROM person
     WHERE uname IN (?)`,
    [daftarUname]
  );

  return baris;
};

const daftarByUnamesDanPeran = async (daftarUname, peranDb, koneksi = pool) => {
  if (daftarUname.length === 0) {
    return [];
  }

  const [baris] = await koneksi.query(
    `SELECT person_id, uname, nama, status
     FROM person
     WHERE jenis_personel = ? AND uname IN (?)`,
    [peranDb, daftarUname]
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

const daftarIdTeleAda = async (daftarIdTele, koneksi = pool) => {
  if (daftarIdTele.length === 0) {
    return [];
  }

  const [baris] = await koneksi.query(
    'SELECT id_tele FROM person WHERE id_tele IN (?)',
    [daftarIdTele]
  );

  return baris.map((item) => item.id_tele);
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
  daftarAdminByUnames,
  daftarByPeran,
  daftarByUnames,
  daftarByUnamesDanPeran,
  cariByUnameDanPeran,
  cariPenerimaByUname,
  cekUnameAda,
  daftarUnameAda,
  daftarIdTeleAda,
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
