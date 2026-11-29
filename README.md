# MakanYuk API - REST API Sistem Pengambilan MBG Asisten dan Instruktur

REST API (Express + MySQL) untuk aplikasi mobile MakanYuk. Menangani autentikasi,
pengelolaan user dan jadwal asistensi, QR Code harian, pencatatan log
pengambilan MBG, serta pengiriman broadcast.

## 1. Deskripsi Singkat

- **Autentikasi**: login, register, JWT access token, dan refresh token.
- **Admin**: kelola user, jadwal asistensi, QR Code harian, log, dan broadcast.
- **Pendamping Dosen**: klaim MBG dengan memindai QR Code (satu kali per hari,
  hanya pada hari asistensi).
- Dokumen acuan: SRS Sistem Pengambilan MBG Asisten dan Instruktur v1.0.

## 2. Repositori

| Komponen | Repositori |
| --- | --- |
| Aplikasi mobile | 0133_MakanYuk |
| REST API | 0133_API_MakanYuk (repo ini) |

## 3. Teknologi

| Komponen | Teknologi |
| --- | --- |
| Runtime | Node.js |
| Framework | Express |
| Database | MySQL (XAMPP) |
| Driver database | mysql2 |
| Konfigurasi | dotenv |
| Autentikasi | JWT (access token + refresh token) |
| Notifikasi | Firebase Cloud Messaging (Firebase Admin) |

## 4. Struktur Folder

| Folder / File | Fungsi |
| --- | --- |
| server.js | Titik masuk server |
| config | Konfigurasi koneksi database |
| routes | Daftar endpoint per fitur |
| controllers | Logika setiap endpoint |
| middleware | Pengecekan JWT dan peran |
| database | Skrip skema database (schema.sql) |

## 5. Status Fitur

Legenda: ⬜ belum | 🔄 dikerjakan | ✅ selesai

| No | Fitur | Status |
| --- | --- | --- |
| 1 | Setup proyek dan struktur folder | ✅ |
| 2 | Skema database dan koneksi | ⬜ |
| 3 | Autentikasi (login, register, JWT, refresh token) | ⬜ |
| 4 | Endpoint User (CRUDS) | ⬜ |
| 5 | Endpoint Jadwal Asistensi (CRUDS) | ⬜ |
| 6 | Endpoint QR Code Harian (CRUDS) | ⬜ |
| 7 | Endpoint Scan QR dan klaim MBG | ⬜ |
| 8 | Endpoint Log Pengambilan (CRUDS) | ⬜ |
| 9 | Endpoint Broadcast dan FCM (CRUDS) | ⬜ |

## 6. Progress Mingguan (Weekly Progress)

### Minggu 1 (23 November 2026 - 29 November 2026)

- **Inisialisasi dan Setup Proyek** (`[hash]`): Inisialisasi Node.js, penambahan Express, mysql2, dotenv, cors, dan nodemon, serta .gitignore.
- **Struktur Folder dan Environment** (`[hash]`): Pembuatan folder config, routes, controllers, middleware, dan database beserta file kosong, serta .env.example.
- **Dokumentasi** (`[hash]`): Penambahan README repo API.

## 7. Cara Menjalankan

1. Pastikan Node.js terpasang.
2. Clone repositori ini dan jalankan `npm install`.
3. Salin `.env.example` menjadi `.env`, lalu isi nilainya sesuai komputer Anda.

Pada tahap ini server masih berupa kerangka kosong. Langkah menjalankan server,
database, dan daftar endpoint akan ditambahkan saat fitur dikerjakan.