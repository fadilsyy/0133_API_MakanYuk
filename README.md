# MakanYuk API - REST API Sistem Pengambilan MBG Asisten dan Instruktur

REST API (Node.js + Express 5 + MySQL) untuk aplikasi mobile MakanYuk. Menangani autentikasi JWT dengan pencabutan token, manajemen akun (termasuk impor CSV atomik), master data (mata kuliah & periode akademik), jadwal mengajar, QR Code harian HMAC-SHA256, pencatatan pengambilan makan siang, log broadcast (read-only dengan retensi 12 bulan), serta broadcast notifikasi berkala via Firebase Cloud Messaging (FCM). Due date proyek: **1 Januari 2027**.

## 1. Peran Pengguna

- **Super Admin**: satu akun dengan kontrol penuh; satu-satunya peran yang dapat mengelola akun Admin (termasuk reset password), ditambah seluruh fitur Admin.
- **Admin**: mengelola akun Asisten dan Instruktur (CRUDS, reset password, impor CSV & unduh template), mengelola mata kuliah, periode akademik, jadwal mengajar, menampilkan QR harian, mengirim broadcast makan siang, dan mengelola log broadcast.
- **Asisten dan Instruktur**: login, memindai QR harian untuk mengambil makan siang (1 kali/hari pada hari mengajar, Senin–Sabtu pukul `07.00–19.00 WIB`), melihat informasi pribadi (`/saya`), mengganti password sendiri, serta menerima notifikasi makan siang lewat FCM.

## 2. Repositori

| Komponen | Repositori |
| --- | --- |
| Aplikasi Mobile | `0133_MakanYuk` (branch `master`) |
| REST API | `0133_API_MakanYuk` (repo ini, https://github.com/fadilsyy/0133_API_MakanYuk.git) |

## 3. Teknologi

| Komponen | Teknologi |
| --- | --- |
| Runtime | Node.js (CommonJS) |
| Framework | Express 5 |
| Database | MySQL (`mysql2`) — 7 tabel (`person`, `periode_akademik`, `matakuliah`, `penugasan`, `pengambilan_harian`, `perangkat`, `log_broadcast`) |
| Keamanan & Auth | `bcryptjs`, `jsonwebtoken` (JWT access + refresh token), rate limit auth, header keamanan HTTP, CORS allowlist |
| Konfigurasi | `dotenv` |
| Notifikasi | Firebase Cloud Messaging (`firebase-admin`) |

## 4. Struktur Folder

| Folder / File | Fungsi |
| --- | --- |
| `server.js` | Titik masuk server, mounting route `/api/v1`, penjadwal background, dan graceful shutdown |
| `config/` | Koneksi pool MySQL (`db.js`), validasi env (`env.js`), dan inisialisasi aman Firebase Admin (`firebase.js`) |
| `routes/` | Definisi rute per modul (`auth`, `user`, `master`, `jadwal`, `log`, `qr`, `broadcast`) |
| `controllers/` | Penangan HTTP request/response |
| `services/` | Logika bisnis, transaksi database, validasi, QR HMAC, impor CSV, dan penjadwal broadcast |
| `models/` | Query MySQL per tabel (`person`, `periode`, `matakuliah`, `jadwal`, `pengambilan`, `perangkat`, `log`) |
| `jobs/` | Tugas terjadwal (`qrHarian.js` penanda QR pukul 07.00 WIB, `hapusLogLama.js` pembersihan log otomatis) |
| `middleware/` | Autentikasi JWT & peran, rate limit login/refresh, dan error handler terpusat |
| `utils/` | Helper respons, error, peran, token, waktu WIB, validasi, parser CSV, dan penyimpanan periode aktif |
| `database/` | Skrip skema (`schema.sql`) dan seed modular (`seed.js`, `seeds/`) |

## 5. Status Fitur

Legenda: ⬜ belum | 🔄 dikerjakan | ✅ selesai

| No | Fitur | Status |
| :---: | --- | :---: |
| 1 | Setup proyek, arsitektur 4-layer, security headers & CORS | ✅ |
| 2 | Skema database 7 tabel + trigger + seed modular deterministik lengkap (variasi status, retensi, dan rentang log 13–22 bulan) | ✅ |
| 3 | Autentikasi JWT (login, refresh, logout pencabutan token, rate limit) | ✅ |
| 4 | CRUDS Admin, Asisten, Instruktur, reset password, profil `/saya` & ganti password semua peran | ✅ |
| 5 | Template CSV & impor massal Asisten/Instruktur (atomik, laporan error per baris) | ✅ |
| 6 | CRUDS Master Mata Kuliah, Periode Akademik (persiapan & aktivasi), dan Jadwal Mengajar (termasuk impor CSV jadwal) + Ringkasan status pengambilan harian | ✅ |
| 7 | QR Code harian HMAC-SHA256 stateless & Scan QR atomik (`07.00–19.00 WIB`, Senin–Sabtu) | ✅ |
| 8 | Log Broadcast (read-only, filter rentang bulan hingga `> 12 bulan`, retensi 12 bulan, hapus massal) | ✅ |
| 9 | Broadcast makan siang & notifikasi berkala FCM (berhenti otomatis `19.00 WIB` / 0 penerima) + registrasi token perangkat | ✅ |

## 6. Daftar Endpoint Utama (`/api/v1`)

- **Status:** `GET /status`
- **Auth:** `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`
- **Admin (khusus Super Admin):** `GET/POST /admin`, `POST /admin/hapus-banyak`, `GET/PUT/DELETE /admin/:uname`, `POST /admin/:uname/reset-password`
- **Asisten & Instruktur (Admin/Super Admin):** `GET/POST /asisten`, `POST /asisten/hapus-banyak`, `PUT/DELETE /asisten/:uname`, `POST /asisten/:uname/reset-password` (sama untuk `/instruktur`)
- **Impor CSV (Admin/Super Admin):** `GET /anggota/template-csv`, `POST /anggota/impor-csv`
- **Profil & Password:** `GET /saya` (Asisten/Instruktur), `PUT /saya/password` (semua peran)
- **Master Data (Admin/Super Admin):** `GET/POST /matakuliah`, `POST /matakuliah/hapus-banyak`, `PUT/DELETE /matakuliah/:kode_mk`; `GET/POST /periode`, `POST /periode/hapus-banyak`, `PUT /periode/:periode_id/aktifkan`, `PUT/DELETE /periode/:periode_id`
- **Jadwal & Ringkasan (Admin/Super Admin):** `GET/POST /jadwal`, `GET /jadwal/template-csv`, `POST /jadwal/impor-csv`, `POST /jadwal/hapus-banyak`, `GET /jadwal/:uname`, `PUT/DELETE /jadwal/:uname/:hari`, `GET /ringkasan`
- **Log Broadcast (Admin/Super Admin):** `GET /log`, `POST /log/hapus-banyak`, `DELETE /log/:id`
- **QR Harian & Scan:** `GET /qr/harian` (Admin/Super Admin), `POST /qr/scan` (Asisten/Instruktur)
- **Broadcast & Perangkat:** `GET /broadcast/status`, `POST /broadcast/kirim` (Admin/Super Admin); `POST/DELETE /perangkat` (Asisten/Instruktur)

## 7. Progress Mingguan

- **Minggu 1 (23–29 November 2026)** (`35a356d`): Inisialisasi proyek Express, struktur folder awal, `.env.example`, dan `README.md`.
- **Minggu 4 (14–20 Desember 2026)** (`831da3b`–`5a9cac2`): Skema database MySQL, autentikasi JWT + refresh token, CRUDS akun, jadwal, log broadcast, profil `/saya`, dan ganti password.
- **Minggu 5 (21–27 Desember 2026)** (`dbd8976`–`8b75f38`): Penyelarasan skema revisi 7 tabel (`person`, `periode_akademik`, `matakuliah`, `penugasan`, `pengambilan_harian`, `perangkat`, `log_broadcast`), arsitektur 4-layer, seed modular, QR harian HMAC-SHA256 & Scan QR atomik, serta endpoint daftar mata kuliah.
- **Minggu 6 (28 Desember 2026 – 1 Januari 2027 — Finalisasi & Due Date)** (`837a0ae`–`6fea5e4` + pembaruan akhir): Master Mata Kuliah & Periode Akademik (persiapan & aktivasi), logout & rate limit, reset/ganti password pengelola, Log Broadcast read-only + filter kumulatif `> 12 bulan` + bulk delete, penghapusan fitur Monitoring Pengambilan, template & impor CSV atomik (anggota dan jadwal), Broadcast makan siang FCM berkala dengan jendela operasional `07.00–19.00 WIB`, rotasi & pencabutan pasangan JWT saat refresh (`e64dd78`), ringkasan daftar status pengambilan harian (`304a9c4`), perapian pesan RC (`7cb2dfe`, `4ba98ac`), perbaikan batas waktu filter log (`a9aeb8c`), perluasan seed deterministik lengkap (`6fea5e4`), pengurutan `Aktif`/`Nonaktif` & periode aktif di paling atas, penyaringan serta penjagaan `Nonaktif` di jadwal, dan verifikasi menyeluruh keamanan akses akun `Nonaktif`.

## 8. Cara Menjalankan

1. Pastikan Node.js dan MySQL berjalan, lalu jalankan `npm install`.
2. Impor `database/schema.sql` ke MySQL.
3. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi database, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `QR_HMAC_SECRET`, dan akun Super Admin.
4. Untuk mengaktifkan notifikasi FCM, isi `FIREBASE_SERVICE_ACCOUNT_PATH` dengan path ke berkas Service Account JSON Firebase (**jangan di-commit ke Git**). Biarkan `BROADCAST_INTERVAL_MS=3600000` (1 jam) dan kosongkan `SIMULASI_WAKTU_WIB` untuk mode normal.
5. Isi data awal (opsional): `npm run seed`.
6. Jalankan server: `npm run dev` (development) atau `npm start` (production).
