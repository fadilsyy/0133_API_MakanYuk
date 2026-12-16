CREATE DATABASE IF NOT EXISTS makanyuk
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE makanyuk;

CREATE TABLE IF NOT EXISTS akun (
  uname VARCHAR(15) NOT NULL,
  pass VARCHAR(255) NOT NULL,
  PRIMARY KEY (uname)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin (
  uname VARCHAR(15) NOT NULL,
  nama_admin VARCHAR(50) NOT NULL,
  no_tlpn VARCHAR(15) NOT NULL,
  alamat VARCHAR(255) NOT NULL,
  peran ENUM('Super Admin', 'Admin') NOT NULL,
  PRIMARY KEY (uname),
  UNIQUE KEY uq_admin_no_tlpn (no_tlpn)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS asisten (
  uname VARCHAR(15) NOT NULL,
  nama VARCHAR(50) NOT NULL,
  id_tele VARCHAR(20) NOT NULL,
  PRIMARY KEY (uname),
  UNIQUE KEY uq_asisten_id_tele (id_tele)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS instruktur (
  uname VARCHAR(15) NOT NULL,
  nama VARCHAR(50) NOT NULL,
  id_tele VARCHAR(20) NOT NULL,
  PRIMARY KEY (uname),
  UNIQUE KEY uq_instruktur_id_tele (id_tele)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS jadwal (
  id_jadwal INT UNSIGNED NOT NULL AUTO_INCREMENT,
  hari VARCHAR(6) NOT NULL,
  PRIMARY KEY (id_jadwal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS penugasan_hari (
  uname VARCHAR(15) NOT NULL,
  id_jadwal INT UNSIGNED NOT NULL,
  UNIQUE KEY uq_penugasan_hari (uname, id_jadwal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pengambilan_harian (
  uname VARCHAR(15) NOT NULL,
  tanggal DATE NOT NULL,
  PRIMARY KEY (uname, tanggal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS perangkat (
  uname VARCHAR(15) NOT NULL,
  fcm_token VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS log_broadcast (
  id_log INT UNSIGNED NOT NULL AUTO_INCREMENT,
  uname VARCHAR(15) NOT NULL,
  waktu_kirim DATETIME NOT NULL,
  keterangan VARCHAR(255) NULL,
  PRIMARY KEY (id_log),
  INDEX idx_log_broadcast_waktu_kirim (waktu_kirim)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
