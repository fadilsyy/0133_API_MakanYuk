SET NAMES utf8mb4;
SET SESSION sql_mode = 'STRICT_TRANS_TABLES,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

CREATE DATABASE IF NOT EXISTS makanyuk
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE makanyuk;

-- ============================================================================
-- 9 Tabel Utama & Pendukung (Appendix C SRS_0133, tanpa FOREIGN KEY)
-- ============================================================================

CREATE TABLE IF NOT EXISTS akun (
  uname VARCHAR(15) NOT NULL,
  pass VARCHAR(255) NOT NULL,
  PRIMARY KEY (uname),
  CONSTRAINT chk_akun_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_akun_pass_bcrypt CHECK (
    CHAR_LENGTH(pass) = 60
    AND pass REGEXP '^\\$2[aby]\\$(1[0-9]|2[0-9]|3[01])\\$[./A-Za-z0-9]{53}$'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin (
  uname VARCHAR(15) NOT NULL,
  nama_admin VARCHAR(50) NOT NULL,
  no_tlpn VARCHAR(15) NOT NULL,
  alamat VARCHAR(255) NOT NULL,
  peran ENUM('Super Admin', 'Admin') NOT NULL,
  PRIMARY KEY (uname),
  UNIQUE KEY uq_admin_no_tlpn (no_tlpn),
  CONSTRAINT chk_admin_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_admin_nama CHECK (
    nama_admin = TRIM(nama_admin)
    AND CHAR_LENGTH(nama_admin) BETWEEN 2 AND 50
    AND nama_admin REGEXP '^[[:alpha:]][[:alnum:] .,-]{1,49}$'
    AND nama_admin NOT REGEXP '--'
  ),
  CONSTRAINT chk_admin_no_tlpn CHECK (
    no_tlpn = TRIM(no_tlpn)
    AND CHAR_LENGTH(no_tlpn) BETWEEN 10 AND 15
    AND no_tlpn REGEXP '^(\\+62|62|0)[0-9]{8,14}$'
  ),
  CONSTRAINT chk_admin_alamat CHECK (
    alamat = TRIM(alamat)
    AND CHAR_LENGTH(alamat) BETWEEN 5 AND 255
    AND alamat REGEXP '^[[:alnum:]][[:alnum:] .,/()#-]{4,254}$'
    AND alamat NOT REGEXP '--|/\\*|\\*/'
  ),
  CONSTRAINT chk_admin_peran CHECK (peran IN ('Super Admin', 'Admin'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS asisten (
  uname VARCHAR(15) NOT NULL,
  nama VARCHAR(50) NOT NULL,
  id_tele VARCHAR(20) NOT NULL,
  PRIMARY KEY (uname),
  UNIQUE KEY uq_asisten_id_tele (id_tele),
  CONSTRAINT chk_asisten_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_asisten_nama CHECK (
    nama = TRIM(nama)
    AND CHAR_LENGTH(nama) BETWEEN 2 AND 50
    AND nama REGEXP '^[[:alpha:]][[:alnum:] .,-]{1,49}$'
    AND nama NOT REGEXP '--'
  ),
  CONSTRAINT chk_asisten_id_tele CHECK (
    id_tele = TRIM(id_tele)
    AND CHAR_LENGTH(id_tele) BETWEEN 5 AND 20
    AND id_tele REGEXP '^([0-9]{5,20}|@?[A-Za-z][A-Za-z0-9_]{4,19})$'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS instruktur (
  uname VARCHAR(15) NOT NULL,
  nama VARCHAR(50) NOT NULL,
  id_tele VARCHAR(20) NOT NULL,
  PRIMARY KEY (uname),
  UNIQUE KEY uq_instruktur_id_tele (id_tele),
  CONSTRAINT chk_instruktur_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_instruktur_nama CHECK (
    nama = TRIM(nama)
    AND CHAR_LENGTH(nama) BETWEEN 2 AND 50
    AND nama REGEXP '^[[:alpha:]][[:alnum:] .,-]{1,49}$'
    AND nama NOT REGEXP '--'
  ),
  CONSTRAINT chk_instruktur_id_tele CHECK (
    id_tele = TRIM(id_tele)
    AND CHAR_LENGTH(id_tele) BETWEEN 5 AND 20
    AND id_tele REGEXP '^([0-9]{5,20}|@?[A-Za-z][A-Za-z0-9_]{4,19})$'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS jadwal (
  id_jadwal INT UNSIGNED NOT NULL AUTO_INCREMENT,
  hari VARCHAR(6) NOT NULL,
  PRIMARY KEY (id_jadwal),
  UNIQUE KEY uq_jadwal_hari (hari),
  CONSTRAINT chk_jadwal_hari CHECK (
    hari IN ('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu')
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS penugasan_hari (
  uname VARCHAR(15) NOT NULL,
  id_jadwal INT UNSIGNED NOT NULL,
  PRIMARY KEY (uname, id_jadwal),
  INDEX idx_penugasan_hari_id_jadwal (id_jadwal),
  CONSTRAINT chk_penugasan_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_penugasan_id_jadwal CHECK (id_jadwal BETWEEN 1 AND 6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pengambilan_harian (
  uname VARCHAR(15) NOT NULL,
  tanggal DATE NOT NULL,
  PRIMARY KEY (uname, tanggal),
  INDEX idx_pengambilan_harian_tanggal (tanggal),
  CONSTRAINT chk_pengambilan_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_pengambilan_tanggal CHECK (
    tanggal BETWEEN '2024-01-01' AND '2100-12-31'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS perangkat (
  uname VARCHAR(15) NOT NULL,
  fcm_token VARCHAR(255) NOT NULL,
  PRIMARY KEY (fcm_token),
  INDEX idx_perangkat_uname (uname),
  CONSTRAINT chk_perangkat_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_perangkat_fcm_token CHECK (
    fcm_token = TRIM(fcm_token)
    AND CHAR_LENGTH(fcm_token) BETWEEN 20 AND 255
    AND fcm_token REGEXP '^[A-Za-z0-9:_-]+$'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS log_broadcast (
  id_log INT UNSIGNED NOT NULL AUTO_INCREMENT,
  uname VARCHAR(15) NOT NULL,
  waktu_kirim DATETIME NOT NULL,
  keterangan VARCHAR(255) NULL,
  PRIMARY KEY (id_log),
  INDEX idx_log_broadcast_waktu_kirim (waktu_kirim),
  INDEX idx_log_broadcast_uname (uname),
  CONSTRAINT chk_log_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_log_waktu_kirim CHECK (
    waktu_kirim BETWEEN '2024-01-01 00:00:00' AND '2100-12-31 23:59:59'
  ),
  CONSTRAINT chk_log_keterangan CHECK (
    keterangan IS NULL
    OR (
      keterangan = TRIM(keterangan)
      AND CHAR_LENGTH(keterangan) BETWEEN 1 AND 255
      AND keterangan NOT REGEXP '[<>\"''`\\\\]|[[:cntrl:]]|--|/\\*|\\*/|javascript:|data:|vbscript:'
      AND keterangan NOT REGEXP '^[=+@]'
    )
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Trigger Integritas Referensial, Disjoint Role & Anti-Eskalasi (MySQL 8.0+)
-- ============================================================================

DELIMITER $$

DROP TRIGGER IF EXISTS trg_akun_bu_keamanan$$
CREATE TRIGGER trg_akun_bu_keamanan
BEFORE UPDATE ON akun
FOR EACH ROW
BEGIN
  IF NEW.uname <> OLD.uname THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname pada akun tidak boleh diubah';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_akun_bd_keamanan$$
CREATE TRIGGER trg_akun_bd_keamanan
BEFORE DELETE ON akun
FOR EACH ROW
BEGIN
  IF EXISTS (SELECT 1 FROM admin WHERE uname = OLD.uname AND peran = 'Super Admin') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun Super Admin tidak boleh dihapus';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_admin_bi_keamanan$$
CREATE TRIGGER trg_admin_bi_keamanan
BEFORE INSERT ON admin
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM akun WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname admin harus terdaftar di tabel akun';
  END IF;
  IF EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname)
     OR EXISTS (SELECT 1 FROM instruktur WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname sudah terdaftar pada peran Asisten atau Instruktur';
  END IF;
  IF NEW.peran = 'Super Admin'
     AND EXISTS (SELECT 1 FROM admin WHERE peran = 'Super Admin') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hanya boleh ada satu akun Super Admin';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_admin_bu_keamanan$$
CREATE TRIGGER trg_admin_bu_keamanan
BEFORE UPDATE ON admin
FOR EACH ROW
BEGIN
  IF NEW.uname <> OLD.uname THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname pada admin tidak boleh diubah';
  END IF;
  IF OLD.peran = 'Super Admin' AND NEW.peran <> 'Super Admin' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Peran Super Admin tidak boleh diturunkan';
  END IF;
  IF OLD.peran <> 'Super Admin' AND NEW.peran = 'Super Admin'
     AND EXISTS (SELECT 1 FROM admin WHERE peran = 'Super Admin' AND uname <> OLD.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Eskalasi ditolak: sudah ada akun Super Admin';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_admin_bd_keamanan$$
CREATE TRIGGER trg_admin_bd_keamanan
BEFORE DELETE ON admin
FOR EACH ROW
BEGIN
  IF OLD.peran = 'Super Admin' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data Super Admin tidak boleh dihapus';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_asisten_bi_keamanan$$
CREATE TRIGGER trg_asisten_bi_keamanan
BEFORE INSERT ON asisten
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM akun WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname asisten harus terdaftar di tabel akun';
  END IF;
  IF EXISTS (SELECT 1 FROM admin WHERE uname = NEW.uname)
     OR EXISTS (SELECT 1 FROM instruktur WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname sudah terdaftar pada peran Admin atau Instruktur';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_asisten_bu_keamanan$$
CREATE TRIGGER trg_asisten_bu_keamanan
BEFORE UPDATE ON asisten
FOR EACH ROW
BEGIN
  IF NEW.uname <> OLD.uname THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname pada asisten tidak boleh diubah';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_instruktur_bi_keamanan$$
CREATE TRIGGER trg_instruktur_bi_keamanan
BEFORE INSERT ON instruktur
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM akun WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname instruktur harus terdaftar di tabel akun';
  END IF;
  IF EXISTS (SELECT 1 FROM admin WHERE uname = NEW.uname)
     OR EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname sudah terdaftar pada peran Admin atau Asisten';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_instruktur_bu_keamanan$$
CREATE TRIGGER trg_instruktur_bu_keamanan
BEFORE UPDATE ON instruktur
FOR EACH ROW
BEGIN
  IF NEW.uname <> OLD.uname THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname pada instruktur tidak boleh diubah';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_jadwal_bi_keamanan$$
CREATE TRIGGER trg_jadwal_bi_keamanan
BEFORE INSERT ON jadwal
FOR EACH ROW
BEGIN
  DECLARE jumlah_jadwal INT DEFAULT 0;
  IF NEW.id_jadwal <> 0 AND (NEW.id_jadwal < 1 OR NEW.id_jadwal > 6) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'id_jadwal harus bernilai antara 1 sampai 6';
  END IF;
  SELECT COUNT(*) INTO jumlah_jadwal FROM jadwal;
  IF jumlah_jadwal >= 6 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tabel jadwal maksimal berisi 6 hari (Senin sampai Sabtu)';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_jadwal_bu_keamanan$$
CREATE TRIGGER trg_jadwal_bu_keamanan
BEFORE UPDATE ON jadwal
FOR EACH ROW
BEGIN
  IF NEW.id_jadwal < 1 OR NEW.id_jadwal > 6 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'id_jadwal harus bernilai antara 1 sampai 6';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_penugasan_bi_keamanan$$
CREATE TRIGGER trg_penugasan_bi_keamanan
BEFORE INSERT ON penugasan_hari
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname)
     AND NOT EXISTS (SELECT 1 FROM instruktur WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Penugasan hanya untuk Asisten atau Instruktur terdaftar';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM jadwal WHERE id_jadwal = NEW.id_jadwal) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'id_jadwal tidak ditemukan di tabel jadwal';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_penugasan_bu_keamanan$$
CREATE TRIGGER trg_penugasan_bu_keamanan
BEFORE UPDATE ON penugasan_hari
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname)
     AND NOT EXISTS (SELECT 1 FROM instruktur WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Penugasan hanya untuk Asisten atau Instruktur terdaftar';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM jadwal WHERE id_jadwal = NEW.id_jadwal) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'id_jadwal tidak ditemukan di tabel jadwal';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_pengambilan_bi_keamanan$$
CREATE TRIGGER trg_pengambilan_bi_keamanan
BEFORE INSERT ON pengambilan_harian
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname)
     AND NOT EXISTS (SELECT 1 FROM instruktur WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengambilan harian hanya untuk Asisten atau Instruktur terdaftar';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_pengambilan_bu_keamanan$$
CREATE TRIGGER trg_pengambilan_bu_keamanan
BEFORE UPDATE ON pengambilan_harian
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname)
     AND NOT EXISTS (SELECT 1 FROM instruktur WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengambilan harian hanya untuk Asisten atau Instruktur terdaftar';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_perangkat_bi_keamanan$$
CREATE TRIGGER trg_perangkat_bi_keamanan
BEFORE INSERT ON perangkat
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM akun WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pemilik perangkat harus terdaftar di tabel akun';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_perangkat_bu_keamanan$$
CREATE TRIGGER trg_perangkat_bu_keamanan
BEFORE UPDATE ON perangkat
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM akun WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pemilik perangkat harus terdaftar di tabel akun';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_log_bi_keamanan$$
CREATE TRIGGER trg_log_bi_keamanan
BEFORE INSERT ON log_broadcast
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname)
     AND NOT EXISTS (SELECT 1 FROM instruktur WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Penerima log broadcast harus Asisten atau Instruktur terdaftar';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_log_bu_keamanan$$
CREATE TRIGGER trg_log_bu_keamanan
BEFORE UPDATE ON log_broadcast
FOR EACH ROW
BEGIN
  IF NEW.uname <> OLD.uname OR NEW.waktu_kirim <> OLD.waktu_kirim THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hanya kolom keterangan log_broadcast yang boleh diubah';
  END IF;
END$$

DELIMITER ;
