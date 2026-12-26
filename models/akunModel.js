const pool = require('../config/db');

const cariProfilLogin = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT
      a.uname,
      a.pass,
      adm.nama_admin,
      adm.peran AS peran_admin,
      ast.nama AS nama_asisten,
      ast.peran AS peran_asisten,
      ast.status AS status_asisten
    FROM akun a
    LEFT JOIN admin adm ON adm.uname = a.uname
    LEFT JOIN asisten ast ON ast.uname = a.uname
    WHERE a.uname = ?
    LIMIT 1`,
    [uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariProfilTanpaPass = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    `SELECT
      a.uname,
      adm.nama_admin,
      adm.peran AS peran_admin,
      ast.nama AS nama_asisten,
      ast.peran AS peran_asisten,
      ast.status AS status_asisten
    FROM akun a
    LEFT JOIN admin adm ON adm.uname = a.uname
    LEFT JOIN asisten ast ON ast.uname = a.uname
    WHERE a.uname = ?
    LIMIT 1`,
    [uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cariAkunUntukGantiPassword = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    'SELECT uname, pass FROM akun WHERE uname = ? LIMIT 1',
    [uname]
  );

  return baris.length > 0 ? baris[0] : null;
};

const cekUnameAda = async (uname, koneksi = pool) => {
  const [baris] = await koneksi.query(
    'SELECT uname FROM akun WHERE uname = ? LIMIT 1',
    [uname]
  );

  return baris.length > 0;
};

const tambahAkun = async (uname, hashPassword, koneksi = pool) => {
  await koneksi.query('INSERT INTO akun (uname, pass) VALUES (?, ?)', [
    uname,
    hashPassword
  ]);
};

const ubahPassword = async (uname, hashPassword, koneksi = pool) => {
  const [hasil] = await koneksi.query(
    'UPDATE akun SET pass = ? WHERE uname = ?',
    [hashPassword, uname]
  );

  return hasil.affectedRows;
};

const hapusAkun = async (uname, koneksi = pool) => {
  const [hasil] = await koneksi.query('DELETE FROM akun WHERE uname = ?', [uname]);
  return hasil.affectedRows;
};

const hapusPerangkatByUname = async (uname, koneksi = pool) => {
  const [hasil] = await koneksi.query('DELETE FROM perangkat WHERE uname = ?', [uname]);
  return hasil.affectedRows;
};

module.exports = {
  cariProfilLogin,
  cariProfilTanpaPass,
  cariAkunUntukGantiPassword,
  cekUnameAda,
  tambahAkun,
  ubahPassword,
  hapusAkun,
  hapusPerangkatByUname
};
