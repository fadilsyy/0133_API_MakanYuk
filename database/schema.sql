SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET SESSION sql_mode = 'STRICT_TRANS_TABLES,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

CREATE DATABASE IF NOT EXISTS makanyuk
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE makanyuk;

-- ============================================================================
-- 7 Tabel Utama & Pendukung (Final ERD-Revisi)
-- Catatan anti-error #1901: kolom FK anak dengan ON UPDATE CASCADE tidak diberi
-- CHECK constraint tersendiri; validasi format ditegakkan di PK tabel induk.
-- ============================================================================

CREATE TABLE IF NOT EXISTS person (
  person_id CHAR(6) NOT NULL,
  uname VARCHAR(15) NOT NULL,
  pass VARCHAR(255) NOT NULL,
  nama VARCHAR(50) NOT NULL,
  jenis_personel ENUM('Super Admin', 'Admin', 'Asisten Dosen', 'Instruktur') NOT NULL,
  no_tlpn VARCHAR(15) NULL,
  alamat VARCHAR(255) NULL,
  id_tele VARCHAR(20) NULL,
  status ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
  PRIMARY KEY (person_id),
  UNIQUE KEY uq_person_uname (uname),
  UNIQUE KEY uq_person_no_tlpn (no_tlpn),
  UNIQUE KEY uq_person_id_tele (id_tele),
  INDEX idx_person_jenis_status (jenis_personel, status),
  CONSTRAINT chk_person_id CHECK (
    person_id = TRIM(person_id)
    AND CHAR_LENGTH(person_id) = 6
    AND person_id REGEXP '^PS-[0-9]{3}$'
  ),
  CONSTRAINT chk_person_uname CHECK (
    uname = TRIM(uname)
    AND CHAR_LENGTH(uname) BETWEEN 3 AND 15
    AND uname REGEXP '^[A-Za-z0-9._-]+$'
    AND uname NOT REGEXP '--|\\.\\.'
  ),
  CONSTRAINT chk_person_pass_bcrypt CHECK (
    CHAR_LENGTH(pass) = 60
    AND pass REGEXP '^\\$2[aby]\\$(1[0-9]|2[0-9]|3[01])\\$[./A-Za-z0-9]{53}$'
  ),
  CONSTRAINT chk_person_nama CHECK (
    nama = TRIM(nama)
    AND CHAR_LENGTH(nama) BETWEEN 2 AND 50
    AND nama REGEXP '^[[:alpha:]][[:alnum:] .,-]{1,49}$'
    AND nama NOT REGEXP '--'
  ),
  CONSTRAINT chk_person_no_tlpn CHECK (
    no_tlpn IS NULL
    OR (
      no_tlpn = TRIM(no_tlpn)
      AND CHAR_LENGTH(no_tlpn) BETWEEN 10 AND 15
      AND no_tlpn REGEXP '^(\\+62|62|0)[0-9]{8,14}$'
    )
  ),
  CONSTRAINT chk_person_alamat CHECK (
    alamat IS NULL
    OR (
      alamat = TRIM(alamat)
      AND CHAR_LENGTH(alamat) BETWEEN 5 AND 255
      AND alamat REGEXP '^[[:alnum:]][[:alnum:] .,/()#-]{4,254}$'
      AND alamat NOT REGEXP '--|/\\*|\\*/'
    )
  ),
  CONSTRAINT chk_person_id_tele CHECK (
    id_tele IS NULL
    OR (
      id_tele = TRIM(id_tele)
      AND CHAR_LENGTH(id_tele) BETWEEN 5 AND 20
      AND id_tele REGEXP '^([0-9]{5,20}|@?[A-Za-z][A-Za-z0-9_]{4,19})$'
    )
  ),
  CONSTRAINT chk_person_jenis CHECK (
    jenis_personel IN ('Super Admin', 'Admin', 'Asisten Dosen', 'Instruktur')
  ),
  CONSTRAINT chk_person_status CHECK (status IN ('Aktif', 'Nonaktif')),
  CONSTRAINT chk_person_atribut_peran CHECK (
    (
      jenis_personel IN ('Super Admin', 'Admin')
      AND no_tlpn IS NOT NULL
      AND alamat IS NOT NULL
      AND id_tele IS NULL
    )
    OR (
      jenis_personel IN ('Asisten Dosen', 'Instruktur')
      AND id_tele IS NOT NULL
      AND no_tlpn IS NULL
      AND alamat IS NULL
    )
  )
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
  kode_mk VARCHAR(15) NOT NULL,
  nama_matakuliah VARCHAR(100) NOT NULL,
  PRIMARY KEY (kode_mk),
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

CREATE TABLE IF NOT EXISTS penugasan (
  penugasan_id CHAR(6) NOT NULL,
  person_id CHAR(6) NOT NULL,
  kode_mk VARCHAR(15) NOT NULL,
  periode_id CHAR(6) NOT NULL,
  hari ENUM('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (penugasan_id),
  UNIQUE KEY uq_penugasan_person_mk_hari_periode (person_id, kode_mk, hari, periode_id),
  INDEX idx_penugasan_periode_hari (periode_id, hari),
  INDEX idx_penugasan_kode_mk (kode_mk),
  INDEX idx_penugasan_created_at (created_at),
  CONSTRAINT fk_penugasan_person FOREIGN KEY (person_id) REFERENCES person(person_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_penugasan_matakuliah FOREIGN KEY (kode_mk) REFERENCES matakuliah(kode_mk) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_penugasan_periode FOREIGN KEY (periode_id) REFERENCES periode_akademik(periode_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_penugasan_id CHECK (
    penugasan_id = TRIM(penugasan_id)
    AND CHAR_LENGTH(penugasan_id) = 6
    AND penugasan_id REGEXP '^PN-[0-9]{3}$'
  ),
  CONSTRAINT chk_penugasan_hari CHECK (hari IN ('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu')),
  CONSTRAINT chk_penugasan_created_at CHECK (
    created_at BETWEEN '2024-01-01 00:00:00' AND '2100-12-31 23:59:59'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pengambilan_harian (
  pengambilan_id CHAR(6) NOT NULL,
  person_id CHAR(6) NOT NULL,
  periode_id CHAR(6) NOT NULL,
  tanggal DATE NOT NULL,
  waktu_ambil TIME NOT NULL,
  PRIMARY KEY (pengambilan_id),
  UNIQUE KEY uq_pengambilan_person_tanggal (person_id, tanggal),
  INDEX idx_pengambilan_harian_tanggal (tanggal),
  INDEX idx_pengambilan_harian_periode (periode_id),
  CONSTRAINT fk_pengambilan_person FOREIGN KEY (person_id) REFERENCES person(person_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_pengambilan_periode FOREIGN KEY (periode_id) REFERENCES periode_akademik(periode_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_pengambilan_id CHECK (
    pengambilan_id = TRIM(pengambilan_id)
    AND CHAR_LENGTH(pengambilan_id) = 6
    AND pengambilan_id REGEXP '^PG-[0-9]{3}$'
  ),
  CONSTRAINT chk_pengambilan_tanggal CHECK (
    tanggal BETWEEN '2024-01-01' AND '2100-12-31'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS perangkat (
  fcm_token VARCHAR(255) NOT NULL,
  person_id CHAR(6) NOT NULL,
  PRIMARY KEY (fcm_token),
  INDEX idx_perangkat_person (person_id),
  CONSTRAINT fk_perangkat_person FOREIGN KEY (person_id) REFERENCES person(person_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_perangkat_fcm_token CHECK (
    fcm_token = TRIM(fcm_token)
    AND CHAR_LENGTH(fcm_token) BETWEEN 20 AND 255
    AND fcm_token REGEXP '^[A-Za-z0-9:_-]+$'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS log_broadcast (
  id_log INT UNSIGNED NOT NULL AUTO_INCREMENT,
  person_id CHAR(6) NOT NULL,
  waktu_kirim DATETIME NOT NULL,
  keterangan VARCHAR(255) NULL,
  PRIMARY KEY (id_log),
  INDEX idx_log_broadcast_waktu_kirim (waktu_kirim),
  INDEX idx_log_broadcast_person (person_id),
  CONSTRAINT fk_log_broadcast_person FOREIGN KEY (person_id) REFERENCES person(person_id) ON DELETE RESTRICT ON UPDATE CASCADE,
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
-- Triggers (Proteksi Super Admin Tunggal, Anti-Duplikasi, Retensi 12 Bulan)
-- ============================================================================

DELIMITER $$

DROP TRIGGER IF EXISTS trg_person_bi_keamanan$$
CREATE TRIGGER trg_person_bi_keamanan
BEFORE INSERT ON person
FOR EACH ROW
BEGIN
  IF NEW.jenis_personel = 'Super Admin'
     AND EXISTS (SELECT 1 FROM person WHERE jenis_personel = 'Super Admin') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hanya boleh ada satu akun Super Admin';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_person_bu_keamanan$$
CREATE TRIGGER trg_person_bu_keamanan
BEFORE UPDATE ON person
FOR EACH ROW
BEGIN
  IF OLD.jenis_personel = 'Super Admin' AND NEW.jenis_personel <> 'Super Admin' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Peran Super Admin tidak boleh diturunkan';
  END IF;
  IF OLD.jenis_personel = 'Super Admin' AND NEW.status <> 'Aktif' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun Super Admin tidak boleh dinonaktifkan';
  END IF;
  IF OLD.jenis_personel <> 'Super Admin' AND NEW.jenis_personel = 'Super Admin'
     AND EXISTS (
       SELECT 1 FROM person
       WHERE jenis_personel = 'Super Admin' AND person_id <> OLD.person_id
     ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Eskalasi ditolak: sudah ada akun Super Admin';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_person_bd_keamanan$$
CREATE TRIGGER trg_person_bd_keamanan
BEFORE DELETE ON person
FOR EACH ROW
BEGIN
  IF OLD.jenis_personel = 'Super Admin' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun Super Admin tidak boleh dihapus';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_penugasan_bi_keamanan$$
CREATE TRIGGER trg_penugasan_bi_keamanan
BEFORE INSERT ON penugasan
FOR EACH ROW
BEGIN
  DECLARE v_jenis ENUM('Super Admin', 'Admin', 'Asisten Dosen', 'Instruktur') DEFAULT NULL;
  DECLARE v_status ENUM('Aktif', 'Nonaktif') DEFAULT NULL;

  SELECT jenis_personel, status INTO v_jenis, v_status
  FROM person
  WHERE person_id = NEW.person_id
  LIMIT 1;

  IF v_jenis IS NULL OR v_jenis NOT IN ('Asisten Dosen', 'Instruktur') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Penugasan hanya untuk Asisten Dosen atau Instruktur terdaftar';
  END IF;
  IF v_status <> 'Aktif' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun Asisten Dosen atau Instruktur tidak aktif';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM matakuliah WHERE kode_mk = NEW.kode_mk) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'kode_mk tidak ditemukan di tabel matakuliah';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM periode_akademik WHERE periode_id = NEW.periode_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'periode_id tidak ditemukan di tabel periode_akademik';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM penugasan
    WHERE person_id = NEW.person_id
      AND kode_mk = NEW.kode_mk
      AND hari = NEW.hari
      AND periode_id = NEW.periode_id
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Duplikasi hari mengajar untuk mata kuliah dan periode ini tidak diperbolehkan';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_penugasan_bu_keamanan$$
CREATE TRIGGER trg_penugasan_bu_keamanan
BEFORE UPDATE ON penugasan
FOR EACH ROW
BEGIN
  IF NEW.penugasan_id <> OLD.penugasan_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'penugasan_id pada penugasan tidak boleh diubah';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM person
    WHERE person_id = NEW.person_id
      AND jenis_personel IN ('Asisten Dosen', 'Instruktur')
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Penugasan hanya untuk Asisten Dosen atau Instruktur terdaftar';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM matakuliah WHERE kode_mk = NEW.kode_mk) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'kode_mk tidak ditemukan di tabel matakuliah';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM periode_akademik WHERE periode_id = NEW.periode_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'periode_id tidak ditemukan di tabel periode_akademik';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM penugasan
    WHERE person_id = NEW.person_id
      AND kode_mk = NEW.kode_mk
      AND hari = NEW.hari
      AND periode_id = NEW.periode_id
      AND penugasan_id <> OLD.penugasan_id
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Duplikasi hari mengajar untuk mata kuliah dan periode ini tidak diperbolehkan';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_penugasan_bd_retensi$$
CREATE TRIGGER trg_penugasan_bd_retensi
BEFORE DELETE ON penugasan
FOR EACH ROW
BEGIN
  IF OLD.created_at > DATE_SUB(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 HOUR), INTERVAL 12 MONTH)
     AND (
       EXISTS (
         SELECT 1 FROM pengambilan_harian
         WHERE person_id = OLD.person_id AND periode_id = OLD.periode_id
       )
       OR EXISTS (
         SELECT 1 FROM log_broadcast
         WHERE person_id = OLD.person_id
       )
     ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jadwal yang sudah memiliki transaksi kurang dari 12 bulan tidak dapat dihapus';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_pengambilan_bi_keamanan$$
CREATE TRIGGER trg_pengambilan_bi_keamanan
BEFORE INSERT ON pengambilan_harian
FOR EACH ROW
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM person
    WHERE person_id = NEW.person_id
      AND jenis_personel IN ('Asisten Dosen', 'Instruktur')
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengambilan hanya untuk Asisten Dosen atau Instruktur terdaftar';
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
  IF NOT EXISTS (
    SELECT 1 FROM person
    WHERE person_id = NEW.person_id
      AND jenis_personel IN ('Asisten Dosen', 'Instruktur')
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pengambilan hanya untuk Asisten Dosen atau Instruktur terdaftar';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM periode_akademik WHERE periode_id = NEW.periode_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'periode_id tidak ditemukan di tabel periode_akademik';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_pengambilan_bd_retensi$$
CREATE TRIGGER trg_pengambilan_bd_retensi
BEFORE DELETE ON pengambilan_harian
FOR EACH ROW
BEGIN
  IF CAST(OLD.tanggal AS DATETIME) > DATE_SUB(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 HOUR), INTERVAL 12 MONTH) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data pengambilan makan berusia kurang dari 12 bulan tidak dapat dihapus';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_perangkat_bi_keamanan$$
CREATE TRIGGER trg_perangkat_bi_keamanan
BEFORE INSERT ON perangkat
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM person WHERE person_id = NEW.person_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pemilik perangkat harus terdaftar di tabel person';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_perangkat_bu_keamanan$$
CREATE TRIGGER trg_perangkat_bu_keamanan
BEFORE UPDATE ON perangkat
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM person WHERE person_id = NEW.person_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pemilik perangkat harus terdaftar di tabel person';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_log_bi_keamanan$$
CREATE TRIGGER trg_log_bi_keamanan
BEFORE INSERT ON log_broadcast
FOR EACH ROW
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM person
    WHERE person_id = NEW.person_id
      AND jenis_personel IN ('Asisten Dosen', 'Instruktur')
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Penerima log broadcast harus Asisten Dosen atau Instruktur terdaftar';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_log_bu_keamanan$$
CREATE TRIGGER trg_log_bu_keamanan
BEFORE UPDATE ON log_broadcast
FOR EACH ROW
BEGIN
  IF NEW.person_id <> OLD.person_id OR NEW.waktu_kirim <> OLD.waktu_kirim THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hanya kolom keterangan log_broadcast yang boleh diubah';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_log_bd_retensi$$
CREATE TRIGGER trg_log_bd_retensi
BEFORE DELETE ON log_broadcast
FOR EACH ROW
BEGIN
  IF OLD.waktu_kirim > DATE_SUB(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 HOUR), INTERVAL 12 MONTH) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data log broadcast berusia kurang dari 12 bulan tidak dapat dihapus';
  END IF;
END$$

-- ============================================================================
-- Stored Functions (WIB UTC+7 eksplisit)
-- ============================================================================

DROP FUNCTION IF EXISTS fn_waktu_wib$$
CREATE FUNCTION fn_waktu_wib()
RETURNS DATETIME
NOT DETERMINISTIC
NO SQL
BEGIN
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

  SELECT CONVERT(jenis_personel USING utf8mb4) COLLATE utf8mb4_unicode_ci INTO v_peran
  FROM person
  WHERE uname = p_uname
  LIMIT 1;

  RETURN v_peran;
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
CREATE FUNCTION fn_punya_jadwal_hari(p_person_id CHAR(6), p_hari VARCHAR(6))
RETURNS TINYINT(1)
READS SQL DATA
BEGIN
  IF EXISTS (
    SELECT 1
    FROM penugasan pn
    JOIN person p ON p.person_id = pn.person_id
    WHERE pn.person_id = p_person_id
      AND pn.hari = p_hari
      AND pn.periode_id = fn_periode_aktif()
      AND p.status = 'Aktif'
  ) THEN
    RETURN 1;
  END IF;

  RETURN 0;
END$$

DROP FUNCTION IF EXISTS fn_sudah_ambil$$
CREATE FUNCTION fn_sudah_ambil(p_person_id CHAR(6), p_tanggal DATE)
RETURNS TINYINT(1)
READS SQL DATA
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pengambilan_harian pg
    WHERE pg.person_id = p_person_id
      AND pg.tanggal = p_tanggal
  ) THEN
    RETURN 1;
  END IF;

  RETURN 0;
END$$

DROP FUNCTION IF EXISTS fn_boleh_hapus_transaksi$$
CREATE FUNCTION fn_boleh_hapus_transaksi(p_waktu DATETIME)
RETURNS TINYINT(1)
NOT DETERMINISTIC
NO SQL
BEGIN
  IF p_waktu <= DATE_SUB(fn_waktu_wib(), INTERVAL 12 MONTH) THEN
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
  RETURN fn_boleh_hapus_transaksi(p_waktu_kirim);
END$$

DELIMITER ;

-- ============================================================================
-- Views (tanpa kolom person.pass)
-- ============================================================================

CREATE OR REPLACE VIEW v_penerima AS
SELECT
  person_id,
  uname,
  nama,
  id_tele,
  jenis_personel AS jenis,
  status
FROM person
WHERE jenis_personel IN ('Asisten Dosen', 'Instruktur');

CREATE OR REPLACE VIEW v_jadwal_mengajar AS
SELECT
  pn.penugasan_id,
  pn.person_id,
  p.uname,
  p.nama,
  p.jenis,
  p.status,
  pn.kode_mk,
  mk.nama_matakuliah,
  pn.hari,
  pn.periode_id,
  pa.semester,
  pa.tahun_ajaran,
  pn.created_at
FROM penugasan pn
JOIN v_penerima p ON p.person_id = pn.person_id
JOIN matakuliah mk ON mk.kode_mk = pn.kode_mk
JOIN periode_akademik pa ON pa.periode_id = pn.periode_id;

CREATE OR REPLACE VIEW v_penugasan_pengambilan AS
SELECT
  pn.penugasan_id,
  pn.person_id,
  p.uname,
  p.nama,
  p.jenis,
  p.status,
  pn.kode_mk,
  mk.nama_matakuliah,
  pn.hari,
  pn.periode_id,
  pa.semester,
  pa.tahun_ajaran,
  pn.created_at,
  pg.pengambilan_id,
  pg.tanggal AS tanggal_pengambilan,
  pg.waktu_ambil
FROM penugasan pn
JOIN v_penerima p ON p.person_id = pn.person_id
JOIN matakuliah mk ON mk.kode_mk = pn.kode_mk
JOIN periode_akademik pa ON pa.periode_id = pn.periode_id
LEFT JOIN pengambilan_harian pg
  ON pg.person_id = pn.person_id
 AND pg.periode_id = pn.periode_id;

CREATE OR REPLACE VIEW v_jumlah_makan_per_hari AS
SELECT
  pn.hari,
  pn.periode_id,
  pa.semester,
  pa.tahun_ajaran,
  CAST(COUNT(DISTINCT pn.person_id) AS UNSIGNED) AS jumlah_makan_siang
FROM penugasan pn
JOIN person p ON p.person_id = pn.person_id
JOIN periode_akademik pa ON pa.periode_id = pn.periode_id
WHERE p.status = 'Aktif'
GROUP BY pn.hari, pn.periode_id, pa.semester, pa.tahun_ajaran;

CREATE OR REPLACE VIEW v_target_broadcast_hari_ini AS
SELECT DISTINCT
  jm.person_id,
  jm.uname,
  jm.nama,
  jm.jenis,
  jm.hari,
  jm.periode_id,
  pr.fcm_token
FROM v_jadwal_mengajar jm
LEFT JOIN pengambilan_harian pg
  ON pg.person_id = jm.person_id
 AND pg.tanggal = CAST(fn_waktu_wib() AS DATE)
LEFT JOIN perangkat pr
  ON pr.person_id = jm.person_id
WHERE jm.periode_id = (fn_periode_aktif() COLLATE utf8mb4_unicode_ci)
  AND jm.hari = (fn_nama_hari_wib(CAST(fn_waktu_wib() AS DATE)) COLLATE utf8mb4_unicode_ci)
  AND jm.status = 'Aktif'
  AND pg.pengambilan_id IS NULL;

CREATE OR REPLACE VIEW v_log_broadcast_detail AS
SELECT
  lb.id_log,
  lb.person_id,
  p.uname,
  p.nama,
  p.jenis_personel AS jenis,
  lb.waktu_kirim,
  CAST(lb.waktu_kirim AS DATE) AS tanggal_kirim,
  fn_nama_hari_wib(CAST(lb.waktu_kirim AS DATE)) AS hari_kirim,
  lb.keterangan
FROM log_broadcast lb
JOIN person p ON p.person_id = lb.person_id;

-- ============================================================================
-- Stored Procedures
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
  DECLARE v_nomor_baru INT UNSIGNED DEFAULT 1;
  DECLARE v_person_id CHAR(6) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT COALESCE(MAX(CAST(SUBSTRING(person_id, 4) AS UNSIGNED)), 0) + 1
  INTO v_nomor_baru
  FROM person
  FOR UPDATE;

  IF v_nomor_baru > 999 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kapasitas person_id sudah penuh';
  END IF;

  SET v_person_id = CONCAT('PS-', LPAD(v_nomor_baru, 3, '0'));

  INSERT INTO person (person_id, uname, pass, nama, jenis_personel, no_tlpn, alamat, id_tele, status)
  VALUES (v_person_id, p_uname, p_pass_hash, p_nama_admin, 'Admin', p_no_tlpn, p_alamat, NULL, 'Aktif');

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
  DECLARE v_nomor_baru INT UNSIGNED DEFAULT 1;
  DECLARE v_person_id CHAR(6) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  IF p_jenis NOT IN ('Asisten Dosen', 'Instruktur') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jenis harus bernilai Asisten Dosen atau Instruktur';
  END IF;

  START TRANSACTION;

  SELECT COALESCE(MAX(CAST(SUBSTRING(person_id, 4) AS UNSIGNED)), 0) + 1
  INTO v_nomor_baru
  FROM person
  FOR UPDATE;

  IF v_nomor_baru > 999 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kapasitas person_id sudah penuh';
  END IF;

  SET v_person_id = CONCAT('PS-', LPAD(v_nomor_baru, 3, '0'));

  INSERT INTO person (person_id, uname, pass, nama, jenis_personel, no_tlpn, alamat, id_tele, status)
  VALUES (v_person_id, p_uname, p_pass_hash, p_nama, p_jenis, NULL, NULL, p_id_tele, 'Aktif');

  COMMIT;
END$$

DROP PROCEDURE IF EXISTS sp_hapus_akun_admin$$
CREATE PROCEDURE sp_hapus_akun_admin(
  IN p_uname VARCHAR(15)
)
BEGIN
  DECLARE v_person_id CHAR(6) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SELECT person_id INTO v_person_id
  FROM person
  WHERE uname = p_uname AND jenis_personel = 'Admin'
  LIMIT 1;

  IF v_person_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data Admin tidak ditemukan';
  END IF;

  IF EXISTS (
    SELECT 1 FROM log_broadcast
    WHERE person_id = v_person_id AND fn_boleh_hapus_transaksi(waktu_kirim) = 0
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun masih memiliki data transaksi berusia kurang dari 12 bulan dan tidak dapat dihapus';
  END IF;

  START TRANSACTION;

  DELETE FROM perangkat WHERE person_id = v_person_id;
  DELETE FROM log_broadcast WHERE person_id = v_person_id;
  DELETE FROM person WHERE person_id = v_person_id;

  COMMIT;
END$$

DROP PROCEDURE IF EXISTS sp_hapus_akun_penerima$$
CREATE PROCEDURE sp_hapus_akun_penerima(
  IN p_uname VARCHAR(15)
)
BEGIN
  DECLARE v_person_id CHAR(6) DEFAULT NULL;
  DECLARE v_jumlah_semester INT DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SELECT person_id INTO v_person_id
  FROM person
  WHERE uname = p_uname AND jenis_personel IN ('Asisten Dosen', 'Instruktur')
  LIMIT 1;

  IF v_person_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data Asisten Dosen atau Instruktur tidak ditemukan';
  END IF;

  SELECT COUNT(DISTINCT periode_id) INTO v_jumlah_semester
  FROM penugasan
  WHERE person_id = v_person_id;

  IF v_jumlah_semester >= 2 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data penerima sudah memiliki riwayat 2 semester atau lebih dan tidak dapat dihapus';
  END IF;

  IF EXISTS (
    SELECT 1 FROM penugasan
    WHERE person_id = v_person_id AND fn_boleh_hapus_transaksi(created_at) = 0
  ) OR EXISTS (
    SELECT 1 FROM pengambilan_harian
    WHERE person_id = v_person_id AND fn_boleh_hapus_transaksi(CAST(tanggal AS DATETIME)) = 0
  ) OR EXISTS (
    SELECT 1 FROM log_broadcast
    WHERE person_id = v_person_id AND fn_boleh_hapus_transaksi(waktu_kirim) = 0
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun masih memiliki data transaksi berusia kurang dari 12 bulan dan tidak dapat dihapus';
  END IF;

  START TRANSACTION;

  DELETE FROM pengambilan_harian WHERE person_id = v_person_id;
  DELETE FROM penugasan WHERE person_id = v_person_id;
  DELETE FROM perangkat WHERE person_id = v_person_id;
  DELETE FROM log_broadcast WHERE person_id = v_person_id;
  DELETE FROM person WHERE person_id = v_person_id;

  COMMIT;
END$$

DROP PROCEDURE IF EXISTS sp_tambah_penugasan$$
CREATE PROCEDURE sp_tambah_penugasan(
  IN p_person_id CHAR(6),
  IN p_kode_mk VARCHAR(15),
  IN p_periode_id CHAR(6),
  IN p_hari VARCHAR(6)
)
BEGIN
  DECLARE v_periode_id CHAR(6) DEFAULT NULL;
  DECLARE v_nomor_baru INT UNSIGNED DEFAULT 1;
  DECLARE v_penugasan_id CHAR(6) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SET v_periode_id = IF(p_periode_id IS NULL OR TRIM(p_periode_id) = '', fn_periode_aktif(), TRIM(p_periode_id));

  IF v_periode_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Periode akademik aktif belum tersedia';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM person
    WHERE person_id = p_person_id
      AND jenis_personel IN ('Asisten Dosen', 'Instruktur')
      AND status = 'Aktif'
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun Asisten Dosen atau Instruktur tidak terdaftar atau tidak aktif';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM matakuliah WHERE kode_mk = p_kode_mk) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'kode_mk tidak ditemukan di tabel matakuliah';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM periode_akademik WHERE periode_id = v_periode_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'periode_id tidak ditemukan di tabel periode_akademik';
  END IF;

  START TRANSACTION;

  IF EXISTS (
    SELECT 1 FROM penugasan
    WHERE person_id = p_person_id
      AND kode_mk = p_kode_mk
      AND hari = p_hari
      AND periode_id = v_periode_id
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Duplikasi hari mengajar untuk mata kuliah dan periode ini tidak diperbolehkan';
  END IF;

  SELECT COALESCE(MAX(CAST(SUBSTRING(penugasan_id, 4) AS UNSIGNED)), 0) + 1
  INTO v_nomor_baru
  FROM penugasan
  FOR UPDATE;

  IF v_nomor_baru > 999 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kapasitas penugasan_id sudah penuh';
  END IF;

  SET v_penugasan_id = CONCAT('PN-', LPAD(v_nomor_baru, 3, '0'));

  INSERT INTO penugasan (penugasan_id, person_id, kode_mk, periode_id, hari, created_at)
  VALUES (v_penugasan_id, p_person_id, p_kode_mk, v_periode_id, p_hari, fn_waktu_wib());

  COMMIT;

  SELECT
    penugasan_id,
    person_id,
    uname,
    nama,
    jenis,
    kode_mk,
    nama_matakuliah,
    hari,
    periode_id,
    semester,
    tahun_ajaran,
    created_at
  FROM v_jadwal_mengajar
  WHERE penugasan_id = v_penugasan_id;
END$$

DROP PROCEDURE IF EXISTS sp_cari_penugasan_by_uname$$
CREATE PROCEDURE sp_cari_penugasan_by_uname(
  IN p_uname VARCHAR(15),
  IN p_periode_id CHAR(6)
)
BEGIN
  DECLARE v_periode_id CHAR(6) DEFAULT NULL;
  SET v_periode_id = IF(p_periode_id IS NULL OR TRIM(p_periode_id) = '', fn_periode_aktif(), TRIM(p_periode_id));

  SELECT
    penugasan_id,
    person_id,
    uname,
    nama,
    jenis,
    kode_mk,
    nama_matakuliah,
    hari,
    periode_id,
    semester,
    tahun_ajaran,
    created_at
  FROM v_jadwal_mengajar
  WHERE uname = (p_uname COLLATE utf8mb4_unicode_ci)
    AND (v_periode_id IS NULL OR periode_id = (v_periode_id COLLATE utf8mb4_unicode_ci))
  ORDER BY FIELD(hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC, kode_mk ASC;
END$$

DROP PROCEDURE IF EXISTS sp_ubah_jadwal_mengajar$$
CREATE PROCEDURE sp_ubah_jadwal_mengajar(
  IN p_person_id CHAR(6),
  IN p_kode_mk VARCHAR(15),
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
    SELECT 1 FROM penugasan
    WHERE person_id = p_person_id
      AND kode_mk = p_kode_mk
      AND hari = p_hari_lama
      AND periode_id = p_periode_id
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jadwal mengajar lama tidak ditemukan';
  END IF;

  IF EXISTS (
    SELECT 1 FROM penugasan
    WHERE person_id = p_person_id
      AND kode_mk = p_kode_mk
      AND hari = p_hari_baru
      AND periode_id = p_periode_id
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jadwal mata kuliah pada hari baru sudah terdaftar untuk pengguna ini';
  END IF;

  UPDATE penugasan
  SET hari = p_hari_baru
  WHERE person_id = p_person_id
    AND kode_mk = p_kode_mk
    AND hari = p_hari_lama
    AND periode_id = p_periode_id;

  COMMIT;
END$$

DROP PROCEDURE IF EXISTS sp_hapus_penugasan$$
CREATE PROCEDURE sp_hapus_penugasan(
  IN p_penugasan_id CHAR(6)
)
BEGIN
  DECLARE v_person_id CHAR(6) DEFAULT NULL;
  DECLARE v_periode_id CHAR(6) DEFAULT NULL;
  DECLARE v_created_at DATETIME DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT person_id, periode_id, created_at
  INTO v_person_id, v_periode_id, v_created_at
  FROM penugasan
  WHERE penugasan_id = p_penugasan_id
  FOR UPDATE;

  IF v_created_at IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data penugasan tidak ditemukan';
  END IF;

  IF fn_boleh_hapus_transaksi(v_created_at) = 0
     AND (
       EXISTS (
         SELECT 1 FROM pengambilan_harian
         WHERE person_id = v_person_id AND periode_id = v_periode_id
       )
       OR EXISTS (
         SELECT 1 FROM log_broadcast
         WHERE person_id = v_person_id
       )
     ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jadwal yang sudah memiliki transaksi kurang dari 12 bulan tidak dapat dihapus';
  END IF;

  DELETE FROM penugasan
  WHERE penugasan_id = p_penugasan_id;

  COMMIT;
END$$

DROP PROCEDURE IF EXISTS sp_hapus_pengambilan_harian$$
CREATE PROCEDURE sp_hapus_pengambilan_harian(
  IN p_pengambilan_id CHAR(6)
)
BEGIN
  DECLARE v_tanggal DATE DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT tanggal INTO v_tanggal
  FROM pengambilan_harian
  WHERE pengambilan_id = p_pengambilan_id
  FOR UPDATE;

  IF v_tanggal IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data pengambilan makan tidak ditemukan';
  END IF;

  IF fn_boleh_hapus_transaksi(CAST(v_tanggal AS DATETIME)) = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Data pengambilan makan berusia kurang dari 12 bulan tidak dapat dihapus';
  END IF;

  DELETE FROM pengambilan_harian
  WHERE pengambilan_id = p_pengambilan_id;

  COMMIT;
END$$

DROP PROCEDURE IF EXISTS sp_catat_pengambilan$$
CREATE PROCEDURE sp_catat_pengambilan(
  IN p_uname VARCHAR(15)
)
BEGIN
  DECLARE v_waktu_wib DATETIME;
  DECLARE v_tgl_wib DATE;
  DECLARE v_jam_wib TIME;
  DECLARE v_hari_wib VARCHAR(6);
  DECLARE v_person_id CHAR(6) DEFAULT NULL;
  DECLARE v_jenis VARCHAR(15) DEFAULT NULL;
  DECLARE v_status VARCHAR(10) DEFAULT NULL;
  DECLARE v_periode_id CHAR(6) DEFAULT NULL;
  DECLARE v_nomor_baru INT UNSIGNED DEFAULT 1;
  DECLARE v_pengambilan_id CHAR(6) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SET v_waktu_wib = fn_waktu_wib();
  SET v_tgl_wib = CAST(v_waktu_wib AS DATE);
  SET v_jam_wib = CAST(v_waktu_wib AS TIME);
  SET v_hari_wib = fn_nama_hari_wib(v_tgl_wib);
  SET v_periode_id = fn_periode_aktif();

  IF v_periode_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Periode akademik aktif belum tersedia';
  END IF;

  START TRANSACTION;

  SELECT person_id, jenis_personel, status
  INTO v_person_id, v_jenis, v_status
  FROM person
  WHERE uname = p_uname
  FOR UPDATE;

  IF v_person_id IS NULL OR v_jenis NOT IN ('Asisten Dosen', 'Instruktur') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun bukan Asisten Dosen atau Instruktur terdaftar';
  END IF;

  IF v_status <> 'Aktif' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Akun Asisten Dosen atau Instruktur tidak aktif';
  END IF;

  IF v_hari_wib = 'Minggu' OR fn_punya_jadwal_hari(v_person_id, v_hari_wib) = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hari ini bukan jadwal Anda';
  END IF;

  IF fn_sudah_ambil(v_person_id, v_tgl_wib) = 1 THEN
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

  INSERT INTO pengambilan_harian (pengambilan_id, person_id, periode_id, tanggal, waktu_ambil)
  VALUES (v_pengambilan_id, v_person_id, v_periode_id, v_tgl_wib, v_jam_wib);

  COMMIT;

  SELECT
    v_pengambilan_id AS pengambilan_id,
    v_person_id AS person_id,
    p_uname AS uname,
    v_periode_id AS periode_id,
    v_tgl_wib AS tanggal,
    v_jam_wib AS waktu_ambil,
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
      pn.person_id,
      GROUP_CONCAT(DISTINCT pn.hari ORDER BY FIELD(pn.hari, 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu') ASC SEPARATOR ', ') AS hari_mengajar
    FROM penugasan pn
    WHERE pn.periode_id = fn_periode_aktif()
    GROUP BY pn.person_id
  )
  SELECT
    p.person_id,
    p.uname,
    p.nama,
    p.jenis,
    COALESCE(jp.hari_mengajar, '-') AS hari_mengajar,
    v_tgl_wib AS tanggal_wib,
    fn_nama_hari_wib(v_tgl_wib) AS hari_ini,
    fn_sudah_ambil(p.person_id, v_tgl_wib) AS sudah_ambil_hari_ini
  FROM v_penerima p
  LEFT JOIN jadwal_pengguna jp ON jp.person_id = p.person_id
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
      jm.person_id,
      jm.uname,
      jm.nama,
      jm.jenis,
      jm.hari,
      CAST(COUNT(DISTINCT pr.fcm_token) AS UNSIGNED) AS jumlah_perangkat
    FROM v_jadwal_mengajar jm
    LEFT JOIN pengambilan_harian pg
      ON pg.person_id = jm.person_id
     AND pg.tanggal = v_tgl_wib
    LEFT JOIN perangkat pr
      ON pr.person_id = jm.person_id
    WHERE jm.periode_id = (v_periode_id COLLATE utf8mb4_unicode_ci)
      AND jm.hari = (v_hari_wib COLLATE utf8mb4_unicode_ci)
      AND jm.status = 'Aktif'
      AND pg.pengambilan_id IS NULL
    GROUP BY jm.person_id, jm.uname, jm.nama, jm.jenis, jm.hari
  )
  SELECT
    person_id,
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
    SELECT
      person_id,
      uname,
      nama AS nama_admin,
      no_tlpn,
      alamat,
      jenis_personel AS peran,
      status,
      CAST(COUNT(*) OVER () AS UNSIGNED) AS total_data
    FROM person
    WHERE jenis_personel = 'Admin'
      AND (
        v_kunci IS NULL
        OR nama LIKE CONCAT('%', v_kunci, '%')
        OR uname LIKE CONCAT('%', v_kunci, '%')
        OR no_tlpn LIKE CONCAT('%', v_kunci, '%')
      )
    ORDER BY nama ASC;
  ELSEIF p_peran IN ('Asisten', 'Asisten Dosen', 'Instruktur') THEN
    SELECT
      person_id,
      uname,
      nama,
      id_tele,
      jenis_personel AS peran,
      status,
      CAST(COUNT(*) OVER () AS UNSIGNED) AS total_data
    FROM person
    WHERE jenis_personel = IF(p_peran = 'Asisten', 'Asisten Dosen', p_peran)
      AND (
        v_kunci IS NULL
        OR nama LIKE CONCAT('%', v_kunci, '%')
        OR uname LIKE CONCAT('%', v_kunci, '%')
        OR id_tele LIKE CONCAT('%', v_kunci, '%')
      )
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
  DECLARE v_bulan INT UNSIGNED DEFAULT 24;
  DECLARE v_kunci VARCHAR(50) DEFAULT NULL;

  IF p_bulan IS NOT NULL AND p_bulan <> 0 THEN
    IF p_bulan < 1 OR p_bulan > 24 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Filter bulan hanya mendukung 1 sampai 24 bulan terakhir';
    END IF;
    SET v_bulan = CAST(p_bulan AS UNSIGNED);
  END IF;

  IF p_kata_kunci IS NOT NULL AND TRIM(p_kata_kunci) <> '' THEN
    SET v_kunci = TRIM(p_kata_kunci);
  END IF;

  WITH log_terfilter AS (
    SELECT
      id_log,
      person_id,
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
    person_id,
    uname,
    nama,
    jenis,
    waktu_kirim,
    hari_kirim,
    keterangan,
    ROW_NUMBER() OVER (PARTITION BY person_id, tanggal_kirim ORDER BY waktu_kirim ASC) AS kirim_ke_harian,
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
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Log berusia kurang dari 12 bulan tidak dapat dihapus secara manual';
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
  WHERE waktu_kirim < DATE_SUB(fn_waktu_wib(), INTERVAL 24 MONTH);

  SET v_terhapus = CAST(ROW_COUNT() AS UNSIGNED);

  COMMIT;

  SELECT v_terhapus AS jumlah_log_terhapus, fn_waktu_wib() AS waktu_eksekusi_wib;
END$$

-- ============================================================================
-- MySQL Event Scheduler: Hapus Otomatis Log Broadcast > 24 Bulan
-- Aktifkan di MySQL jika belum aktif: SET GLOBAL event_scheduler = ON;
-- ============================================================================

DROP EVENT IF EXISTS evt_hapus_log_broadcast_lama$$
CREATE EVENT evt_hapus_log_broadcast_lama
ON SCHEDULE EVERY 1 DAY
STARTS CURRENT_TIMESTAMP
DO
  CALL sp_hapus_log_lama()$$

DELIMITER ;

-- Catatan: data awal dan data dummy dikelola modular di database/seeds/
-- Jalankan `npm run seed` setelah mengimpor skema ini.
