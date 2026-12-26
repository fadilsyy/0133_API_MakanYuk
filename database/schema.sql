SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET SESSION sql_mode = 'STRICT_TRANS_TABLES,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

CREATE DATABASE IF NOT EXISTS makanyuk
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE makanyuk;

-- ============================================================================
-- 9 Tabel Utama & Pendukung (Revisi ERD: periode_akademik & matakuliah)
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
  CONSTRAINT fk_admin_akun FOREIGN KEY (uname) REFERENCES akun(uname),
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
  peran ENUM('Asisten Dosen', 'Instruktur') NOT NULL,
  status ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
  PRIMARY KEY (uname),
  UNIQUE KEY uq_asisten_id_tele (id_tele),
  CONSTRAINT fk_asisten_akun FOREIGN KEY (uname) REFERENCES akun(uname),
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
  ),
  CONSTRAINT chk_asisten_peran CHECK (peran IN ('Asisten Dosen', 'Instruktur')),
  CONSTRAINT chk_asisten_status CHECK (status IN ('Aktif', 'Nonaktif'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS periode_akademik (
  periode_id CHAR(6) NOT NULL,
  tahun_ajaran VARCHAR(9) NOT NULL,
  semester ENUM('Ganjil', 'Genap') NOT NULL,
  PRIMARY KEY (periode_id),
  UNIQUE KEY uq_periode_tahun_semester (tahun_ajaran, semester),
  CONSTRAINT chk_periode_id CHECK (
    periode_id = TRIM(periode_id)
    AND CHAR_LENGTH(periode_id) = 6
    AND periode_id REGEXP '^PR-[0-9]{3}$'
  ),
  CONSTRAINT chk_periode_tahun_ajaran CHECK (
    tahun_ajaran = TRIM(tahun_ajaran)
    AND tahun_ajaran REGEXP '^[0-9]{4}/[0-9]{4}$'
    AND CAST(SUBSTRING(tahun_ajaran, 1, 4) AS UNSIGNED) + 1 = CAST(SUBSTRING(tahun_ajaran, 6, 4) AS UNSIGNED)
  ),
  CONSTRAINT chk_periode_semester CHECK (semester IN ('Ganjil', 'Genap'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS matakuliah (
  matakuliah_id CHAR(6) NOT NULL,
  kode_mk VARCHAR(15) NOT NULL,
  nama_matakuliah VARCHAR(100) NOT NULL,
  PRIMARY KEY (matakuliah_id),
  UNIQUE KEY uq_matakuliah_kode_mk (kode_mk),
  CONSTRAINT chk_matakuliah_id CHECK (
    matakuliah_id = TRIM(matakuliah_id)
    AND CHAR_LENGTH(matakuliah_id) = 6
    AND matakuliah_id REGEXP '^MK-[0-9]{3}$'
  ),
  CONSTRAINT chk_matakuliah_kode_mk CHECK (
    kode_mk = TRIM(kode_mk)
    AND CHAR_LENGTH(kode_mk) BETWEEN 2 AND 15
    AND kode_mk REGEXP '^[A-Za-z0-9._-]+$'
    AND kode_mk NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_matakuliah_nama CHECK (
    nama_matakuliah = TRIM(nama_matakuliah)
    AND CHAR_LENGTH(nama_matakuliah) BETWEEN 2 AND 100
    AND nama_matakuliah REGEXP '^[[:alnum:]][[:alnum:] .,&()/+-]{1,99}$'
    AND nama_matakuliah NOT REGEXP '--|/\\*|\\*/'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS penugasan_hari (
  penugasan_id CHAR(6) NOT NULL,
  uname VARCHAR(15) NOT NULL,
  matakuliah_id CHAR(6) NOT NULL,
  periode_id CHAR(6) NOT NULL,
  hari ENUM('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') NOT NULL,
  PRIMARY KEY (penugasan_id),
  UNIQUE KEY uq_penugasan_uname_mk_hari_periode (uname, matakuliah_id, hari, periode_id),
  INDEX idx_penugasan_periode_hari (periode_id, hari),
  INDEX idx_penugasan_matakuliah (matakuliah_id),
  CONSTRAINT fk_penugasan_asisten FOREIGN KEY (uname) REFERENCES asisten(uname),
  CONSTRAINT fk_penugasan_matakuliah FOREIGN KEY (matakuliah_id) REFERENCES matakuliah(matakuliah_id),
  CONSTRAINT fk_penugasan_periode FOREIGN KEY (periode_id) REFERENCES periode_akademik(periode_id),
  CONSTRAINT chk_penugasan_id CHECK (
    penugasan_id = TRIM(penugasan_id)
    AND CHAR_LENGTH(penugasan_id) = 6
    AND penugasan_id REGEXP '^PH-[0-9]{3}$'
  ),
  CONSTRAINT chk_penugasan_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_penugasan_matakuliah_id CHECK (
    matakuliah_id = TRIM(matakuliah_id)
    AND CHAR_LENGTH(matakuliah_id) = 6
    AND matakuliah_id REGEXP '^MK-[0-9]{3}$'
  ),
  CONSTRAINT chk_penugasan_periode_id CHECK (
    periode_id = TRIM(periode_id)
    AND CHAR_LENGTH(periode_id) = 6
    AND periode_id REGEXP '^PR-[0-9]{3}$'
  ),
  CONSTRAINT chk_penugasan_hari CHECK (hari IN ('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pengambilan_harian (
  pengambilan_id CHAR(6) NOT NULL,
  uname VARCHAR(15) NOT NULL,
  periode_id CHAR(6) NOT NULL,
  tanggal DATE NOT NULL,
  PRIMARY KEY (pengambilan_id),
  UNIQUE KEY uq_pengambilan_uname_tanggal (uname, tanggal),
  INDEX idx_pengambilan_harian_tanggal (tanggal),
  INDEX idx_pengambilan_harian_periode (periode_id),
  CONSTRAINT fk_pengambilan_asisten FOREIGN KEY (uname) REFERENCES asisten(uname),
  CONSTRAINT fk_pengambilan_periode FOREIGN KEY (periode_id) REFERENCES periode_akademik(periode_id),
  CONSTRAINT chk_pengambilan_id CHECK (
    pengambilan_id = TRIM(pengambilan_id)
    AND CHAR_LENGTH(pengambilan_id) = 6
    AND pengambilan_id REGEXP '^PG-[0-9]{3}$'
  ),
  CONSTRAINT chk_pengambilan_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_pengambilan_periode_id CHECK (
    periode_id = TRIM(periode_id)
    AND CHAR_LENGTH(periode_id) = 6
    AND periode_id REGEXP '^PR-[0-9]{3}$'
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
  CONSTRAINT fk_perangkat_akun FOREIGN KEY (uname) REFERENCES akun(uname),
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
  CONSTRAINT fk_log_broadcast_akun FOREIGN KEY (uname) REFERENCES akun(uname),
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
  -- IF EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname)
  --    OR EXISTS (SELECT 1 FROM instruktur WHERE uname = NEW.uname) THEN
  --   SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname sudah terdaftar pada peran Asisten atau Instruktur';
  -- END IF;
  -- IF NEW.peran = 'Super Admin'
  --    AND EXISTS (SELECT 1 FROM admin WHERE peran = 'Super Admin') THEN
  --   SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hanya boleh ada satu akun Super Admin';
  -- END IF;
END$$

DROP TRIGGER IF EXISTS trg_admin_bu_keamanan$$
CREATE TRIGGER trg_admin_bu_keamanan
BEFORE UPDATE ON admin
FOR EACH ROW
BEGIN
  IF NEW.uname <> OLD.uname THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname pada admin tidak boleh diubah';
  END IF;
  -- IF OLD.peran = 'Super Admin' AND NEW.peran <> 'Super Admin' THEN
  --   SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Peran Super Admin tidak boleh diturunkan';
  -- END IF;
  -- IF OLD.peran <> 'Super Admin' AND NEW.peran = 'Super Admin'
  --    AND EXISTS (SELECT 1 FROM admin WHERE peran = 'Super Admin' AND uname <> OLD.uname) THEN
  --   SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Eskalasi ditolak: sudah ada akun Super Admin';
  -- END IF;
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
  -- IF EXISTS (SELECT 1 FROM admin WHERE uname = NEW.uname)
  --    OR EXISTS (SELECT 1 FROM instruktur WHERE uname = NEW.uname) THEN
  --   SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'uname sudah terdaftar pada peran Admin atau Instruktur';
  -- END IF;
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

DROP TRIGGER IF EXISTS trg_periode_bu_keamanan$$
CREATE TRIGGER trg_periode_bu_keamanan
BEFORE UPDATE ON periode_akademik
FOR EACH ROW
BEGIN
  IF NEW.periode_id <> OLD.periode_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'periode_id pada periode_akademik tidak boleh diubah';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_matakuliah_bu_keamanan$$
CREATE TRIGGER trg_matakuliah_bu_keamanan
BEFORE UPDATE ON matakuliah
FOR EACH ROW
BEGIN
  IF NEW.matakuliah_id <> OLD.matakuliah_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'matakuliah_id pada matakuliah tidak boleh diubah';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_penugasan_bi_keamanan$$
CREATE TRIGGER trg_penugasan_bi_keamanan
BEFORE INSERT ON penugasan_hari
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Penugasan hanya untuk Asisten atau Instruktur terdaftar';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM matakuliah WHERE matakuliah_id = NEW.matakuliah_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'matakuliah_id tidak ditemukan di tabel matakuliah';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM periode_akademik WHERE periode_id = NEW.periode_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'periode_id tidak ditemukan di tabel periode_akademik';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_penugasan_bu_keamanan$$
CREATE TRIGGER trg_penugasan_bu_keamanan
BEFORE UPDATE ON penugasan_hari
FOR EACH ROW
BEGIN
  IF NEW.penugasan_id <> OLD.penugasan_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'penugasan_id pada penugasan_hari tidak boleh diubah';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Penugasan hanya untuk Asisten atau Instruktur terdaftar';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM matakuliah WHERE matakuliah_id = NEW.matakuliah_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'matakuliah_id tidak ditemukan di tabel matakuliah';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM periode_akademik WHERE periode_id = NEW.periode_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'periode_id tidak ditemukan di tabel periode_akademik';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_pengambilan_bi_keamanan$$
CREATE TRIGGER trg_pengambilan_bi_keamanan
BEFORE INSERT ON pengambilan_harian
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengambilan hanya untuk Asisten atau Instruktur terdaftar';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM periode_akademik WHERE periode_id = NEW.periode_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'periode_id tidak ditemukan di tabel periode_akademik';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_pengambilan_bu_keamanan$$
CREATE TRIGGER trg_pengambilan_bu_keamanan
BEFORE UPDATE ON pengambilan_harian
FOR EACH ROW
BEGIN
  IF NEW.pengambilan_id <> OLD.pengambilan_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'pengambilan_id pada pengambilan_harian tidak boleh diubah';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengambilan hanya untuk Asisten atau Instruktur terdaftar';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM periode_akademik WHERE periode_id = NEW.periode_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'periode_id tidak ditemukan di tabel periode_akademik';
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
  IF NOT EXISTS (SELECT 1 FROM asisten WHERE uname = NEW.uname) THEN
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

-- ============================================================================
-- Stored Functions (SQL Function / UDF) - Acuan SRS_0133 (MySQL 8.0+)
-- ============================================================================

DROP FUNCTION IF EXISTS fn_waktu_wib$$
CREATE FUNCTION fn_waktu_wib()
RETURNS DATETIME
NOT DETERMINISTIC
NO SQL
BEGIN
  -- Acuan tunggal waktu server WIB (UTC+7), aman tanpa tabel timezone (Bab 2.4, NFR-07)
  RETURN DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 HOUR);
END$$

DROP FUNCTION IF EXISTS fn_nama_hari_wib$$
CREATE FUNCTION fn_nama_hari_wib(p_tanggal DATE)
RETURNS VARCHAR(6)
DETERMINISTIC
NO SQL
BEGIN
  RETURN CASE DAYOFWEEK(p_tanggal)
    WHEN 1 THEN 'Minggu'
    WHEN 2 THEN 'Senin'
    WHEN 3 THEN 'Selasa'
    WHEN 4 THEN 'Rabu'
    WHEN 5 THEN 'Kamis'
    WHEN 6 THEN 'Jumat'
    WHEN 7 THEN 'Sabtu'
    ELSE NULL
  END;
END$$

DROP FUNCTION IF EXISTS fn_peran_akun$$
CREATE FUNCTION fn_peran_akun(p_uname VARCHAR(15))
RETURNS VARCHAR(15)
READS SQL DATA
BEGIN
  DECLARE v_peran VARCHAR(15) DEFAULT NULL;

  SELECT CONVERT(peran USING utf8mb4) COLLATE utf8mb4_unicode_ci INTO v_peran
  FROM admin
  WHERE uname = p_uname
  LIMIT 1;

  IF v_peran IS NOT NULL THEN
    RETURN v_peran;
  END IF;

  SELECT CONVERT(peran USING utf8mb4) COLLATE utf8mb4_unicode_ci INTO v_peran
  FROM asisten
  WHERE uname = p_uname
  LIMIT 1;

  IF v_peran IS NOT NULL THEN
    RETURN v_peran;
  END IF;

  RETURN NULL;
END$$

DROP FUNCTION IF EXISTS fn_periode_aktif$$
CREATE FUNCTION fn_periode_aktif()
RETURNS CHAR(6)
READS SQL DATA
BEGIN
  DECLARE v_periode_id CHAR(6) DEFAULT NULL;

  SELECT periode_id INTO v_periode_id
  FROM periode_akademik
  ORDER BY tahun_ajaran DESC, FIELD(semester, 'Genap', 'Ganjil') ASC
  LIMIT 1;

  RETURN v_periode_id;
END$$

DROP FUNCTION IF EXISTS fn_punya_jadwal_hari$$
CREATE FUNCTION fn_punya_jadwal_hari(p_uname VARCHAR(15), p_hari VARCHAR(6))
RETURNS TINYINT(1)
READS SQL DATA
BEGIN
  IF EXISTS (
    SELECT 1
    FROM penugasan_hari ph
    WHERE ph.uname = p_uname
      AND ph.hari = p_hari
      AND ph.periode_id = fn_periode_aktif()
  ) THEN
    RETURN 1;
  END IF;

  RETURN 0;
END$$

DROP FUNCTION IF EXISTS fn_sudah_ambil$$
CREATE FUNCTION fn_sudah_ambil(p_uname VARCHAR(15), p_tanggal DATE)
RETURNS TINYINT(1)
READS SQL DATA
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pengambilan_harian pg
    WHERE pg.uname = p_uname
      AND pg.tanggal = p_tanggal
  ) THEN
    RETURN 1;
  END IF;

  RETURN 0;
END$$

DROP FUNCTION IF EXISTS fn_boleh_hapus_log_manual$$
CREATE FUNCTION fn_boleh_hapus_log_manual(p_waktu_kirim DATETIME)
RETURNS TINYINT(1)
NOT DETERMINISTIC
NO SQL
BEGIN
  -- FR-63: penghapusan manual hanya boleh jika usia log di bawah 3 bulan
  IF p_waktu_kirim > DATE_SUB(fn_waktu_wib(), INTERVAL 3 MONTH) THEN
    RETURN 1;
  END IF;

  RETURN 0;
END$$

DELIMITER ;

-- ============================================================================
-- Views - Acuan SRS_0133 (tanpa kolom akun.pass, NFR-11)
-- ============================================================================

CREATE OR REPLACE VIEW v_penerima AS
SELECT
  CONVERT(uname USING utf8mb4) COLLATE utf8mb4_unicode_ci AS uname,
  CONVERT(nama USING utf8mb4) COLLATE utf8mb4_unicode_ci AS nama,
  CONVERT(id_tele USING utf8mb4) COLLATE utf8mb4_unicode_ci AS id_tele,
  CONVERT(peran USING utf8mb4) COLLATE utf8mb4_unicode_ci AS jenis,
  CONVERT(status USING utf8mb4) COLLATE utf8mb4_unicode_ci AS status
FROM asisten;

CREATE OR REPLACE VIEW v_jadwal_mengajar AS
SELECT
  ph.penugasan_id,
  ph.uname,
  p.nama,
  p.jenis,
  ph.matakuliah_id,
  mk.kode_mk,
  mk.nama_matakuliah,
  ph.hari,
  ph.periode_id,
  pa.semester,
  pa.tahun_ajaran
FROM penugasan_hari ph
JOIN v_penerima p ON p.uname = ph.uname
JOIN matakuliah mk ON mk.matakuliah_id = ph.matakuliah_id
JOIN periode_akademik pa ON pa.periode_id = ph.periode_id;

CREATE OR REPLACE VIEW v_jumlah_makan_per_hari AS
SELECT
  ph.hari,
  ph.periode_id,
  pa.semester,
  pa.tahun_ajaran,
  CAST(COUNT(DISTINCT ph.uname) AS UNSIGNED) AS jumlah_makan_siang
FROM penugasan_hari ph
JOIN periode_akademik pa ON pa.periode_id = ph.periode_id
GROUP BY ph.hari, ph.periode_id, pa.semester, pa.tahun_ajaran;

CREATE OR REPLACE VIEW v_target_broadcast_hari_ini AS
SELECT DISTINCT
  jm.uname,
  jm.nama,
  jm.jenis,
  jm.hari,
  jm.periode_id,
  pr.fcm_token
FROM v_jadwal_mengajar jm
LEFT JOIN pengambilan_harian pg
  ON pg.uname = jm.uname
 AND pg.tanggal = CAST(fn_waktu_wib() AS DATE)
LEFT JOIN perangkat pr
  ON pr.uname = jm.uname
WHERE jm.periode_id = (fn_periode_aktif() COLLATE utf8mb4_unicode_ci)
  AND jm.hari = (fn_nama_hari_wib(CAST(fn_waktu_wib() AS DATE)) COLLATE utf8mb4_unicode_ci)
  AND pg.pengambilan_id IS NULL;

CREATE OR REPLACE VIEW v_log_broadcast_detail AS
SELECT
  lb.id_log,
  lb.uname,
  p.nama,
  p.jenis,
  lb.waktu_kirim,
  CAST(lb.waktu_kirim AS DATE) AS tanggal_kirim,
  fn_nama_hari_wib(CAST(lb.waktu_kirim AS DATE)) AS hari_kirim,
  lb.keterangan
FROM log_broadcast lb
JOIN v_penerima p ON p.uname = lb.uname;

-- ============================================================================
-- Stored Procedures (Transaction, CTE, Window Functions, CAST/CONVERT)
-- ============================================================================

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_tambah_admin$$
CREATE PROCEDURE sp_tambah_admin(
  IN p_uname VARCHAR(15),
  IN p_pass_hash VARCHAR(255),
  IN p_nama_admin VARCHAR(50),
  IN p_no_tlpn VARCHAR(15),
  IN p_alamat VARCHAR(255)
)
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  INSERT INTO akun (uname, pass)
  VALUES (p_uname, p_pass_hash);

  INSERT INTO admin (uname, nama_admin, no_tlpn, alamat, peran)
  VALUES (p_uname, p_nama_admin, p_no_tlpn, p_alamat, 'Admin');

  COMMIT;
END$$

DROP PROCEDURE IF EXISTS sp_tambah_penerima$$
CREATE PROCEDURE sp_tambah_penerima(
  IN p_uname VARCHAR(15),
  IN p_pass_hash VARCHAR(255),
  IN p_nama VARCHAR(50),
  IN p_id_tele VARCHAR(20),
  IN p_jenis VARCHAR(15)
)
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  IF p_jenis NOT IN ('Asisten Dosen', 'Instruktur') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jenis harus bernilai Asisten Dosen atau Instruktur';
  END IF;

  START TRANSACTION;

  INSERT INTO akun (uname, pass)
  VALUES (p_uname, p_pass_hash);

  INSERT INTO asisten (uname, nama, id_tele, peran, status)
  VALUES (p_uname, p_nama, p_id_tele, p_jenis, 'Aktif');

  COMMIT;
END$$

DROP PROCEDURE IF EXISTS sp_hapus_akun_admin$$
CREATE PROCEDURE sp_hapus_akun_admin(
  IN p_uname VARCHAR(15)
)
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  IF NOT EXISTS (SELECT 1 FROM admin WHERE uname = p_uname) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data Admin tidak ditemukan';
  END IF;

  START TRANSACTION;

  DELETE FROM perangkat WHERE uname = p_uname;
  DELETE FROM log_broadcast WHERE uname = p_uname;
  DELETE FROM admin WHERE uname = p_uname;
  DELETE FROM akun WHERE uname = p_uname;

  COMMIT;
END$$

-- data asisten/instruktur akan dihapus beserta semua data terkait 
-- (penugasan_hari, pengambilan_harian, perangkat, log_broadcast) jika belum 2 semester
DROP PROCEDURE IF EXISTS sp_hapus_akun_penerima$$
CREATE PROCEDURE sp_hapus_akun_penerima(
  IN p_uname VARCHAR(15)
)
BEGIN
  DECLARE v_jumlah_semester INT DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  IF fn_peran_akun(p_uname) NOT IN ('Asisten Dosen', 'Instruktur') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data Asisten Dosen atau Instruktur tidak ditemukan';
  END IF;

  SELECT COUNT(DISTINCT periode_id) INTO v_jumlah_semester
  FROM penugasan_hari
  WHERE uname = p_uname;

  IF v_jumlah_semester >= 2 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data penerima sudah memiliki riwayat 2 semester atau lebih dan tidak dapat dihapus';
  END IF;

  START TRANSACTION;

  DELETE FROM pengambilan_harian WHERE uname = p_uname;
  DELETE FROM penugasan_hari WHERE uname = p_uname;
  DELETE FROM perangkat WHERE uname = p_uname;
  DELETE FROM log_broadcast WHERE uname = p_uname;
  DELETE FROM asisten WHERE uname = p_uname;
  DELETE FROM akun WHERE uname = p_uname;

  COMMIT;
END$$

-- ubah jadwal mengajar 1 asisten/instruktur untuk mata kuliah dan periode tertentu, tidak boleh duplikasi
DROP PROCEDURE IF EXISTS sp_ubah_jadwal_mengajar$$
CREATE PROCEDURE sp_ubah_jadwal_mengajar(
  IN p_uname VARCHAR(15),
  IN p_matakuliah_id CHAR(6),
  IN p_hari_lama VARCHAR(6),
  IN p_hari_baru VARCHAR(6),
  IN p_periode_id CHAR(6)
)
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  IF NOT EXISTS (
    SELECT 1 FROM penugasan_hari
    WHERE uname = p_uname
      AND matakuliah_id = p_matakuliah_id
      AND hari = p_hari_lama
      AND periode_id = p_periode_id
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jadwal mengajar lama tidak ditemukan';
  END IF;

  IF EXISTS (
    SELECT 1 FROM penugasan_hari
    WHERE uname = p_uname
      AND matakuliah_id = p_matakuliah_id
      AND hari = p_hari_baru
      AND periode_id = p_periode_id
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jadwal mata kuliah pada hari baru sudah terdaftar untuk pengguna ini';
  END IF;

  UPDATE penugasan_hari
  SET hari = p_hari_baru
  WHERE uname = p_uname
    AND matakuliah_id = p_matakuliah_id
    AND hari = p_hari_lama
    AND periode_id = p_periode_id;

  COMMIT;
END$$

DROP PROCEDURE IF EXISTS sp_catat_pengambilan$$
CREATE PROCEDURE sp_catat_pengambilan(
  IN p_uname VARCHAR(15)
)
BEGIN
  DECLARE v_tgl_wib DATE;
  DECLARE v_hari_wib VARCHAR(6);
  DECLARE v_ada_akun INT DEFAULT 0;
  DECLARE v_periode_id CHAR(6) DEFAULT NULL;
  DECLARE v_nomor_baru INT UNSIGNED DEFAULT 1;
  DECLARE v_pengambilan_id CHAR(6) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SET v_tgl_wib = CAST(fn_waktu_wib() AS DATE);
  SET v_hari_wib = fn_nama_hari_wib(v_tgl_wib);
  SET v_periode_id = fn_periode_aktif();

  IF v_periode_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Periode akademik aktif belum tersedia';
  END IF;

  START TRANSACTION;

  -- Kunci baris akun pengguna untuk mencegah race condition (NFR-06)
  SELECT COUNT(*) INTO v_ada_akun
  FROM akun
  WHERE uname = p_uname
  FOR UPDATE;

  IF v_ada_akun = 0 OR fn_peran_akun(p_uname) NOT IN ('Asisten Dosen', 'Instruktur') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun bukan Asisten Dosen atau Instruktur terdaftar';
  END IF;

  IF v_hari_wib = 'Minggu' OR fn_punya_jadwal_hari(p_uname, v_hari_wib) = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hari ini bukan jadwal Anda';
  END IF;

  IF fn_sudah_ambil(p_uname, v_tgl_wib) = 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Anda sudah mengambil makan siang hari ini';
  END IF;

  SELECT COALESCE(MAX(CAST(SUBSTRING(pengambilan_id, 4) AS UNSIGNED)), 0) + 1
  INTO v_nomor_baru
  FROM pengambilan_harian
  FOR UPDATE;

  IF v_nomor_baru > 999 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kapasitas pengambilan_id sudah penuh';
  END IF;

  SET v_pengambilan_id = CONCAT('PG-', LPAD(v_nomor_baru, 3, '0'));

  INSERT INTO pengambilan_harian (pengambilan_id, uname, periode_id, tanggal)
  VALUES (v_pengambilan_id, p_uname, v_periode_id, v_tgl_wib);

  COMMIT;

  SELECT
    v_pengambilan_id AS pengambilan_id,
    p_uname AS uname,
    v_periode_id AS periode_id,
    v_tgl_wib AS tanggal,
    v_hari_wib AS hari,
    'Pengambilan makan siang berhasil dicatat' AS pesan;
END$$

DROP PROCEDURE IF EXISTS sp_informasi_pribadi$$
CREATE PROCEDURE sp_informasi_pribadi(
  IN p_uname VARCHAR(15)
)
BEGIN
  DECLARE v_tgl_wib DATE;
  SET v_tgl_wib = CAST(fn_waktu_wib() AS DATE);

  WITH jadwal_pengguna AS (
    SELECT
      ph.uname,
      GROUP_CONCAT(DISTINCT ph.hari ORDER BY FIELD(ph.hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC SEPARATOR ', ') AS hari_mengajar
    FROM penugasan_hari ph
    WHERE ph.uname = p_uname
      AND ph.periode_id = fn_periode_aktif()
    GROUP BY ph.uname
  )
  SELECT
    p.uname,
    p.nama,
    p.jenis,
    COALESCE(jp.hari_mengajar, '-') AS hari_mengajar,
    v_tgl_wib AS tanggal_wib,
    fn_nama_hari_wib(v_tgl_wib) AS hari_ini,
    fn_sudah_ambil(p.uname, v_tgl_wib) AS sudah_ambil_hari_ini
  FROM v_penerima p
  LEFT JOIN jadwal_pengguna jp ON jp.uname = p.uname
  WHERE p.uname = p_uname;
END$$

DROP PROCEDURE IF EXISTS sp_ringkasan_target_broadcast$$
CREATE PROCEDURE sp_ringkasan_target_broadcast()
BEGIN
  DECLARE v_tgl_wib DATE;
  DECLARE v_hari_wib VARCHAR(6);
  DECLARE v_periode_id CHAR(6) DEFAULT NULL;
  DECLARE v_total_jatah INT UNSIGNED DEFAULT 0;

  SET v_tgl_wib = CAST(fn_waktu_wib() AS DATE);
  SET v_hari_wib = fn_nama_hari_wib(v_tgl_wib);
  SET v_periode_id = fn_periode_aktif();

  SELECT COALESCE(MAX(jumlah_makan_siang), 0) INTO v_total_jatah
  FROM v_jumlah_makan_per_hari
  WHERE hari = (v_hari_wib COLLATE utf8mb4_unicode_ci)
    AND periode_id = (v_periode_id COLLATE utf8mb4_unicode_ci);

  WITH target_unik AS (
    SELECT
      jm.uname,
      jm.nama,
      jm.jenis,
      jm.hari,
      CAST(COUNT(DISTINCT pr.fcm_token) AS UNSIGNED) AS jumlah_perangkat
    FROM v_jadwal_mengajar jm
    LEFT JOIN pengambilan_harian pg
      ON pg.uname = jm.uname
     AND pg.tanggal = v_tgl_wib
    LEFT JOIN perangkat pr
      ON pr.uname = jm.uname
    WHERE jm.periode_id = (v_periode_id COLLATE utf8mb4_unicode_ci)
      AND jm.hari = (v_hari_wib COLLATE utf8mb4_unicode_ci)
      AND pg.pengambilan_id IS NULL
    GROUP BY jm.uname, jm.nama, jm.jenis, jm.hari
  )
  SELECT
    uname,
    nama,
    jenis,
    hari,
    jumlah_perangkat,
    CAST(COUNT(*) OVER () AS UNSIGNED) AS total_belum_ambil,
    v_total_jatah AS jumlah_makan_hari_ini
  FROM target_unik
  ORDER BY jenis ASC, nama ASC;
END$$

DROP PROCEDURE IF EXISTS sp_cari_pengguna$$
CREATE PROCEDURE sp_cari_pengguna(
  IN p_peran VARCHAR(15),
  IN p_kata_kunci VARCHAR(50)
)
BEGIN
  DECLARE v_kunci VARCHAR(50) DEFAULT NULL;

  IF p_kata_kunci IS NOT NULL AND TRIM(p_kata_kunci) <> '' THEN
    SET v_kunci = TRIM(p_kata_kunci);
  END IF;

  IF p_peran = 'Admin' THEN
    WITH hasil_admin AS (
      SELECT uname, nama_admin, no_tlpn, alamat, peran
      FROM admin
      WHERE v_kunci IS NULL
         OR nama_admin LIKE CONCAT('%', v_kunci, '%')
         OR uname LIKE CONCAT('%', v_kunci, '%')
         OR no_tlpn LIKE CONCAT('%', v_kunci, '%')
    )
    SELECT
      uname,
      nama_admin,
      no_tlpn,
      alamat,
      peran,
      CAST(COUNT(*) OVER () AS UNSIGNED) AS total_data
    FROM hasil_admin
    ORDER BY nama_admin ASC;
  ELSEIF p_peran IN ('Asisten', 'Asisten Dosen') THEN
    WITH hasil_asisten AS (
      SELECT uname, nama, id_tele, peran, status
      FROM asisten
      WHERE peran = 'Asisten Dosen'
        AND (
          v_kunci IS NULL
          OR nama LIKE CONCAT('%', v_kunci, '%')
          OR uname LIKE CONCAT('%', v_kunci, '%')
          OR id_tele LIKE CONCAT('%', v_kunci, '%')
        )
    )
    SELECT
      uname,
      nama,
      id_tele,
      peran,
      status,
      CAST(COUNT(*) OVER () AS UNSIGNED) AS total_data
    FROM hasil_asisten
    ORDER BY nama ASC;
  ELSEIF p_peran = 'Instruktur' THEN
    WITH hasil_instruktur AS (
      SELECT uname, nama, id_tele, peran, status
      FROM asisten
      WHERE peran = 'Instruktur'
        AND (
          v_kunci IS NULL
          OR nama LIKE CONCAT('%', v_kunci, '%')
          OR uname LIKE CONCAT('%', v_kunci, '%')
          OR id_tele LIKE CONCAT('%', v_kunci, '%')
        )
    )
    SELECT
      uname,
      nama,
      id_tele,
      peran,
      status,
      CAST(COUNT(*) OVER () AS UNSIGNED) AS total_data
    FROM hasil_instruktur
    ORDER BY nama ASC;
  ELSE
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Parameter peran harus Admin, Asisten Dosen, atau Instruktur';
  END IF;
END$$

DROP PROCEDURE IF EXISTS sp_cari_log_broadcast$$
CREATE PROCEDURE sp_cari_log_broadcast(
  IN p_bulan INT UNSIGNED,
  IN p_kata_kunci VARCHAR(50)
)
BEGIN
  DECLARE v_bulan INT UNSIGNED DEFAULT 3;
  DECLARE v_kunci VARCHAR(50) DEFAULT NULL;

  IF p_bulan IS NOT NULL AND p_bulan <> 0 THEN
    IF p_bulan NOT IN (1, 2, 3) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Filter bulan hanya mendukung 1, 2, atau 3 bulan terakhir';
    END IF;
    SET v_bulan = CAST(p_bulan AS UNSIGNED);
  END IF;

  IF p_kata_kunci IS NOT NULL AND TRIM(p_kata_kunci) <> '' THEN
    SET v_kunci = TRIM(p_kata_kunci);
  END IF;

  WITH log_terfilter AS (
    SELECT
      id_log,
      uname,
      nama,
      jenis,
      waktu_kirim,
      tanggal_kirim,
      hari_kirim,
      keterangan
    FROM v_log_broadcast_detail
    WHERE waktu_kirim >= DATE_SUB(fn_waktu_wib(), INTERVAL v_bulan MONTH)
      AND (
        v_kunci IS NULL
        OR nama LIKE CONCAT('%', v_kunci, '%')
        OR uname LIKE CONCAT('%', v_kunci, '%')
        OR hari_kirim LIKE CONCAT('%', v_kunci, '%')
      )
  )
  SELECT
    id_log,
    uname,
    nama,
    jenis,
    waktu_kirim,
    hari_kirim,
    keterangan,
    ROW_NUMBER() OVER (PARTITION BY uname, tanggal_kirim ORDER BY waktu_kirim ASC) AS kirim_ke_harian,
    CAST(COUNT(*) OVER () AS UNSIGNED) AS total_log
  FROM log_terfilter
  ORDER BY waktu_kirim DESC, id_log DESC;
END$$

DROP PROCEDURE IF EXISTS sp_hapus_log_manual$$
CREATE PROCEDURE sp_hapus_log_manual(
  IN p_id_log INT UNSIGNED
)
BEGIN
  DECLARE v_waktu_kirim DATETIME DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT waktu_kirim INTO v_waktu_kirim
  FROM log_broadcast
  WHERE id_log = CAST(p_id_log AS UNSIGNED)
  FOR UPDATE;

  IF v_waktu_kirim IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Log broadcast tidak ditemukan';
  END IF;

  IF fn_boleh_hapus_log_manual(v_waktu_kirim) = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Log berusia 3 bulan atau lebih tidak dapat dihapus secara manual';
  END IF;

  DELETE FROM log_broadcast
  WHERE id_log = CAST(p_id_log AS UNSIGNED);

  COMMIT;
END$$

DROP PROCEDURE IF EXISTS sp_hapus_log_lama$$
CREATE PROCEDURE sp_hapus_log_lama()
BEGIN
  DECLARE v_terhapus INT UNSIGNED DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  DELETE FROM log_broadcast
  WHERE waktu_kirim < DATE_SUB(fn_waktu_wib(), INTERVAL 3 MONTH);

  SET v_terhapus = CAST(ROW_COUNT() AS UNSIGNED);

  COMMIT;

  SELECT v_terhapus AS jumlah_log_terhapus, fn_waktu_wib() AS waktu_eksekusi_wib;
END$$

-- ============================================================================
-- MySQL Event Scheduler: Hapus Otomatis Log Broadcast > 3 Bulan (FR-64)
-- Aktifkan di MySQL jika belum aktif: SET GLOBAL event_scheduler = ON;
-- ============================================================================

DROP EVENT IF EXISTS evt_hapus_log_broadcast_lama$$
CREATE EVENT evt_hapus_log_broadcast_lama
ON SCHEDULE EVERY 1 DAY
STARTS CURRENT_TIMESTAMP
DO
  CALL sp_hapus_log_lama()$$

-- ============================================================================
-- Data Dummy Realistis (Idempoten):
-- 1 Periode Akademik, 8 Mata Kuliah, 3 Admin, 15 Asisten, 5 Instruktur,
-- Penugasan, Perangkat, Pengambilan Hari Ini, dan Log Broadcast 2 Bulan Acak
-- Catatan: Super Admin tetap dibuat via seed.js dari .env (SRS Bab 2.3 & NFR-14)
-- ============================================================================

DROP PROCEDURE IF EXISTS sp_seed_data_dummy$$
CREATE PROCEDURE sp_seed_data_dummy()
BEGIN
  DECLARE v_hash_default VARCHAR(60) DEFAULT '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
  DECLARE v_tgl_wib DATE;
  DECLARE v_hari_wib VARCHAR(6);
  DECLARE v_jumlah_pengambilan INT DEFAULT 0;
  DECLARE v_jumlah_log INT DEFAULT 0;
  DECLARE v_total_penerima INT DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SET v_tgl_wib = CAST(fn_waktu_wib() AS DATE);
  SET v_hari_wib = fn_nama_hari_wib(v_tgl_wib);

  START TRANSACTION;

  -- 1. Periode Akademik
  INSERT IGNORE INTO periode_akademik (periode_id, tahun_ajaran, semester) VALUES
    ('PR-001', '2026/2027', 'Ganjil');

  -- 2. Master Mata Kuliah
  INSERT IGNORE INTO matakuliah (matakuliah_id, kode_mk, nama_matakuliah) VALUES
    ('MK-001', 'IF101', 'Algoritma dan Pemrograman'),
    ('MK-002', 'IF201', 'Struktur Data'),
    ('MK-003', 'IF202', 'Basis Data'),
    ('MK-004', 'IF203', 'Pemrograman Web'),
    ('MK-005', 'IF301', 'Jaringan Komputer'),
    ('MK-006', 'IF302', 'Sistem Operasi'),
    ('MK-007', 'IF303', 'Pemrograman Aplikasi Mobile'),
    ('MK-008', 'IF304', 'Rekayasa Perangkat Lunak');

  -- 2. Akun untuk 3 Admin, 15 Asisten, dan 5 Instruktur (23 akun)
  INSERT IGNORE INTO akun (uname, pass) VALUES
    -- 3 Admin
    ('adm.hendri', v_hash_default),
    ('adm.ratna', v_hash_default),
    ('adm.taufik', v_hash_default),
    -- 15 Asisten
    ('rizky.pratama', v_hash_default),
    ('nadia.putri', v_hash_default),
    ('fajar.nugroho', v_hash_default),
    ('siti.rahma', v_hash_default),
    ('dimas.saputra', v_hash_default),
    ('aulia.azzahra', v_hash_default),
    ('bagas.wijaya', v_hash_default),
    ('intan.permata', v_hash_default),
    ('rehan.hidayat', v_hash_default),
    ('salma.hanifah', v_hash_default),
    ('ilham.maulana', v_hash_default),
    ('dewi.lestari', v_hash_default),
    ('farhan.akbar', v_hash_default),
    ('tiara.kusuma', v_hash_default),
    ('yusuf.hakim', v_hash_default),
    -- 5 Instruktur
    ('ins.budi', v_hash_default),
    ('ins.rina', v_hash_default),
    ('ins.agus', v_hash_default),
    ('ins.maya', v_hash_default),
    ('ins.hendra', v_hash_default);

  -- 3. Profil 3 Admin (peran = 'Admin', bukan Super Admin)
  INSERT IGNORE INTO admin (uname, nama_admin, no_tlpn, alamat, peran) VALUES
    ('adm.hendri', 'Hendri Kurniawan', '081227100101', 'Jl. Brawijaya No. 12, Kasihan, Bantul', 'Admin'),
    ('adm.ratna', 'Ratna Sari Dewi', '081227100102', 'Jl. Ringroad Barat No. 45, Gamping, Sleman', 'Admin'),
    ('adm.taufik', 'Taufik Hidayatullah', '081227100103', 'Jl. Wates KM 5, Ambarketawang, Sleman', 'Admin');

  -- 4. Profil 15 Asisten Dosen & 5 Instruktur Laboratorium
  INSERT IGNORE INTO asisten (uname, nama, id_tele, peran, status) VALUES
    ('rizky.pratama', 'Rizky Pratama', '@rizky_pratama', 'Asisten Dosen', 'Aktif'),
    ('nadia.putri', 'Nadia Putri Utami', '@nadia_putri', 'Asisten Dosen', 'Aktif'),
    ('fajar.nugroho', 'Fajar Nugroho', '@fajar_nugroho', 'Asisten Dosen', 'Aktif'),
    ('siti.rahma', 'Siti Rahmawati', '@siti_rahmawati', 'Asisten Dosen', 'Aktif'),
    ('dimas.saputra', 'Dimas Adi Saputra', '@dimas_saputra', 'Asisten Dosen', 'Aktif'),
    ('aulia.azzahra', 'Aulia Azzahra', '@aulia_azzahra', 'Asisten Dosen', 'Aktif'),
    ('bagas.wijaya', 'Bagas Dwi Wijaya', '@bagas_wijaya', 'Asisten Dosen', 'Aktif'),
    ('intan.permata', 'Intan Permata Sari', '@intan_permata', 'Asisten Dosen', 'Aktif'),
    ('rehan.hidayat', 'Rehan Nur Hidayat', '@rehan_hidayat', 'Asisten Dosen', 'Aktif'),
    ('salma.hanifah', 'Salma Nur Hanifah', '@salma_hanifah', 'Asisten Dosen', 'Aktif'),
    ('ilham.maulana', 'Ilham Maulana', '@ilham_maulana', 'Asisten Dosen', 'Aktif'),
    ('dewi.lestari', 'Dewi Lestari', '@dewi_lestari', 'Asisten Dosen', 'Aktif'),
    ('farhan.akbar', 'Farhan Akbar', '@farhan_akbar', 'Asisten Dosen', 'Aktif'),
    ('tiara.kusuma', 'Tiara Kusuma Wardani', '@tiara_kusuma', 'Asisten Dosen', 'Aktif'),
    ('yusuf.hakim', 'Yusuf Abdul Hakim', '@yusuf_hakim', 'Asisten Dosen', 'Aktif'),
    ('ins.budi', 'Budi Santoso', '@budi_santoso_lab', 'Instruktur', 'Aktif'),
    ('ins.rina', 'Rina Oktaviani', '@rina_oktaviani', 'Instruktur', 'Aktif'),
    ('ins.agus', 'Agus Setiawan', '@agus_setiawan_lab', 'Instruktur', 'Aktif'),
    ('ins.maya', 'Maya Puspitasari', '@maya_puspita', 'Instruktur', 'Aktif'),
    ('ins.hendra', 'Hendra Wijaya', '@hendra_wijaya_lab', 'Instruktur', 'Aktif');

  -- 5. Penugasan Hari Mengajar (Senin s.d. Sabtu)
  INSERT IGNORE INTO penugasan_hari (penugasan_id, uname, matakuliah_id, periode_id, hari) VALUES
    -- Asisten Dosen
    ('PH-001', 'rizky.pratama', 'MK-001', 'PR-001', 'Senin'),
    ('PH-002', 'rizky.pratama', 'MK-002', 'PR-001', 'Rabu'),
    ('PH-003', 'rizky.pratama', 'MK-003', 'PR-001', 'Jumat'),
    ('PH-004', 'nadia.putri', 'MK-001', 'PR-001', 'Senin'),
    ('PH-005', 'nadia.putri', 'MK-004', 'PR-001', 'Kamis'),
    ('PH-006', 'fajar.nugroho', 'MK-002', 'PR-001', 'Selasa'),
    ('PH-007', 'fajar.nugroho', 'MK-005', 'PR-001', 'Kamis'),
    ('PH-008', 'fajar.nugroho', 'MK-006', 'PR-001', 'Sabtu'),
    ('PH-009', 'siti.rahma', 'MK-003', 'PR-001', 'Senin'),
    ('PH-010', 'siti.rahma', 'MK-004', 'PR-001', 'Selasa'),
    ('PH-011', 'dimas.saputra', 'MK-005', 'PR-001', 'Selasa'),
    ('PH-012', 'dimas.saputra', 'MK-007', 'PR-001', 'Jumat'),
    ('PH-013', 'aulia.azzahra', 'MK-006', 'PR-001', 'Rabu'),
    ('PH-014', 'aulia.azzahra', 'MK-008', 'PR-001', 'Jumat'),
    ('PH-015', 'bagas.wijaya', 'MK-007', 'PR-001', 'Rabu'),
    ('PH-016', 'bagas.wijaya', 'MK-001', 'PR-001', 'Sabtu'),
    ('PH-017', 'intan.permata', 'MK-008', 'PR-001', 'Senin'),
    ('PH-018', 'intan.permata', 'MK-002', 'PR-001', 'Kamis'),
    ('PH-019', 'intan.permata', 'MK-003', 'PR-001', 'Sabtu'),
    ('PH-020', 'rehan.hidayat', 'MK-001', 'PR-001', 'Selasa'),
    ('PH-021', 'rehan.hidayat', 'MK-004', 'PR-001', 'Rabu'),
    ('PH-022', 'salma.hanifah', 'MK-003', 'PR-001', 'Kamis'),
    ('PH-023', 'salma.hanifah', 'MK-005', 'PR-001', 'Jumat'),
    ('PH-024', 'ilham.maulana', 'MK-004', 'PR-001', 'Senin'),
    ('PH-025', 'ilham.maulana', 'MK-006', 'PR-001', 'Jumat'),
    ('PH-026', 'dewi.lestari', 'MK-007', 'PR-001', 'Selasa'),
    ('PH-027', 'dewi.lestari', 'MK-008', 'PR-001', 'Sabtu'),
    ('PH-028', 'farhan.akbar', 'MK-005', 'PR-001', 'Rabu'),
    ('PH-029', 'farhan.akbar', 'MK-001', 'PR-001', 'Kamis'),
    ('PH-030', 'tiara.kusuma', 'MK-006', 'PR-001', 'Kamis'),
    ('PH-031', 'tiara.kusuma', 'MK-002', 'PR-001', 'Sabtu'),
    ('PH-032', 'yusuf.hakim', 'MK-005', 'PR-001', 'Senin'),
    ('PH-033', 'yusuf.hakim', 'MK-008', 'PR-001', 'Selasa'),
    ('PH-034', 'yusuf.hakim', 'MK-001', 'PR-001', 'Jumat'),
    -- Instruktur
    ('PH-035', 'ins.budi', 'MK-002', 'PR-001', 'Senin'),
    ('PH-036', 'ins.budi', 'MK-003', 'PR-001', 'Rabu'),
    ('PH-037', 'ins.budi', 'MK-004', 'PR-001', 'Jumat'),
    ('PH-038', 'ins.rina', 'MK-003', 'PR-001', 'Selasa'),
    ('PH-039', 'ins.rina', 'MK-007', 'PR-001', 'Kamis'),
    ('PH-040', 'ins.agus', 'MK-006', 'PR-001', 'Senin'),
    ('PH-041', 'ins.agus', 'MK-008', 'PR-001', 'Kamis'),
    ('PH-042', 'ins.agus', 'MK-004', 'PR-001', 'Sabtu'),
    ('PH-043', 'ins.maya', 'MK-006', 'PR-001', 'Selasa'),
    ('PH-044', 'ins.maya', 'MK-008', 'PR-001', 'Rabu'),
    ('PH-045', 'ins.maya', 'MK-002', 'PR-001', 'Jumat'),
    ('PH-046', 'ins.hendra', 'MK-001', 'PR-001', 'Rabu'),
    ('PH-047', 'ins.hendra', 'MK-005', 'PR-001', 'Sabtu');

  -- 7. Token Perangkat FCM Dummy (untuk uji v_target_broadcast_hari_ini)
  INSERT IGNORE INTO perangkat (uname, fcm_token) VALUES
    ('rizky.pratama', 'fcm_mky_rizky_pratama_01_token_valid_2026'),
    ('nadia.putri', 'fcm_mky_nadia_putri_02_token_valid_2026'),
    ('fajar.nugroho', 'fcm_mky_fajar_nugroho_03_token_valid_2026'),
    ('siti.rahma', 'fcm_mky_siti_rahma_04_token_valid_2026'),
    ('dimas.saputra', 'fcm_mky_dimas_saputra_05_token_valid_2026'),
    ('aulia.azzahra', 'fcm_mky_aulia_azzahra_06_token_valid_2026'),
    ('bagas.wijaya', 'fcm_mky_bagas_wijaya_07_token_valid_2026'),
    ('intan.permata', 'fcm_mky_intan_permata_08_token_valid_2026'),
    ('rehan.hidayat', 'fcm_mky_rehan_hidayat_09_token_valid_2026'),
    ('salma.hanifah', 'fcm_mky_salma_hanifah_10_token_valid_2026'),
    ('ilham.maulana', 'fcm_mky_ilham_maulana_11_token_valid_2026'),
    ('dewi.lestari', 'fcm_mky_dewi_lestari_12_token_valid_2026'),
    ('farhan.akbar', 'fcm_mky_farhan_akbar_13_token_valid_2026'),
    ('tiara.kusuma', 'fcm_mky_tiara_kusuma_14_token_valid_2026'),
    ('yusuf.hakim', 'fcm_mky_yusuf_hakim_15_token_valid_2026'),
    ('ins.budi', 'fcm_mky_ins_budi_16_token_valid_2026'),
    ('ins.rina', 'fcm_mky_ins_rina_17_token_valid_2026'),
    ('ins.agus', 'fcm_mky_ins_agus_18_token_valid_2026'),
    ('ins.maya', 'fcm_mky_ins_maya_19_token_valid_2026'),
    ('ins.hendra', 'fcm_mky_ins_hendra_20_token_valid_2026');

  -- 8. Sampel Pengambilan Hari Ini (maksimal 2 orang berjadwal hari ini, jika bukan Minggu dan tabel masih kosong)
  SELECT COUNT(*) INTO v_jumlah_pengambilan FROM pengambilan_harian;

  IF v_jumlah_pengambilan = 0 AND v_hari_wib <> 'Minggu' THEN
    INSERT INTO pengambilan_harian (pengambilan_id, uname, periode_id, tanggal)
    SELECT
      CONCAT('PG-', LPAD(ROW_NUMBER() OVER (ORDER BY u.uname ASC), 3, '0')),
      u.uname,
      'PR-001',
      v_tgl_wib
    FROM (
      SELECT DISTINCT ph.uname
      FROM penugasan_hari ph
      WHERE ph.periode_id = 'PR-001'
        AND ph.hari = (v_hari_wib COLLATE utf8mb4_unicode_ci)
      ORDER BY ph.uname ASC
      LIMIT 2
    ) u;
  END IF;

  -- 9. Log Broadcast Acak Selama 2 Bulan Terakhir (Senin-Sabtu, 11:00-15:59 WIB)
  SELECT COUNT(*) INTO v_jumlah_log FROM log_broadcast;
  SELECT COUNT(*) INTO v_total_penerima FROM v_penerima;

  IF v_jumlah_log = 0 AND v_total_penerima > 0 THEN
    INSERT INTO log_broadcast (uname, waktu_kirim, keterangan)
    WITH RECURSIVE
      deret AS (
        SELECT 1 AS n
        UNION ALL
        SELECT n + 1 FROM deret WHERE n < 120
      ),
      daftar_penerima AS (
        SELECT
          uname,
          ROW_NUMBER() OVER (ORDER BY uname ASC) AS urut
        FROM v_penerima
      ),
      kandidat AS (
        SELECT
          dp.uname,
          DATE_ADD(
            DATE_SUB(v_tgl_wib, INTERVAL (1 + FLOOR(RAND() * 59)) DAY),
            INTERVAL (11 * 3600 + FLOOR(RAND() * (5 * 3600))) SECOND
          ) AS waktu_kirim,
          CASE FLOOR(RAND() * 3)
            WHEN 0 THEN 'Makan siang sudah tersedia'
            WHEN 1 THEN 'Pengingat berkala makan siang'
            ELSE 'Pengingat makan siang sebelum QR kedaluwarsa'
          END AS keterangan
        FROM deret d
        JOIN daftar_penerima dp
          ON dp.urut = ((d.n - 1) % v_total_penerima) + 1
      )
    SELECT
      k.uname,
      k.waktu_kirim,
      k.keterangan
    FROM kandidat k
    WHERE DAYOFWEEK(k.waktu_kirim) <> 1;
  END IF;

  COMMIT;
END$$

DELIMITER ;

CALL sp_seed_data_dummy();
DROP PROCEDURE IF EXISTS sp_seed_data_dummy;
