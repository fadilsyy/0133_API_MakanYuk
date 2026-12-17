# **Software Requirement Specification Document** 

Sistem Pengambilan MBG Asisten 

dan Instruktur 

## A. Muh. Fadil Asytar 

|Document ID|SOFTWARE REQUIREMENT SPECIFICATION-v0.1|
|---|---|
|Version Number|0.1|
|Issue Date|December 09, 2026|
|Classification|Public|



#### **Copyright Notice** 

© A. Muh. Fadil Asytar, 2026 — All Rights Reserved. 

Dokumen Software Requirement Specification (SRS) ini disusun untuk keperluan akademik pada mata kuliah Pengembangan Aplikasi Mobile 2026 (Project Akhir). Dokumen ini memuat spesifikasi kebutuhan perangkat lunak Sistem Pengambilan MBG Asisten dan Instruktur dan menjadi acuan perancangan, implementasi, serta pengujian sistem. Seluruh isi dokumen merupakan karya penyusun; pengutipan atau penggunaan kembali sebagian maupun seluruh isi wajib mencantumkan identitas dokumen dan penyusun secara semestinya. 

Page 2 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

#### **Revision History** 

|**Date**|**Version**|**Description**|**Author (s)**|
|---|---|---|---|
|26/11/2026|0.1|Draft Version|A. Muh. Fadil Asytar|
|09/12/2026|0.1|Revisi|A. Muh. Fadil Asytar|



|**Reviewed By (Customer)**|**Signature**|**Date**|
|---|---|---|



**The reviewer signoff shall signify the recommendation for acceptance of this document.** 

Page 3 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

#### **Sign Off** 

|**Prepared By**|**Acknowledged**|**By**|
|---|---|---|



|**Accepted  By**<br>**Accepted  By**|
|---|



### **Daftar Isi** 

Page 4 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

|**1**<br>**Inti**|**roduction**|**6**|
|---|---|---|
|1.1|Purpose|6|
|1.2|Document Conventions|6|
|1.3|Intended Audience and Reading Suggestions|6|
|1.4|Project Scope|6|
|1.5|References|6|
|1.6|Acronyms and Abbreviations|7|
|**2**<br>**Ov i**|**erall Description**|**7**|
|2.1|Product Perspective|7|
|2.2|Product Features|7|
|2.3|User Classes and Characteristics|7|
|2.4|Operating Environment|8|
|2.5|Design and Implementation Constraints|8|
|2.6|User Documentation|8|
|2.7|Assumptions and Dependencies|8|
|**3**<br>**Sy**|**stem Features**|**8**|
|3.1|Autentikasi dan Otorisasi|9|
|3.2|Kelola User (Admin)|9|
|3.3|Kelola Jadwal Asistensi (Admin)|9|
|3.4|Kelola QR Code Harian (Admin)|10|
|3.5|Pemindaian QR Code dan Klaim MBG (Pendamping)|10|
|3.6|Kelola Log Pengambilan|10|
|3.7|Kelola Broadcast Message (Admin)|10|
|3.8|Ringkasan Entitas Data|10|
|**4**<br>**Ext**|**ernal Interface Requirements**|**10**|
|4.1|User Interfaces|10|
|4.2|Hardware Interfaces|10|
|4.3|Software Interfaces|10|
|4.4|Communications Interfaces|10|
|**5**<br>**Ot i**|**her Nonfunctional Requirements**|**11**|



Page 5 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

|5.1|Performance Requirements|11|
|---|---|---|
|5.2|Safety Requirements|11|
|5.3|Security Requirements|11|
|5.4|Software Quality Attributes|11|
|**6**<br>**Ot**|**her Requirements**|**12**|
|**Append**|**ix A: Glossary**|**12**|
|**Append**|**ix B: System Design**|**12**|
|**Append    i**|**ix C — Data Dictionary**|**12**|



#### **1 Introduction** 

#### _1.1 Purpose_ 

Dokumen ini menetapkan kebutuhan perangkat lunak untuk Sistem Pengambilan MBG Asisten dan Instruktur, versi 0.1. Sistem ini adalah aplikasi mobile berbasis Android yang 

Page 6 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

dikembangkan dengan Jetpack Compose dan arsitektur MVVM. Aplikasi mengelola pengambilan jatah makan siang bagi Asisten dan Instruktur melalui satu QR Code harian yang dibuat otomatis oleh sistem. 

Cakupan SRS ini adalah seluruh sistem, yaitu aplikasi mobile, layanan backend REST API, dan basis data MySQL, ditambah Firebase Cloud Messaging (FCM) untuk pengiriman notifikasi. SRS ini mencakup: 

- autentikasi (login, access token JWT, refresh token) dan otorisasi berbasis peran (Super Admin, Admin, Asisten, dan Instruktur); 

- pengelolaan akun Admin oleh Super Admin, pengelolaan akun Asisten dan Instruktur (termasuk impor CSV), serta pengelolaan jadwal mengajar oleh Admin dan Super Admin; 

- pembuatan QR Code harian secara otomatis oleh sistem, pemindaian QR Code oleh Asisten dan Instruktur, beserta pencatatan status pengambilan makan siang; 

- pengiriman broadcast makan siang secara manual oleh Admin yang diikuti notifikasi berkala oleh sistem, serta pengelolaan log broadcast. 

#### _1.2 Document Conventions_ 

- Setiap requirement memiliki ID unik dengan format FR-XX untuk kebutuhan fungsional dan NFR-XX untuk kebutuhan non-fungsional. 

- Setiap requirement memiliki prioritas sendiri (High, Medium, Low) dan tidak mewarisi prioritas dari requirement tingkat atasnya. 

- Kata "harus" menandakan kebutuhan wajib, sedangkan "sebaiknya" menandakan kebutuhan opsional. Istilah teknis asing dicetak miring pada penyebutan pertama. 

- "Asisten dan Instruktur" adalah istilah kolektif bagi pengguna yang mengambil makan siang. Di dalam teks dokumen, jatah makan siang disebut "makan siang"; singkatan MBG hanya dipakai pada judul sistem. 

- Hak mengambil makan siang mengikuti hari mengajar yang terdaftar di sistem (Senin sampai Sabtu). Asisten dan Instruktur hanya dapat mengambil makan siang pada hari mengajarnya, satu jatah per orang per hari. 

Page 7 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

#### _1.3 Intended Audience and Reading Suggestions_ 

Dokumen ini ditujukan bagi tim pengajar sebagai penilai, pengembang sebagai pelaksana, dan penguji sebagai pembanding kesesuaian aplikasi dengan SRS. Urutan baca yang disarankan adalah Introduction, lalu Overall Description, lalu bagian yang paling relevan dengan peran pembaca: System Features untuk pengembang dan penguji, External Interface dan Nonfunctional Requirements untuk penilai. 

#### _1.4 Project Scope_ 

Sistem Pengambilan MBG Asisten dan Instruktur adalah aplikasi mobile untuk mengelola dan mencatat pengambilan jatah makan siang bagi asisten dan instruktur. Saat ini pengambilan masih dilakukan manual dengan tanda tangan di kertas. Sistem ini menggantikannya dengan pengambilan melalui QR Code. 

###### **Tujuan:** 

- Mendigitalkan pengambilan makan siang melalui QR Code harian. 

- Mencegah pengambilan ganda: satu jatah makan siang per Asisten atau Instruktur dalam sehari. 

- Memastikan hanya Asisten dan Instruktur yang memiliki jadwal mengajar pada hari tersebut yang dapat mengambil makan siang. 

- Mencatat status pengambilan makan siang hari ini secara otomatis untuk mencegah pengambilan ganda. 

- Memberi Admin dan Super Admin sarana mengirim broadcast makan siang, yang diikuti notifikasi berkala setiap 1 jam hanya kepada Asisten dan Instruktur yang berjadwal pada hari itu dan belum mengambil, termasuk saat aplikasi tidak dibuka, serta mencatatnya dalam log broadcast. 

**Manfaat:** pencatatan pengambilan yang akurat dan transparan, pengelolaan jatah oleh Admin yang lebih efisien, dan informasi ketersediaan jatah yang sampai tepat waktu kepada Asisten dan Instruktur. 

Sistem hanya menyimpan data hari mengajar Asisten dan Instruktur dan tidak mengelola jadwal perkuliahan lengkap. Sistem memiliki tiga peran, yaitu Super Admin, Admin, serta Asisten dan Instruktur sebagai pengguna makan siang. Makan siang hanya tersedia pada hari Senin sampai Sabtu; hari Minggu tidak ada makan siang. 

Page 8 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

Kaitan dengan instansi/unit: Sistem ini dirancang untuk mendukung operasional pengelolaan dan distribusi konsumsi makan siang (MBG) bagi asisten praktikum dan instruktur laboratorium pada unit laboratorium/program studi di lingkungan perguruan tinggi (Universitas Muhammadiyah Yogyakarta) agar pencatatan kehadiran penerima jatah makan siang berjalan tertib, transparan, dan terdigitalisasi. 

Di Luar Cakupan (Out of Scope): Sistem tidak mengelola jadwal perkuliahan lengkap mahasiswa maupun penilaian praktikum, tidak mencakup pemesanan menu katering kepada vendor eksternal, tidak menyediakan transaksi pembayaran digital, serta tidak menggunakan penyimpanan lokal Room sebagai basis data utama. 

#### _1.5 References_ 

1. Pedoman Project Akhir Pengembangan Aplikasi Mobile 2026. 

2. IEEE Std 830-1998, IEEE Recommended Practice for Software Requirements Specifications, IEEE, 1998. 



<!-- Start of picture text -->
3. Android Developers, Jetpack Compose Documentation,<br>https://developer.android.com/jetpack/compose.<br>4. Android Developers, Navigation Compose,<br>https://developer.android.com/jetpack/compose/navigatoni .<br>5. Firebase Documentation, Firebase Cloud Messaging,<br>https://firebase.google.com/docs/cloud-messaging.<br>6. MySQL Documentation, MySQL 8.0 Reference Manual, https://dev.mysql.com/doc/.<br>7. Square Open Source, Retrofit — Type-safe HTTP client for Android and Java,<br>https://square.github.io/retrofit/.<br><!-- End of picture text -->

#### _1.6 Acronyms and Abbreviations_ 

|**Singkatan /**<br>**Istilah**|**Kepanjangan / Penjelasan**<br>tii|
|---|---|
|**SRS**|Software Requirement Specification<br>i|
|**MBG**|Makan Bergizi Gratis|
|**QR**|Quick Response|
|**JWT**|JSON Web Token|
|**MVVM**|Model-View-ViewModel|
|**CRUDS**|Create,Read,Update,Delete,Search<br>i|
|**REST**|Representational State Transfer|



Page 9 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

|**API**|Application ProgrammingInterface|
|---|---|
|**UI/UX**|User Interface/User Experience|
|**FCM**|Firebase Cloud Messaging|
|**WIB**|Waktu Indonesia Barat(UTC+7)|



#### **2 Overall Description** 

#### _2.1 Product Perspective_ 

Sistem ini adalah produk baru yang berdiri sendiri dan menggantikan pencatatan manual (tanda tangan di kertas). Sistem terdiri dari empat komponen: 

1. Aplikasi mobile Android (Jetpack Compose, MVVM, Navigation Compose) sebagai antarmuka Super Admin, Admin, Asisten, dan Instruktur. 

2. Backend REST API buatan sendiri yang memproses autentikasi, validasi pemindaian, dan pengelolaan data dalam format JSON, serta menjalankan tugas terjadwal (pembuatan QR harian dan notifikasi berkala). 

3. Basis data MySQL yang menyimpan lima entitas utama (Akun, Admin, Asisten, Instruktur, dan Jadwal) serta empat tabel pendukung (penugasan_hari, pengambilan_harian, perangkat, dan log_broadcast). QR harian tidak disimpan di basis data. 

4. Firebase Cloud Messaging untuk mengirim notifikasi broadcast ke perangkat Asisten dan Instruktur. 

|**Komponen**|**Fungsi**<br>i|
|---|---|
|**Aplikasi Mobile Android**|Antarmuka interaktif bagi Super Admin, Admin, Asisten,<br>dan Instruktur yang dibangun dengan Jetpack Compose,<br>Navigation Compose,dan MVVM.<br>i|
|**Backend REST API**|Layanan pusat pemrosesan logika bisnis, autentikasi JWT,<br>otorisasi peran, pembuatan QR harian otomatis, validasi<br>pemindaian QR, pengiriman notifikasi berkala, dan<br>perutean JSON.|
|**Basis Data MySQL**|Penyimpanan persisten relasional di sisi server untuk lima<br>entitas utama (Akun, Admin, Asisten, Instruktur, Jadwal)<br>dan empat tabel pendukung (penugasan_hari,<br>pengambilan_harian, perangkat,log_broadcast).<br>ii|
|**Firebase Cloud Messaging**|Layanan pengiriman notifikasi makan siang ke perangkat<br>Asisten dan Instruktur.|



#### _2.2 Product Features_ 

Page 10 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

|**No**|**Fitur**|**Pengguna**|
|---|---|---|
|1|Autentikasi: login, JWT, refresh token|Semua|
|2|Kelola Akun Admin (CRUDS)|Super Admin|
|3|Kelola Akun Asisten (CRUDS) dan impor CSV|Admin dan Super Admin|
|4|Kelola Akun Instruktur (CRUDS) dan impor CSV|Admin dan Super Admin|
|5|Kelola Jadwal Mengajar (CRUDS)|Admin dan Super Admin|
|6|QR harian otomatis|Sistem|
|7|Pemindaian QR dan pencatatan status pengambilan|Asisten dan Instruktur|
|8|Informasi pribadi dan ganti password|Asisten dan Instruktur|
|9|Broadcast makan siang dan notifikasi berkala|Admin dan Super Admin|
|10|Kelola Log Broadcast (CRUDS)|Admin dan Super Admin|



#### _2.3 User Classes and Characteristics_ 

1. Super 

Admin 

Karakteristik: Satu akun yang dibuat melalui seeding basis data. Kontrol penuh atas sistem dan satu-satunya peran yang dapat membuat akun Admin. Kemampuan teknis menengah. 

Fitur yang digunakan: Semua fitur pengelolaan, termasuk Kelola Akun Admin. 

2. Admin 

Karakteristik: Dapat lebih dari satu akun, dibuat oleh Super Admin. Pengelola makan siang harian. Menggunakan aplikasi setiap hari kerja. Kemampuan teknis menengah. Fitur yang digunakan: Kelola Akun Asisten dan Instruktur (termasuk impor CSV dan reset password), Kelola Jadwal Mengajar, Broadcast makan siang, dan Kelola Log Broadcast. 

3. Asisten dan Instruktur 

Karakteristik: Pengguna makan siang yang mengambil jatah pada hari mengajar. Tidak ada pendaftaran mandiri; akun dibuat oleh Admin atau Super Admin, dan lupa password direset oleh Admin. Penggunaan sesuai jadwal. Kemampuan teknis dasar. Fitur yang digunakan: Login, scan QR, melihat informasi pribadi, ganti password, dan menerima notifikasi makan siang. 

Page 11 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

#### _2.4 Operating Environment_ 

- Perangkat klien: smartphone Android versi 7.0 (API 24) ke atas dengan kamera dan koneksi internet. 

- Server: layanan backend REST API dengan basis data MySQL (dapat berupa cloud database). 

- Layanan pihak ketiga: Firebase Cloud Messaging. 

- Waktu sistem: seluruh perhitungan hari dan tanggal memakai zona waktu WIB. 

#### _2.5 Design and Implementation Constraints_ 

- Aplikasi harus dibangun hanya dengan Jetpack Compose untuk UI. 

- Navigasi antarhalaman harus hanya memakai Navigation Compose. 

- Arsitektur harus MVVM dengan state management terpisah dari UI. 

- Basis data minimal MySQL. Room tidak boleh digunakan. 

- Autentikasi harus memakai JWT access token dan refresh token. 

- Aplikasi harus melakukan request dan parsing JSON dari REST API. 

- Aplikasi harus menyimpan dan membaca file lokal. 

- Library untuk membuat dan membaca QR Code boleh digunakan. 

- Relasi antartabel dijaga oleh sistem (aplikasi) dan tidak memakai foreign key pada basis data. 

#### _2.6 User Documentation_ 

- Panduan penggunaan singkat untuk Super Admin, Admin, Asisten, dan Instruktur (PDF). 

- README repositori GitHub berisi deskripsi, cara instalasi, dan status fitur. 

- Pesan bantuan dan validasi di dalam aplikasi. 

#### _2.7 Assumptions and Dependencies_ 

Asumsi: 

- Setiap Asisten dan Instruktur memiliki smartphone Android dengan kamera dan internet saat memindai. 

- QR Code harian dibuat otomatis oleh sistem pukul 07.00 WIB, Senin sampai Sabtu. 

- Satu QR Code aktif per hari digunakan bersama oleh semua Asisten dan Instruktur. 

- Data jadwal mengajar cukup berupa hari (Senin sampai Sabtu) per Asisten atau Instruktur. 

- Waktu server dijadikan acuan tunggal, bukan waktu perangkat. 

Page 12 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

- Admin atau Super Admin mengirim broadcast makan siang secara manual setelah makan siang tersedia. 

Ketergantungan: 

- Ketersediaan layanan backend, MySQL, dan Firebase Cloud Messaging. 

- Izin kamera dan izin notifikasi dari pengguna. 

- Koneksi internet. 

- Layanan backend aktif pada pukul 07.00 WIB agar QR Code harian dapat dibuat otomatis. 

#### **3 System Features** 

#### _3.1 Autentikasi dan Otorisasi_ 

###### **3.1.1 Description and Priority** 

Fitur autentikasi dan otorisasi mencakup login satu pintu, penerbitan dan verifikasi JSON Web Token (JWT) berupa access token dan refresh token, logout, serta pembatasan hak akses antarmuka dan endpoint backend berdasarkan peran (Super Admin, Admin, Asisten, atau Instruktur). Sistem tidak menyediakan pendaftaran mandiri; seluruh akun dibuat oleh Super Admin atau Admin. Prioritas: High. 

###### **3.1.2 Stimulus/Response Sequences** 

- Pengguna mengisi uname dan password pada halaman login → sistem memverifikasi, menerbitkan access token dan refresh token, lalu mengarahkan pengguna ke menu sesuai perannya (Asisten, Instruktur, atau Admin/Super Admin). 

- Uname atau password salah → sistem menampilkan pesan login gagal dan pengguna dapat mengisi ulang. 

- Access token kedaluwarsa → aplikasi meminta access token baru memakai refresh token tanpa meminta login ulang. 

- Pengguna membuka halaman atau endpoint di luar perannya → sistem menolak akses. 

- Pengguna memilih Logout → aplikasi menghapus token dari perangkat dan kembali ke halaman login. 

###### **3.1.3 Functional Requirements** 

**<mark>Kode Kebutuhan Deskripsi</mark>** 

Page 13 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

|FR-01|Sistem harus menyediakan satu halaman login (uname dan<br>password) untuk semua peran dan, setelah kredensial terverifikasi,<br>menghasilkan JWT access token serta refresh token dan<br>mengarahkan pengguna ke menu sesuai peran (Asisten, Instruktur,<br>atau Admin/Super Admin).|
|---|---|
|FR-02|Sistem harus menolak login dengan uname atau password yang salah<br>dan menampilkanpesan kesalahanyanginformatif.|
|FR-03|Sistem harus menerbitkan access token berumur 15 menit dan<br>refresh token berumur 1 hari. Rahasia penandatangan JWT dan masa<br>berlaku token dibaca dari berkas konfigurasi .env di sisi server.|
|FR-04|Sistem harus memperbarui access token menggunakan refresh token<br>yangmasih valid tanpa mengharuskanpengguna login ulang.|
|FR-05|Sistem harus menghapus access token dan refresh token di<br>perangkat klien saat pengguna logout. Refresh token tidak disimpan<br>di basis data (stateless), sehingga logout hanya berlaku pada<br>perangkat tersebut.|
|FR-06|Sistem harus menampilkan antarmuka dan membatasi akses<br>endpoint REST API secara ketat berdasarkan peran pengguna (role-<br>based).<br>i|
|FR-07|Sistem harus memvalidasi input formulir (field wajib diisi, uname<br>maksimal 15 karakter, panjang kata sandi minimal 8 karakter, dan<br>keunikan uname)serta menampilkanpesan kesalahanyangsesuai.|



#### _3.2 Kelola Akun Admin (Super Admin)_ 

###### **3.2.1 Description and Priority** 

Fitur bagi Super Admin untuk mengelola akun Admin (CRUDS): menambah, melihat, mencari, mengubah, dan menghapus. Akun Super Admin hanya satu dan dibuat melalui seeding basis data; Super Admin adalah satu-satunya peran yang dapat membuat akun Admin, sedangkan akun Admin boleh lebih dari satu. Data Admin terdiri dari uname, password, nama_admin, no_tlpn, alamat, dan peran. Prioritas: High. 

###### **3.2.2 Stimulus/Response Sequences** 

- Super Admin membuka menu Kelola Admin → sistem menampilkan daftar Admin; Super Admin dapat memasukkan kata kunci untuk mencari. 

- Super Admin memilih Tambah Akun Admin dan mengisi uname, password, nama_admin, no_tlpn, dan alamat → sistem memeriksa kelengkapan data serta keunikan uname dan no_tlpn, menetapkan peran akun sebagai Admin, lalu menyimpan akun dan data Admin. 

- Super Admin memilih Admin dan mengubah datanya → sistem memeriksa kelengkapan data dan keunikan no_tlpn, lalu menyimpan perubahan. 

Page 14 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

- Super Admin memilih Hapus pada Admin → sistem menampilkan konfirmasi; setelah dikonfirmasi, sistem menghapus akun dan data Admin. 

###### **3.2.3 Functional Requirements** 

|**Kode Kebutuhan**|**Deskripsi**<br>t|
|---|---|
|FR-08|Sistem harus menampilkan daftar Admin beserta nama_admin,<br>uname,no_tlpn,alamat,danperan kepada Super Admin.|
|FR-09|Sistem harus menyediakan pencarian akun Admin berdasarkan kata<br>kunci.|
|FR-10|Sistem harus mengizinkan Super Admin menambahkan akun Admin<br>(uname, password, nama_admin, no_tlpn, alamat) dengan peran<br>otomatis Admin, disertai validasi kelengkapan data serta keunikan<br>uname dan no_tlpn.|
|FR-11|Sistem harus mengizinkan Super Admin mengubah data Admin<br>dengan validasi kelengkapan data dan keunikan no_tlpn.|
|FR-12|Sistem harus mengizinkan Super Admin menghapus akun dan data<br>Admin setelah dialogkonfirmasi.<br>i|
|FR-13|Sistem harus membatasi seluruh fitur Kelola Akun Admin hanya<br>untuk Super Admin dan menolak akses dariperan lain.|



#### _3.3 Kelola Akun Asisten (Admin dan Super Admin)_ 

###### **3.3.1 Description and Priority** 

Fitur bagi Admin dan Super Admin untuk mengelola akun Asisten (CRUDS) dan mereset password Asisten yang lupa password. Data Asisten terdiri dari uname, password, nama, dan id_tele. Akun juga dapat dibuat secara massal melalui impor satu berkas CSV yang berlaku untuk Asisten dan Instruktur. Prioritas: High. 

###### **3.3.2 Stimulus/Response Sequences** 

- Admin membuka menu Kelola Asisten → sistem menampilkan daftar Asisten; Admin dapat memasukkan kata kunci untuk mencari. 

- Admin memilih Tambah Akun Asisten dan mengisi uname, password, nama, dan id_tele → sistem memeriksa kelengkapan data serta keunikan uname dan id_tele, lalu menyimpan akun dan data Asisten. 

- Admin memilih Asisten dan mengubah datanya → sistem memeriksa kelengkapan data dan keunikan id_tele, lalu menyimpan perubahan. 

- Admin memilih Hapus pada Asisten → sistem menampilkan konfirmasi; setelah dikonfirmasi, sistem menghapus akun dan data Asisten. 

- Asisten lupa password dan menghubungi Admin → Admin memilih Reset Password 

dan memasukkan password baru → sistem menyimpan password baru. 

Page 15 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

- Admin memilih Impor CSV, mengunduh template bila belum punya, lalu memilih berkas CSV dari perangkat → sistem memeriksa seluruh baris; jika semua valid, sistem menyimpan semua akun, dan jika ada satu baris gagal, sistem membatalkan seluruh impor dan menampilkan pesan kesalahan. 

###### **3.3.3 Functional Requirements** 

|**Kode Kebutuhan**|**Deskripsi**<br>t|
|---|---|
|FR-14|Sistem harus menampilkan daftar Asisten beserta nama, uname, dan<br>id_tele kepada Admin dan Super Admin.|
|FR-15|Sistem harus menyediakan pencarian akun Asisten berdasarkan kata<br>kunci.|
|FR-16|Sistem harus mengizinkan Admin dan Super Admin menambahkan<br>akun Asisten (uname, password, nama, id_tele) dengan validasi<br>kelengkapan data serta keunikan uname dan id_tele.|
|FR-17|Sistem harus mengizinkan Admin dan Super Admin mengubah data<br>Asisten dengan validasi kelengkapan data dan keunikan id_tele.|
|FR-18|Sistem harus mengizinkan Admin dan Super Admin menghapus akun<br>dan data Asisten setelah dialogkonfirmasi.|
|FR-19|Sistem harus mengizinkan Admin dan Super Admin mereset<br>password Asisten yang lupa password dengan memasukkan<br>password baru.|
|FR-20|Sistem harus menyediakan impor akun dari satu berkas CSV untuk<br>Asisten dan Instruktur dengan kolom uname, password, nama,<br>id_tele, dan jenis. Nilai kolom jenis hanya Asisten atau Instruktur,<br>dan sistem mengisi tabel akun serta tabel asisten atau instruktur<br>sesuai nilai tersebut.|
|FR-21|Sistem harus memeriksa seluruh baris berkas CSV sebelum<br>menyimpan; jika satu baris gagal, seluruh impor dibatalkan dan tidak<br>ada datayangtersimpan.|
|FR-22|Sistem harus menyediakan unduhan template CSV yang disimpan ke<br>penyimpanan lokal perangkat dan membaca berkas CSV dari<br>penyimpanan lokalperangkat saat impor.|



#### _3.4 Kelola Akun Instruktur (Admin dan Super Admin)_ 

###### **3.4.1 Description and Priority** 

Fitur bagi Admin dan Super Admin untuk mengelola akun Instruktur (CRUDS) dan mereset password Instruktur yang lupa password. Data Instruktur terdiri dari uname, password, nama, dan id_tele. Impor akun melalui berkas CSV memakai ketentuan yang sama dengan FR-20 sampai FR-22 pada sub-bab 3.3. Prioritas: High. 

###### **3.4.2 Stimulus/Response Sequences** 

- Admin membuka menu Kelola Instruktur → sistem menampilkan daftar Instruktur; 

   - Admin dapat memasukkan kata kunci untuk mencari. 

Page 16 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

- Admin memilih Tambah Akun Instruktur dan mengisi uname, password, nama, dan id_tele → sistem memeriksa kelengkapan data serta keunikan uname dan id_tele, lalu menyimpan akun dan data Instruktur. 

- Admin memilih Instruktur dan mengubah datanya → sistem memeriksa kelengkapan data dan keunikan id_tele, lalu menyimpan perubahan. 

- Admin memilih Hapus pada Instruktur → sistem menampilkan konfirmasi; setelah dikonfirmasi, sistem menghapus akun dan data Instruktur. 

- Instruktur lupa password dan menghubungi Admin → Admin memilih Reset Password dan memasukkan password baru → sistem menyimpan password baru. 

###### **3.4.3 Functional Requirements** 

|**Kode Kebutuhan**|**Deskripsi**<br>t|
|---|---|
|FR-23|Sistem harus menampilkan daftar Instruktur beserta nama, uname,<br>dan id_tele kepada Admin dan Super Admin.|
|FR-24|Sistem harus menyediakan pencarian akun Instruktur berdasarkan<br>kata kunci.|
|FR-25|Sistem harus mengizinkan Admin dan Super Admin menambahkan<br>akun Instruktur (uname, password, nama, id_tele) dengan validasi<br>kelengkapan data serta keunikan uname dan id_tele.|
|FR-26|Sistem harus mengizinkan Admin dan Super Admin mengubah data<br>Instruktur dengan validasi kelengkapan data dan keunikan id_tele.|
|FR-27|Sistem harus mengizinkan Admin dan Super Admin menghapus akun<br>dan data Instruktur setelah dialogkonfirmasi.|
|FR-28|Sistem harus mengizinkan Admin dan Super Admin mereset<br>password Instruktur yang lupa password dengan memasukkan<br>password baru.|



#### _3.5 Kelola Jadwal Mengajar (Admin dan Super Admin)_ 

###### **3.5.1 Description and Priority** 

Fitur bagi Admin dan Super Admin untuk mengatur hari mengajar setiap Asisten dan Instruktur (CRUDS). Hari yang tersedia hanya Senin sampai Sabtu; hari Minggu tidak ada makan siang. Data hari mengajar menjadi acuan utama validasi hak pengambilan makan siang dan sasaran notifikasi. Prioritas: High. 

###### **3.5.2 Stimulus/Response Sequences** 

- Admin membuka menu Kelola Jadwal Mengajar → sistem menampilkan daftar jadwal mengajar. 

- Admin memasukkan nama atau hari pada pencarian → sistem menampilkan jadwal yang sesuai. 

Page 17 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

- Admin memilih Tambah Jadwal Mengajar, memilih Asisten atau Instruktur dan hari mengajar (Senin sampai Sabtu) → sistem memeriksa kelengkapan data dan duplikasi hari mengajar, lalu menyimpan jadwal. 

- Admin mengubah hari mengajar pada jadwal tertentu → sistem memeriksa kelengkapan data dan duplikasi, lalu menyimpan perubahan. 

- Admin memilih Hapus pada jadwal → sistem menampilkan konfirmasi; setelah dikonfirmasi, sistem menghapus jadwal mengajar. 

###### **3.5.3 Functional Requirements** 

|**Kode Kebutuhan**|**Deskripsi**<br>t|
|---|---|
|FR-29|Sistem harus menampilkan daftar jadwal mengajar yang memuat<br>nama, jenis(Asisten atau Instruktur),dan hari mengajar.|
|FR-30|Sistem harus menyediakan pencarian jadwal mengajar berdasarkan<br>nama atau hari.|
|FR-31|Sistem harus mengizinkan Admin dan Super Admin menambahkan<br>jadwal mengajar (pasangan Asisten atau Instruktur dengan hari<br>mengajar).|
|FR-32|Sistem harus mencegah duplikasi hari mengajar untuk Asisten atau<br>Instrukturyangsama.|
|FR-33|Sistem harus mengizinkan Admin dan Super Admin mengubah hari<br>mengajarpadajadwalyangsudah tersimpan.|
|FR-34|Sistem harus mengizinkan Admin dan Super Admin menghapus<br>jadwal mengajar setelah dialogkonfirmasi.|
|FR-35|Sistem harus hanya menerima hari Senin sampai Sabtu sebagai hari<br>mengajar.|



#### _3.6 QR Harian Otomatis_ 

###### **3.6.1 Description and Priority** 

Fitur yang dijalankan otomatis oleh sistem untuk membuat satu QR Code harian yang digunakan bersama oleh semua Asisten dan Instruktur untuk mengambil makan siang. QR dibuat setiap pukul 07.00 WIB pada hari Senin sampai Sabtu, berlaku 24 jam sejak dibuat, dan tidak disimpan di basis data. Prioritas: High. 

###### **3.6.2 Stimulus/Response Sequences** 

- Pukul 07.00 WIB, sistem memeriksa hari; jika hari Minggu, sistem tidak membuat QR. 

- Jika hari Senin sampai Sabtu, sistem menghitung jumlah Asisten dan Instruktur yang berjadwal hari itu sebagai jumlah makan siang, lalu membuat QR harian secara langsung dan menetapkan masa berlaku 24 jam. 

Page 18 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

- Admin atau Super Admin membuka layar QR harian → aplikasi menampilkan QR yang sedang berlaku untuk dipindai. 

- Setelah 24 jam, QR kedaluwarsa otomatis. 

###### **3.6.3 Functional Requirements** 

|**Kode Kebutuhan**|**Deskripsi**<br>i|
|---|---|
|FR-36|Sistem harus membuat satu QR Code harian secara otomatis pada<br>pukul 07.00 WIB setiaphari Senin sampai Sabtu.<br>i|
|FR-37|Sistem tidak boleh membuatQR Codepada hari Minggu.|
|FR-38|Sistem harus menggunakan satu QR Code bersama untuk semua<br>Asisten dan Instruktur, berlaku 24 jam sejak dibuat, dan kedaluwarsa<br>otomatis setelahnya.<br>i|
|FR-39|Sistem tidak boleh menyimpan QR Code di basis data; muatan QR<br>harus bertanda tangan HMAC dan memuat tanggal berlaku sehingga<br>dapat diverifikasi server saat dipindai.|
|FR-40|Sistem harus menghitung jumlah Asisten dan Instruktur yang<br>berjadwalpada hari itu sebagaijumlah makan sianghari itu.|
|FR-41|Sistem harus menampilkan QR harian yang sedang berlaku pada<br>layar aplikasi Admin dan Super Admin agar dapat dipindai Asisten<br>dan Instruktur.|



#### _3.7 Pemindaian QR dan Status Pengambilan (Asisten dan Instruktur)_ 

###### **3.7.1 Description and Priority** 

Fitur utama bagi Asisten dan Instruktur untuk memindai QR Code harian dengan kamera smartphone guna mengambil makan siang. Sistem memvalidasi QR, hari mengajar hari ini (WIB), dan status belum mengambil sebelum mencatat status pengambilan hari ini. Pemindaian boleh dilakukan sebelum broadcast makan siang dikirim. Prioritas: High. 

###### **3.7.2 Stimulus/Response Sequences** 

- Pengguna memilih menu Scan → aplikasi meminta izin kamera (runtime permission) bila belum diberikan, lalu membuka pemindai. 

- Pengguna mengarahkan kamera ke QR → aplikasi membaca muatan QR dan mengirimkannya ke backend beserta token autentikasi. 

- Backend memeriksa berurutan: QR valid → pengguna berjadwal pada hari ini → pengguna belum mengambil hari ini. 

- Jika QR tidak valid → sistem menampilkan pesan "QR tidak valid". 

- Jika pengguna tidak berjadwal hari ini → sistem menampilkan pesan "Hari ini bukan jadwal Anda". 

Page 19 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

- Jika pengguna sudah mengambil hari ini → sistem menampilkan pesan bahwa makan siang sudah diambil hari ini. 

- Jika semua pemeriksaan lolos → sistem mencatat status sudah mengambil hari ini dan menampilkan pesan pengambilan berhasil. 

###### **3.7.3 Functional Requirements** 

|**Kode Kebutuhan**|**Deskripsi**<br>i|
|---|---|
|FR-42|Sistem harus meminta izin akses kamera secara runtime dan<br>menyediakan antarmukapemindaianQR bagi Asisten dan Instruktur.|
|FR-43|Sistem harus memvalidasi bahwa QR yang dipindai asli dan masih<br>berlaku berdasarkan waktu server WIB; jika tidak valid, sistem<br>menampilkanpesan "QR tidak valid".|
|FR-44|Sistem harus memvalidasi bahwa pengguna memiliki jadwal<br>mengajar pada hari ini (WIB); jika tidak, sistem menolak dan<br>menampilkanpesan "Hari ini bukanjadwal Anda".|
|FR-45|Sistem harus mencegah pengambilan ganda dengan satu jatah per<br>orang per hari dan menolak dengan pesan sudah mengambil makan<br>sianghari ini.|
|FR-46|Sistem harus mencatat status sudah mengambil hari ini (pasangan<br>uname dan tanggal). Pencatatan ini bukan logriwayatpengambilan.|
|FR-47|Sistem harus menampilkan umpan balik keberhasilan maupun pesan<br>alasanpenolakan secarajelas kepadapengguna.|
|FR-48|Sistem harus mengizinkan pemindaian QR sebelum broadcast makan<br>siangdikirim.|



#### _3.8 Informasi Pribadi dan Ganti Password (Asisten dan Instruktur)_ 

###### **3.8.1 Description and Priority** 

Fitur bagi Asisten dan Instruktur untuk melihat informasi miliknya sendiri dan mengganti password. Jika lupa password, pengguna menghubungi Admin untuk direset (sub-bab 3.3 dan 3.4). Prioritas: Medium. 

###### **3.8.2 Stimulus/Response Sequences** 

- Pengguna memilih menu Informasi → sistem mengambil data pengguna yang sedang login dan menampilkan nama, jenis, hari mengajar, dan status pengambilan hari ini. 

- Pengguna memilih menu Ganti Password dan memasukkan password lama dan password baru → sistem memeriksa password lama; jika benar, sistem menyimpan password baru dan menampilkan pesan berhasil; jika salah, sistem menampilkan pesan password lama salah. 

###### **3.8.3 Functional Requirements** 

###### **<mark>Kode Kebutuhan Deskripsi</mark>** 

Page 20 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

|FR-49|Sistem harus menampilkan nama, jenis (Asisten atau Instruktur), hari<br>mengajar, dan status pengambilan hari ini kepada pengguna yang<br>sedanglogin.|
|---|---|
|FR-50|Sistem harus membatasi tampilan informasi hanya pada data milik<br>penggunayangsedanglogin.<br>i|
|FR-51|Sistem harus menyediakan ganti password dengan memeriksa<br>password lama terlebih dahulu dan menolak bila password lama<br>salah.|



#### _3.9 Broadcast dan Notifikasi Berkala (Admin dan Super Admin)_ 

###### **3.9.1 Description and Priority** 

Fitur bagi Admin dan Super Admin untuk mengirim broadcast makan siang secara manual. Setelah broadcast dikirim, sistem mengirim notifikasi Firebase Cloud Messaging (FCM) setiap 1 jam hanya kepada Asisten dan Instruktur yang berjadwal pada hari itu dan belum mengambil makan siang. Prioritas: High. 

###### **3.9.2 Stimulus/Response Sequences** 

- Admin membuka menu Broadcast dan memilih Kirim Broadcast Makan Siang → sistem memulai pengiriman notifikasi berkala dengan interval 1 jam. 

- Sistem menentukan penerima (berjadwal hari ini dan belum mengambil), mengirim notifikasi "Makan siang sudah tersedia" lewat Firebase, dan mencatat log broadcast untuk setiap penerima. 

- Perangkat penerima menampilkan notifikasi meskipun aplikasi tidak dibuka. 

- Sistem menunggu 1 jam lalu mengulang selama QR belum kedaluwarsa dan masih ada penerima; jika tidak, sistem menghentikan pengiriman. 

###### **3.9.3 Functional Requirements** 

|**Kode Kebutuhan**|**Deskripsi**|
|---|---|
|FR-52|Sistem harus mengizinkan Admin dan Super Admin mengirim<br>broadcast makan siangsecara manual.<br>ii  i|
|FR-53|Sistem harus mengirim notifikasi Firebase setiap 1 jam setelah<br>broadcast makan siangdikirim.<br>ii|
|FR-54|Sistem harus menargetkan notifikasi hanya kepada Asisten dan<br>Instruktur yang berjadwal pada hari itu dan belum mengambil<br>makan siang.<br>i  ii|
|FR-55|Sistem harus menghentikan pengiriman notifikasi berkala saat QR<br>kedaluwarsa atau tidak ada lagipenerima.<br>ii|
|FR-56|Sistem harus mengirim notifikasi melalui FCM sehingga dapat<br>diterimaperangkat meskipun aplikasi tidak sedangdibuka.|
|FR-57|Sistem harus menyimpan dan memperbarui token Firebase<br>perangkat milikpengguna(tabelperangkat)saat login atau saat|



Page 21 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

token perangkat diperbarui. 

#### _3.10 Kelola Log Broadcast (Admin dan Super Admin)_ 

###### **3.10.1 Description and Priority** 

Fitur bagi Admin dan Super Admin untuk mengelola log broadcast (CRUDS). Log hanya dapat dilihat oleh Admin dan Super Admin. Log dibuat otomatis untuk setiap penerima saat notifikasi terkirim, dan dapat ditambahkan manual oleh Admin. Sistem tidak menyimpan log atau audit pengambilan makan siang; yang disimpan hanya status pengambilan hari ini (FR-46). Prioritas: High. 

###### **3.10.2 Stimulus/Response Sequences** 

- Admin membuka menu Log Broadcast dan memilih filter 1, 2, atau 3 bulan terakhir atau memasukkan nama atau hari secara manual → sistem menampilkan log yang sesuai. 

- Admin memilih Tambah Log, mengisi data log → sistem memeriksa kelengkapan lalu menyimpan log. 

- Admin memilih log dan mengubah keterangan → sistem menyimpan perubahan. 

- Admin memilih Hapus pada log → jika usia log di bawah 3 bulan, sistem menampilkan konfirmasi dan menghapus log setelah dikonfirmasi; jika tidak, sistem menolak penghapusan dan menampilkan pesan. 

- Sistem memeriksa umur log secara berkala dan menghapus otomatis log yang sudah lewat 3 bulan. 

###### **3.10.3 Functional Requirements** 

|**Kode Kebutuhan**|**Deskripsi**<br>i  i|
|---|---|
|FR-58|Sistem harus membuat log broadcast secara otomatis untuk setiap<br>penerima saat notifikasi terkirim, berisi uname penerima,<br>waktu_kirim,dan keterangan.<br>t|
|FR-59|Sistem harus menampilkan daftar log broadcast (penerima, waktu<br>kirim,keterangan)kepada Admin dan Super Admin.<br>i|
|FR-60|Sistem harus menyediakan pencarian log berdasarkan filter 1, 2, atau<br>3 bulan terakhir atau input nama atau hari secara manual.|
|FR-61|Sistem harus mengizinkan Admin dan Super Admin menambahkan<br>logbroadcast secara manual.|
|FR-62|Sistem harus mengizinkan Admin dan Super Admin mengubah<br>keterangan logbroadcast.|
|FR-63|Sistem harus mengizinkan penghapusan manual log broadcast hanya<br>bila usia log di bawah 3 bulan, dengan dialog konfirmasi;<br>penghapusan log yangberusia 3 bulan atau lebih harus ditolak.|



Page 22 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

|FR-64|Sistem harus menghapus otomatis log broadcast yang berusia lebih<br>dari 3 bulan secara berkala.|
|---|---|
|FR-65|Sistem harus membatasi akses log broadcast hanya untuk Admin dan<br>Super Admin.|



#### _3.11 Ringkasan Entitas Data_ 

Basis data relasional MySQL pada sistem ini mengelola lima entitas utama pada ERD dan empat tabel pendukung di luar ERD. Relasi antartabel dijaga oleh sistem dan tidak memakai 

foreign key. 

5. Akun: Menyimpan kredensial login (uname, pass [hash]). 

6. Admin: Menyimpan data pengelola (uname, nama_admin, no_tlpn, alamat, peran [Super Admin/Admin]). 

7. Asisten: Menyimpan data Asisten (uname, nama, id_tele). 

8. Instruktur: Menyimpan data Instruktur (uname, nama, id_tele). 

9. Jadwal: Menyimpan hari makan siang Senin sampai Sabtu (id_jadwal, hari). 

Tabel pendukung di luar ERD: 

10. penugasan_hari: Menyimpan hari mengajar tiap Asisten dan Instruktur (uname, id_jadwal). 

11. pengambilan_harian: Menyimpan status sudah mengambil hari ini (uname, tanggal); pasangan uname dan tanggal unik. Bukan log. 

12. perangkat: Menyimpan token Firebase tujuan notifikasi (uname, fcm_token). 

13. log_broadcast: Menyimpan log notifikasi (id_log, uname, waktu_kirim, keterangan). 

#### **4 External Interface Requirements** 

#### _4.1 User Interfaces_ 

- Seluruh UI dibangun dengan Jetpack Compose dan Material Design, mendukung orientasi potret. 

- Navigasi memakai Navigation Compose. Halaman utama: Login, Beranda Super Admin, Beranda Admin, Beranda Asisten, Beranda Instruktur, Kelola Akun Admin, Kelola Akun Asisten, Kelola Akun Instruktur, Impor CSV, Kelola Jadwal Mengajar, QR Harian, Scan QR, Informasi dan Ganti Password, Broadcast, dan Log Broadcast. 

- Menu dan tombol ditampilkan sesuai peran. 

- Pesan kesalahan ditampilkan berupa teks jelas di dekat field atau berupa Snackbar. 

- ● Aksi hapus selalu meminta konfirmasi, dan operasi jaringan menampilkan indikator loading. 

- Detail rancangan UI dituangkan dalam dokumen terpisah (mockup). 

Page 23 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

#### _4.2 Hardware Interfaces_ 

- Kamera smartphone untuk membaca QR Code, dengan izin kamera runtime. 

- Penyimpanan lokal perangkat untuk menyimpan template CSV dan membaca berkas CSV saat impor akun. 

- Koneksi jaringan Wi-Fi atau data seluler. 

#### _4.3 Software Interfaces_ 

Aplikasi Android terhubung ke backend REST API melalui Retrofit dengan payload data berformat JSON. Backend menangani proses autentikasi JWT, validasi logika bisnis, dan interaksi data dengan basis data relasional MySQL, serta terintegrasi dengan Firebase Cloud Messaging (FCM) API untuk menyalurkan push notification ke perangkat klien. 

#### _4.4_ 

|Fitur|Data Masukan|Data Keluaran|
|---|---|---|
|Autentikasi|Uname, password, refresh<br>token|Access token JWT, refresh<br>token, peran dan nama<br>pengguna|
|Kelola Akun Admin|Data akun Admin (uname,<br>password, nama_admin,<br>no_tlpn, alamat), kata<br>kunci pencarian|Daftar Admin, konfirmasi<br>operasi|
|Kelola Akun Asisten<br>dan Instruktur|Data akun (uname,<br>password, nama, id_tele),<br>kata kunci pencarian,<br>password baru, berkas CSV|Daftar akun, konfirmasi<br>operasi, template CSV|
|Kelola Jadwal<br>Mengajar|Asisten atau Instruktur, hari<br>mengajar (Senin sampai<br>Sabtu), kata kunci<br>pencarian|Daftar jadwal mengajar,<br>konfirmasi simpan/hapus|
|QR Harian Otomatis|Jadwal pembuatan pukul<br>07.00 WIB (Senin sampai<br>Sabtu)|QR harian bertanda tangan<br>berlaku 24 jam|
|Pemindaian QR dan<br>Status Pengambilan|Hasil decode QR, access<br>token pengguna|Pesan berhasil atau<br>penolakan, status<br>pengambilan hari ini|
|Informasi Pribadi dan<br>Ganti Password|Password lama dan<br>password baru|Nama, jenis, hari mengajar,<br>status pengambilan hari ini|
|Broadcast Makan<br>Siang|Perintah kirim dari Admin|Notifikasi FCM berkala, log<br>broadcast|
|Kelola Log Broadcast|Filter 1, 2, atau 3 bulan,<br>nama atau hari, data log<br>manual, keterangan|Daftar log broadcast,<br>konfirmasi operasi|



Page 24 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

#### _4.5 Communications Interfaces_ 

- Komunikasi aplikasi dan backend memakai HTTPS dengan format JSON. 

- Setiap request terproteksi menyertakan header Authorization: Bearer <access token>. 

- Notifikasi dikirim melalui protokol FCM. 

- Seluruh kata sandi dan token tidak boleh dikirim melalui koneksi tidak terenkripsi. 

#### **5 Other Nonfunctional Requirements** 

#### _5.1 Performance Requirements_ 

|Kode|Aktivitas|Batas Waktu|Kondisi Uji|
|---|---|---|---|
|NFR-01|Perpindahan antarhalaman<br>navigasi Jetpack Compose|1 detik<br>≤|Perangkat Android<br>minimal API 24 berjalan<br>normal|
|NFR-02|Pemindaian dan dekode<br>muatan QR Code oleh<br>kamera|1,5 detik<br>≤|Pencahayaan ruangan<br>normal dan kamera fokus|
|NFR-03|Proses validasi QR Code<br>dan pencatatan status<br>pengambilan makan siang<br>ke server|3 detik<br>≤|Koneksi internet stabil<br>dan server aktif|
|NFR-04|Proses autentikasi login<br>dan pembaruan access<br>token via refresh token|3 detik<br>≤|Koneksi internet stabil<br>dan server aktif|
|NFR-05|Pemrosesan pengiriman<br>broadcast message dari<br>Admin ke server dan<br>antrean FCM|3 detik<br>≤|Koneksi internet stabil<br>dan layanan FCM aktif|



#### _5.2 Safety Requirements_ 

- NFR-06: Sistem harus menerapkan pengecekan transaksi atomik di tingkat backend dan constraint unik pasangan (uname, tanggal) pada tabel pengambilan_harian untuk mencegah pengambilan ganda akibat pemindaian berulang atau race condition. 

- NFR-07: Seluruh validasi hari mengajar dan masa berlaku QR Code wajib menggunakan waktu server pada zona waktu WIB (UTC+7), bukan jam lokal perangkat pengguna yang dapat dimanipulasi. 

Page 25 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

- NFR-08: Sistem harus menampilkan dialog konfirmasi eksplisit sebelum menjalankan aksi penghapusan akun Admin, akun Asisten, akun Instruktur, jadwal mengajar, maupun log broadcast. 

- NFR-09: QR Code harian berlaku 24 jam sejak dibuat pukul 07.00 WIB; pemindaian QR Code yang sudah kedaluwarsa wajib ditolak oleh sistem. 

#### _5.3 Security Requirements_ 

- NFR-10: Seluruh komunikasi antara aplikasi Android dan backend REST API wajib menggunakan protokol HTTPS terenkripsi; kredensial dan token dilarang dikirim melalui jalur tidak terenkripsi. 

- NFR-11: Kata sandi pengguna wajib disimpan di basis data dalam bentuk hash satu arah menggunakan algoritma bcrypt dengan salt, dan dilarang disimpan sebagai teks biasa (plain text). 

- NFR-12: Sistem harus menggunakan JWT access token berumur 15 menit dan refresh token berumur 1 hari yang diverifikasi tanda tangan digital serta masa berlakunya pada setiap request terproteksi. Rahasia JWT, masa berlaku token, dan kredensial server Firebase hanya disimpan di berkas .env (tidak diunggah ke repositori); token Firebase perangkat disimpan di tabel perangkat. Refresh token bersifat stateless (tidak disimpan di basis data) dan kerahasiaannya wajib dijaga. 

- NFR-13: Backend wajib menerapkan otorisasi berbasis peran (Role-Based Access Control): mengembalikan HTTP 401 Unauthorized jika token tidak valid atau kedaluwarsa, dan HTTP 403 Forbidden jika pengguna mengakses endpoint di luar perannya (misalnya Admin mengakses endpoint khusus Super Admin, atau Asisten dan Instruktur mengakses endpoint pengelolaan). 

- NFR-14: Sistem tidak menyediakan pendaftaran mandiri; akun hanya dapat dibuat oleh Super Admin atau Admin. Akun Super Admin dibuat melalui seeding dengan kredensial awal dari berkas .env. 

- NFR-15: Muatan QR Code harian harus bertanda tangan HMAC yang diverifikasi server dan memuat tanggal berlaku sehingga tidak dapat dipalsukan atau ditebak; kunci HMAC disimpan di berkas .env. 

Page 26 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

- NFR-16: Asisten dan Instruktur hanya dapat mengakses informasi pribadi dan status pengambilan miliknya sendiri; log broadcast hanya dapat dilihat oleh Admin dan Super Admin. 

#### _5.4 Software Quality Attributes_ 

|Kode|Atribut Kualitas|Prioritas|Kriteria Uji|
|---|---|---|---|
|NFR-17|Usability|High|Minimal 4 dari 5 pengguna uji<br>(Admin, Asisten, dan Instruktur)<br>berhasil menyelesaikan alur utama<br>(login, kelola akun dan jadwal serta<br>broadcast untuk Admin; scan QR<br>pengambilan makan siang untuk<br>Asisten dan Instruktur) tanpa<br>bantuan teknis pada uji skenario<br>langsung.|
|NFR-18|Reliability|High|Seluruh data log broadcast, status<br>pengambilan, dan master data tetap<br>tersimpan utuh di MySQL setelah<br>server dimulai ulang, serta aplikasi<br>menampilkan pesan error yang jelas<br>saat koneksi internet terputus tanpa<br>mengalami crash.|
|NFR-19|Maintainability|Medium|Kode aplikasi Android menerapkan<br>pola arsitektur MVVM secara<br>konsisten dengan pemisahan layer<br>UI (Jetpack Compose), ViewModel,<br>dan Repository/API client,<br>diverifikasi melalui code review.|
|NFR-20|Testability|Medium|Setiap kebutuhan fungsional (FR-01<br>s.d. FR-65) memiliki minimal satu<br>kasus uji (test case) dengan masukan<br>dan keluaran terukur (target cakupan<br>100%).|
|NFR-21|Efficiency|High|Waktu respons transaksi utama<br>memenuhi batas waktu pada Bab 5.1<br>yang diuji melalui pencatatan waktu<br>(logging/stopwatch).|
|NFR-22|Portability|High|Aplikasi dapat dipasang dan berjalan<br>normal pada perangkat maupun<br>emulator Android versi 7.0 (API 24)<br>hingga versi terbaru dalam orientasi<br>potret.|



Page 27 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

#### **6 Other Requirements** 

#### _6.1 Database Persistence_ 

Seluruh data transaksi dan master (Akun, Admin, Asisten, Instruktur, Jadwal, serta tabel pendukung penugasan_hari, pengambilan_harian, perangkat, dan log_broadcast) wajib disimpan secara persisten pada basis data relasional MySQL di sisi server. QR Code harian tidak disimpan di basis data. Aplikasi Android dilarang terhubung langsung ke basis data maupun menggunakan Room sebagai penyimpanan utama; seluruh pertukaran data dilakukan melalui backend REST API. 

#### _6.2 Database Backup_ 

Pencadangan (backup) basis data MySQL dilakukan secara berkala melalui utilitas ekspor SQL (misalnya mysqldump/phpMyAdmin) dan disimpan di media penyimpanan terpisah dengan akses terbatas. File cadangan basis data maupun berkas konfigurasi rahasia (.env, service account Firebase) dilarang diunggah ke repositori publik; berkas contoh .env.example tanpa nilai rahasia disertakan di repositori API. 

#### _6.3 Ketentuan Hukum dan Kebijakan Akademik_ 

Pengembangan dan pengoperasian sistem mengacu pada Pedoman Project Akhir Pengembangan Aplikasi Mobile 2026 serta memperhatikan ketentuan Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi dalam pengelolaan data identitas asisten dan instruktur. 

#### **Appendix A: Glossary** 

- Access Token: Token JWT berumur pendek yang dikirim pada header Authorization: Bearer untuk mengakses endpoint REST API terproteksi. 

- Admin: Peran pengelola yang dibuat oleh Super Admin dan berwenang mengelola akun Asisten dan Instruktur, mengatur jadwal mengajar, mengirim broadcast makan siang, dan mengelola log broadcast. 

- API (Application Programming Interface): Antarmuka perangkat lunak yang menghubungkan aplikasi Android dengan layanan backend server. 

- Asisten: Mahasiswa atau tenaga pendamping dosen yang membantu pelaksanaan praktikum/perkuliahan dan berhak menerima jatah makan siang sesuai jadwal mengajarnya. 

Page 28 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

- Asisten dan Instruktur: Istilah kolektif bagi pengguna yang berhak mengambil makan siang sesuai hari mengajar. 

- Backend: Layanan sisi server yang menangani autentikasi, otorisasi peran, logika validasi pemindaian QR Code, pembuatan QR harian, notifikasi berkala, pengiriman notifikasi FCM, dan komunikasi dengan basis data MySQL. 

- bcrypt: Algoritma hashing kriptografis berbasis salt yang digunakan untuk mengamankan kata sandi pengguna di basis data. 

- Broadcast Makan Siang: Pengumuman ketersediaan makan siang yang dikirim secara manual oleh Admin atau Super Admin, lalu diikuti notifikasi FCM setiap 1 jam kepada Asisten dan Instruktur yang berjadwal hari itu dan belum mengambil. 

- CRUDS: Singkatan dari Create, Read, Update, Delete, dan Search; operasi pengelolaan data lengkap beserta pencarian. 

- CSV (Comma-Separated Values): Format berkas teks terstruktur yang digunakan untuk mengimpor akun Asisten dan Instruktur serta sebagai format template impor. 

- FCM (Firebase Cloud Messaging): Layanan pengiriman pesan lintas platform dari Google untuk mengirimkan notifikasi makan siang ke perangkat Android Asisten dan Instruktur. 

- FR (Functional Requirement): Kode identifikasi kebutuhan fungsional sistem (FR-01 s.d. FR-65). 

- HMAC (Hash-based Message Authentication Code): Tanda tangan digital yang dipakai server untuk memastikan QR Code harian asli dan masih berlaku. 

- Instruktur: Tenaga pengajar/pendamping praktikum di laboratorium yang berhak menerima jatah makan siang sesuai jadwal mengajarnya. 

- Jadwal Mengajar: Data hari mengajar (Senin sampai Sabtu) yang dimiliki setiap Asisten dan Instruktur sebagai syarat validasi pengambilan makan siang. 

- Jetpack Compose: Toolkit UI deklaratif modern berbasis Kotlin yang digunakan untuk membangun seluruh antarmuka aplikasi Android. 

Page 29 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

- JSON (JavaScript Object Notation): Format pertukaran data standar antara aplikasi Android dan backend REST API. 

- JWT (JSON Web Token): Standar token digital bertanda tangan untuk autentikasi dan identifikasi peran pengguna. 

- Log Broadcast: Catatan notifikasi makan siang yang terkirim kepada setiap penerima beserta waktu kirim (WIB), hanya dapat dilihat oleh Admin dan Super Admin. 

- MBG (Makan Bergizi Gratis): Program/jatah makan siang yang disediakan bagi asisten dan instruktur pada hari mengajar. 

- MVVM (Model-View-ViewModel): Pola arsitektur perangkat lunak Android yang memisahkan tampilan UI Compose dari pengelolaan state dan logika pengambilan data. 

- MySQL: Sistem manajemen basis data relasional (RDBMS) yang menyimpan seluruh data sistem di sisi server. 

- Navigation Compose: Pustaka navigasi resmi Jetpack Compose untuk mengelola perpindahan layar di dalam aplikasi Android. 

- NFR (Non-Functional Requirement): Kode identifikasi kebutuhan nonfungsional dan atribut kualitas sistem (NFR-01 s.d. NFR-22). 

- QR Code (Quick Response Code): Kode matriks dua dimensi harian yang dibuat otomatis oleh sistem pukul 07.00 WIB (Senin sampai Sabtu), berlaku 24 jam, dan dipindai oleh Asisten dan Instruktur untuk mencatat status pengambilan makan siang. 

- Refresh Token: Token khusus berlaku 1 hari yang digunakan untuk memperbarui Access Token yang telah kedaluwarsa tanpa perlu login ulang. 

- REST API: Arsitektur layanan web berbasis protokol HTTP/HTTPS untuk pertukaran data JSON. 

- Seeding: Proses pengisian data awal secara langsung ke basis data saat inisialisasi sistem, yaitu akun Super Admin dan data hari Senin sampai Sabtu pada tabel jadwal. 

- SRS (Software Requirement Specification): Dokumen spesifikasi kebutuhan perangkat lunak yang menjadi acuan pengembangan dan pengujian sistem. 

Page 30 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

- Super Admin: Peran dengan satu akun yang dibuat melalui seeding, memiliki kontrol penuh, dan menjadi satu-satunya yang dapat membuat akun Admin. 

- WIB (Waktu Indonesia Barat): Zona waktu acuan tunggal (UTC+7) yang digunakan server dalam menentukan hari mengajar, masa berlaku QR Code, dan waktu log broadcast. 

#### **Appendix B: System Design** 

Entity Relationship Diagram: 

##### Entity Relationship Diagram - MakanYuk 



<!-- Start of picture text -->
Akun<br>● uname : varchar(15) «PK»<br>pass: varchar(255)<br>十<br>Memiliki Memiliki<br>♀ ♀<br>Asisten Instruktur<br>● uname : varchar(15) «PK, FK» uname : varchar(15) «PK, FK»<br>Memiliki<br>nama: varchar(50) nama : varchar(50)<br>id_tele : varchar(20) «UK» id_ tele : varchar(20) «UK»<br>Memiliki<br>Memiliki<br>Admin<br>Of<br>● uname : varchar(15) «PK, FK» Jadwal<br>nama_admin: varchar(50) ● id_jadwal : int «PK»<br>no_tlpn : varchar(15) «UK»<br>hari : varchar(6)<br>alamat : varchar(255)<br>peran : enum('Super Admin','Admin')<br><!-- End of picture text -->

Use Case Diagram: 

Page 31 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 



<!-- Start of picture text -->
Use Case Diagram - MakanYuk (2/2): Pengelolaan Data<br>MakanYuk<br>Impor Akun dari CSV Kelola Akun Instruktur<br>Super Admin<br>trextends Lihat Akun Instruktur<br>Unduh Temptate CSV<br>Tambah Akun Instruktur<br>Keldšę Akun Atmin<br>Ubah Data Instruktur<br>Tambah Akun Admin (gextends einclude Konfirmasi Penghapusan Instruktur<br>Hapus Akup Instruktur<br>Ubah Dacextend<br>ende Reset Password Instruktur<br>Hapus Akun Admin<br>Cari Akun Instruktur<br>Cari Akun Admin<br>Kefolà-Akun Asisten<br>Kelola Jądwal Mengajar Lihat Akun Asisten<br>Tambah Akun Asisten<br>Tambah Jadwal Mengajar<br>Ubah Data Asisten<br>Ubah Jawęrextendsjar Konfirmasi Penghapusan Jadwal eextends einclude Konfirmasi Penghapusan Asisten<br>eincludes. Hapus Akun Asisten<br>Hapus Jadwíal Mengajar<br>Reset Password Asisten<br>Cari Jadwal Mengajar Cari Akun Asisten<br><!-- End of picture text -->

Page 32 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 



<!-- Start of picture text -->
Use Case Diagram - MakanYuk (1/2): Operasional Harian<br>MakanYuk<br>Log Broadcast<br>Lihat Log Broadcast<br>Super Admin Admin Penuna Tambah Log Broadcast (Manual)<br>Ubah Keterangan Log<br>Asisten extend eincludex Konfirmasi Penghapusan Log<br>Hapus Log Broądcast (Manual)<br>Instruktur<br>Hapus Log Otomatis<br>Cari Log Broadcast<br>QR dan Broadeast<br>Sistem Broadcast Makan Siang xincludes<br>«includes<br>Mengirim Notifikasi Berkala Mencatat Log Broadcast per Penerima<br>Memibuat QR Hacian Otomatis<br>Fiter Asisten dan Instruktur<br>Memindai QR<br>«include»<br>Melihat Informasi Sendiri<br>Mencatat Status Pengambilan<br>Mengganti Password<br>Menerima Notifikasi Makan Siang<br>Autentikasi<br>Login<br>Logout<br><!-- End of picture text -->



<!-- Start of picture text -->
Activity Diagram:<br><!-- End of picture text -->

###### Activity Diagram - Hapus Log Broadcast Otomatis 



<!-- Start of picture text -->
Memeriksa umur log secara berkala<br>tidak<br>ya Ada log yang sudah lewat 3 bulan?<br>Menghapus log tersebut Tidak ada tindakan<br><!-- End of picture text -->

Page 33 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 

Activity Diagram - Hapus Log Broadcast (Manual) 



<!-- Start of picture text -->
Admin / Super Admin Sistem<br>Membuka menu Log Broadcast<br>Memilih log yang akan dihapus<br>Memilih Hapus<br>Usia log di bawah 3 bulan?<br>tidak<br>Menolak penghapusan dan menampilkan pesan<br>Menampilkan konfirmasi penghapusan<br>ya tidak<br>Menghapus log Membatalkan penghapusan<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 34 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

##### Activity Diagram - Ubah Keterangan Log Broadcast 



<!-- Start of picture text -->
Admin / Super Admin Sistem<br>Membuka menu Log Broadcast<br>Memilih log yang akan diubah<br>Mengubah keterangan log<br>Menyimpan perubahan keterangan log<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

###### Activity Diagram - Tambah Log Broadcast (Manual) 



<!-- Start of picture text -->
Admin / Super Admin Sistem<br>Membuka menu Log Broadcast<br>Memilih Tambah Log<br>Memilih penerima serta mengisi waktu kirim dan keterangan<br>Menampilkan pesan kesalahan<br>Memeriksa kelengkapan data<br>data valid? -tidak<br>ya<br>Menyimpan log broadcast<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 35 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 



<!-- Start of picture text -->
Activity Diagram - Lihat dan Cari Log Broadcast<br>Admin / Super Admin Sistem<br>Membuka menu Log Broadcast<br>Memilih filter 1, 2, atau 3 bulan terakhir<br>Mencari berdasarkan hari atau nama?<br>ya<br>Memasukkan hari atau nama secara manual<br>Menampilkan log broadcast yang sesuai<br>Melihat log broadcast<br>Activity Diagram - Broadcast Makan Siang dan Notifikasi Berkala<br>Admin / Super Admin Sistem Asisten / Instruktur<br>Memea a east<br>Memili Kirim Broadcast Makan Siang<br>Memulai pengiriman notifikasi berkala (interval 1 jam)<br>Mengirim notifikasi "Makan siang sudah tersedia" lewat Firebase<br>Mencatat log broadcast untuk setiap penerima<br>Menerima notifikasi (tetap terlihat meski aplikasi tidak dibuka)<br>Menunggu 1 jam<br>=R belum kedaluwarsa dan masih ada penerim ya<br>Menghentikan pengiriman notifikasi<br><!-- End of picture text -->

Page 36 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

##### Activity Diagram - Pembuatan QR Harian Otomatis 



<!-- Start of picture text -->
Memulai pembuatan QR harian setiap pukul 07.00<br>Hari ini Senin sampai Sabtu?<br>tidak<br>Tidak membuat QR<br>Menghitung jumlah Asisten dan Instruktur yang punya jadwal mengajar hari ini<br>Menetapkan jumlah makan siang sesuai jumlah tersebut<br>Membuat QR harian secara langsung<br>Menetapkan masa berlaku QR 24 jam sejak dibuat<br>QR kedaluwarsa otomatis setelah 24 jam<br><!-- End of picture text -->

Page 37 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

Activity Diagram - Asisten / Instruktur Ganti Password 



<!-- Start of picture text -->
Asisten / Instruktur Sistem<br>Memilih menu Ganti Password<br>Memasukkan password lama dan password baru<br>Menampilkan pesan password lama salah<br>Memeriksa password lama<br>password lama benar? tidak<br>ya<br>Menyimpan password baru<br>↑<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

###### Activity Diagram - Asisten / Instruktur Melihat Informasi Sendiri 



<!-- Start of picture text -->
Asisten / Instruktur Sistem<br>Memilih menu Informasi<br>Mengambil data pengguna yang sedang login<br>Menampilkan nama, jenis, hari mengajar (dari jadwal), dan status pengambilan hari ini<br>Melihat informasi miliknya<br><!-- End of picture text -->

Page 38 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 



<!-- Start of picture text -->
Activity Diagram - Asisten / Instruktur Memindai QR<br>Asisten / Instruktur Sistem<br>Memilih menu Scan<br>Memindai QR dengan kamera di dalam aplikasi<br>QR valid?<br>tidak<br>Menampilkan pesan "QR tidak valid"<br>Punya jadwal mengajar pada hari pembuatan QR?<br>tidak<br>Menampilkan pesan "Hari ini bukan jadwal Anda"<br>Sudah mengambil makan siang hari ini?<br>ya<br>Menampilkan pesan sudah mengambil makan siang hari ini<br>Mencatat status sudah mengambil hari ini<br>Menampilkan pesan pengambilan berhasil<br>Melihat hasil pemindaian<br><!-- End of picture text -->

Page 39 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 



<!-- Start of picture text -->
Activity Diagram - Hapus Jadwal Mengajar<br>Admin / Super Admin Sistem<br>Membuka menu Kelola Jadwal Mengajar<br>Memilih jadwal yang akan dihapus<br>Memilih Hapus<br>Menampilkan konfirmasi penghapusan<br>ya Konuss tidak<br>Menghapus jadwal mengajar Membatalkan penghapusan<br>本<br>Menampilkan pesan berhasil<br>Activity Diagram - Ubah Jadwal Mengajar<br>Admin / Super Admin Sistem<br>Membuka menu Kelola Jadwal Mengajar<br>A<br>Memilih jadwal yang akan diubah<br>Mengubah hari mengajar<br>Menampilkan pesan kesalahan<br>Memeriksa kelengkapan data dan duplikasi hari mengajar<br>data valid? tidak<br>ya<br>Menyimpan perubahan jadwal mengajar<br>↑<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 40 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

###### Activity Diagram - Lihat dan Cari Jadwal Mengajar 



<!-- Start of picture text -->
Admin / Super Admin Sistem<br>Membuka menu Kelola Jadwal Mengajar<br>Menampilkan daftar jadwal mengajar<br>Mencari jadwal?<br>ya<br>Memasukkan nama atau hari secara manual<br>Menampilkan jadwal yang sesuai pencarian<br>Melihat jadwal mengajar<br>Activity Diagram - Tambah Jadwal Mengajar<br>Admin / Super Admin Sistem<br>Membuka menu Kelola Jadwal Mengajar<br>↑<br>Memilih Tambah Jadwal Mengajar<br>Memilih Asisten atau Instruktur dan hari mengajar (Senin sampai Sabtu)<br>Menampilkan pesan kesalahan<br>Memeriksa kelengkapan data dan duplikasi hari mengajar<br>data valid? tidak<br>ya<br>Menyimpan jadwal mengajar<br>↑<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 41 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 



<!-- Start of picture text -->
Activity Diagram - Impor Akun Asisten dan Instruktur dari CSV<br>Admin / Super Admin Sistem<br>Membuka menu Kelola Asisten atau Kelola Instruktur<br>Memilih Impor CSV<br>Sudah punya template CSV?<br>belum<br>Memilih Unduh Template CSV<br>Menyediakan file template CSV<br>个<br>Mengunduh dan menyimpan template di perangkat<br>Memilih file CSV dari perangkat<br>Membaca dan memeriksa seluruh baris (kolom uname, password, nama, id_tele, jenis)<br>ya Semua baris valid? tidak<br>Menyimpan semua akun serta data Asisten atau Instruktur sesuai kolom jenis Membatalkan seluruh impor<br>Menampilkan pesan berhasil Menampilkan pesan kesalahan<br>Activity Diagram - Reset Password Instruktur<br>Instruktur Admin / Super Admin Sistem<br>Lupa password dan menghubungi Admin / Super Admin<br>Membuka menu Kelola Instruktur<br>Memilih Instruktur yang lupa password<br>Memilih Reset Password<br>Memasukkan password baru untuk Instruktur<br>Menyimpan password baru<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 42 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 



<!-- Start of picture text -->
Activity Diagram - Hapus Akun Instruktur<br>Admin / Super Admin Sistem<br>Membuka menu Kelola Instruktur<br>A<br>Memilih Instruktur yang akan dihapus<br>Memilih Hapus<br>Menampilkan konfirmasi penghapusan<br>tidak<br>ya<br>Menghapus akun dan data Instruktur Membatalkan penghapusan<br>Menampilkan pesan berhasil<br>Activity Diagram - Ubah Data Instruktur<br>Admin / Super Admin Sistem<br>Membuka menu Kelola Instruktur<br>Memilih Instruktur yang akan diubah<br>Mengubah data Instruktur<br>Menampilkan pesan kesalahan<br>Memeriksa kelengkapan data dan keunikan id_tele<br>data valid? tidak<br>ya<br>Menyimpan perubahan data Instruktur<br>↑<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 43 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

###### Activity Diagram - Lihat dan Cari Akun Instruktur 



<!-- Start of picture text -->
Admin / Super Admin Sistem<br>Membuka menu Kelola Instruktur<br>Menampilkan daftar Instruktur<br>Mencari Instruktur?<br>ya<br>Memasukkan kata kunci pencarian<br>Menampilkan Instruktur yang sesuai kata kunci<br>Melihat data Instruktur<br>Activity Diagram - Tambah Akun Instruktur<br>Admin / Super Admin Sistem<br>Membuka menu Kelola Instruktur<br>Memilih Tambah Akun Instruktur<br>Mengisi uname, password, nama, dan id_tele<br>Menampilkan pesan kesalahan<br>Memeriksa kelengkapan data serta keunikan uname dan id_tele<br>data valid? -tidak<br>ya<br>Menyimpan akun dan data Instruktur<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 44 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

Activity Diagram - Reset Password Asisten 



<!-- Start of picture text -->
Asisten Admin / Super Admin Sistem<br>Lupa password dan menghubungi Admin / Super Admin<br>Membuka menu Kelola Asisten<br>↑<br>Memilih Asisten yang lupa password<br>Memilih Reset Password<br>奉<br>Memasukkan password baru untuk Asisten<br>Menyimpan password baru<br>Menampilkan pesan berhasil<br><!-- End of picture text -->



<!-- Start of picture text -->
Activity Diagram - Hapus Akun Asisten<br>Admin / Super Admin Sistem<br>Membuka menu Kelola Asisten<br>Memilih Asisten yang akan dihapus<br>Memilih Hapus<br>Menampilkan konfirmasi penghapusan<br>tidak<br>ya Konmpuns<br>Menghapus akun dan data Asisten Membatalkan penghapusan<br>A<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 45 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 



<!-- Start of picture text -->
Activity Diagram - Ubah Data Asisten<br>Admin / Super Admin Sistem<br>Membuka menu Kelola Asisten<br>Memilih Asisten yang akan diubah<br>Mengubah data Asisten<br>Menampilkan pesan kesalahan<br>Memeriksa kelengkapan data dan keunikan id_tele<br>data valid? tidak<br>ya<br>Menyimpan perubahan data Asisten<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 46 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

###### Activity Diagram - Lihat dan Cari Akun Asisten 



<!-- Start of picture text -->
Admin / Super Admin Sistem<br>Membuka menu Kelola Asisten<br>Menampilkan daftar Asisten<br>Mencari Asisten?<br>ya<br>Memasukkan kata kunci pencarian<br>Menampilkan Asisten yang sesuai kata kunci<br>Melihat data Asisten<br><!-- End of picture text -->



<!-- Start of picture text -->
Activity Diagram - Tambah Akun Asisten<br>Admin / Super Admin Sistem<br>Membuka menu Kelola Asisten<br>Memilih Tambah Akun Asisten<br>Mengisi uname, password, nama, dan id_tele<br>Menampilkan pesan kesalahan<br>Memeriksa kelengkapan data serta keunikan uname dan id_tele<br>data valid? -tidak<br>ya<br>Menyimpan akun dan data Asisten<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 47 of 53 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public 



<!-- Start of picture text -->
Activity Diagram - Hapus Akun Admin<br>Super Admin Sistem<br>Membuka menu Kelola Admin<br>Memilih Admin yang akan dihapus<br>Memilih Hapus<br>Menampilkan konfirmasi penghapusan<br>tidak<br>ya<br>K¿os<br>Menghapus akun dan data Admin Membatalkan penghapusan<br>Menampilkan pesan berhasil<br>Activity Diagram - Ubah Data Admin<br>Super Admin Sistem<br>Membuka menu Kelola Admin<br>Memilih Admin yang akan diubah<br>Mengubah data Admin<br>Menampilkan pesan kesalahan<br>Memeriksa kelengkapan data dan keunikan no_tlpn<br>data valid? tidak<br>ya<br>Menyimpan perubahan data Admin<br>Menampilkan pesan berhasil<br>SOFTWARE REQUIREMENT SPECIFICATION-v0.1 Public Page 48 of 5348 of 53 of 5353<br><!-- End of picture text -->



<!-- Start of picture text -->
Page 48 of 5348 of 53 of 5353<br><!-- End of picture text -->

###### Activity Diagram - Lihat dan Cari Akun Admin 



<!-- Start of picture text -->
Super Admin Sistem<br>Membuka menu Kelola Admin<br>Menampilkan daftar Admin<br>Mencari Admin?<br>ya<br>Memasukkan kata kunci pencarian<br>Menampilkan Admin yang sesuai kata kunci<br>Melihat data Admin<br>Activity Diagram - Tambah Akun Admin<br>Super Admin Sistem<br>Membuka menu Kelola Admin<br>A<br>Memilih Tambah Akun Admin<br>Mengisi uname, password, nama_admin, no_tlpn, dan alamat<br>Menampilkan pesan kesalahan<br>Memeriksa kelengkapan data serta keunikan uname dan no_tlpn<br>data valid? tidak<br>ya<br>Menetapkan peran akun sebagai Admin<br>Menyimpan akun dan data Admin<br>↑<br>Menampilkan pesan berhasil<br><!-- End of picture text -->

Page 49 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 



<!-- Start of picture text -->
Activity Diagram - Logout<br>Pengguna Sistem<br>Memilih menu Logout<br>Menghapus token akses dan refresh token dari perangkat<br>Mengarahkan ke halaman login<br>Activity Diagram - Login (Semua Peran)<br>Pengguna Sistem<br>Membuka halaman login<br>Memasukkan uname dan password<br>Menampilkan pesan login gagal<br>Memeriksa uname dan password<br>uname dan password valid? -tidak<br>ya<br>Menerbitkan access token dan refresh token<br>Menentukan peran akun<br>Asisten Peran akun? Super Admin / Admin<br>Instruktur<br>Mengarahkan ke menu Asisten Mengarahkan ke menu Instruktur Mengarahkan ke menu Admin<br><!-- End of picture text -->

Page 50 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

#### **Appendix C — Data Dictionary** 

Kamus data ini merinci kolom, kunci, dan aturan integritas untuk rancangan MakanYuk. Relasi antartabel mengacu pada ERD di Appendix B. Relasi dijaga oleh sistem (aplikasi) dan tidak memakai foreign key pada basis data. 

PK: Primary Key; AI: AUTO_INCREMENT; NN: NOT NULL; UQ: UNIQUE. Semua ID numerik menggunakan INT UNSIGNED. Nama tabel menggunakan huruf kecil. 

#### **_C.1 Tabel akun (AKUN)_** 

|**Nama kolom**|**Tipe data**|**Key / aturan**|**Keterangan**|
|---|---|---|---|
|uname|VARCHAR(15)|PK, NN|Nama pengguna untuk<br>login.|
|pass<br>**_.2 Tabel adm_**|VARCHAR(255)<br>**_in (ADMIN)_**|NN|Hash kata sandi; bukan<br>kata sandi asli.|
|**Nama kolom**|**Tipe data**|**Key / aturan**|**Keterangan**|
|uname|VARCHAR(15)|PK, NN|Identitas akun; merujuk<br>akun.uname.|
|nama_admin|VARCHAR(50)|NN|Nama lengkapAdmin.|
|no_tlpn|VARCHAR(15)|NN,UQ|Nomor telepon Admin.|
|alamat|VARCHAR(255)|NN|Alamat Admin.|
|peran|ENUM('Super<br>Admin','Admin')|NN|Peran akun pengelola.<br>Hanya satu akun Super<br>Admin, dibuat lewat<br>seeding.|



#### **_C.2 Tabel admin (ADMIN)_** 

#### **_C.3 Tabel asisten (ASISTEN)_** 

|**Nama kolom**|**Tipe data**|**Key / aturan**|**Keterangan**<br>i|
|---|---|---|---|
|uname|VARCHAR(15)|PK, NN|Identitas akun; merujuk<br>akun.uname.|
|nama|VARCHAR(50)|NN|Nama lengkapAsisten.|
|id_tele|VARCHAR(20)|NN,UQ|ID Telegram Asisten.|



Page 51 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

#### **_C.4 Tabel instruktur (INSTRUKTUR)_** 

|**Nama kolom**|**Tipe data**|**Key / aturan**|**Keterangan**<br>i|
|---|---|---|---|
|uname|VARCHAR(15)|PK, NN|Identitas akun; merujuk|
||||akun.uname.|
|nama|VARCHAR(50)|NN|Nama lengkap<br>Instruktur.|
|id_tele|VARCHAR(20)|NN,UQ|ID Telegram Instruktur.|



#### **_C.5 Tabel jadwal (JADWAL)_** 

|**Nama kolom**|**Tipe data**|**Key / aturan**|**Keterangan**|
|---|---|---|---|
|id_jadwal|INT UNSIGNED|PK,AI|Identitasjadwal.|
|hari|VARCHAR(6)|NN|Hari makan siang; hanya<br>Senin sampai Sabtu.<br>Hari Minggu tidak ada<br>makan siang.|



Tabel jadwal tidak memiliki kolom pemilik. Hari mengajar setiap Asisten dan Instruktur disimpan di penugasan_hari (C.6). 

#### **_C.6 Tabel penugasan_hari (PENUGASAN HARI)_** 

|**Nama kolom**|**Tipe data**|**Key / aturan**|**Keterangan**|
|---|---|---|---|
|uname|VARCHAR(15)|NN|Asisten atau Instruktur<br>yang mengajar; merujuk<br>akun.uname.|
|id_jadwal|INT UNSIGNED|NN|Hari mengajar; merujuk<br>jadwal.id_jadwal.|



#### **_C.7 Tabel pengambilan_harian (PENGAMBILAN HARIAN)_** 

|**Nama kolom**|**Tipe data**|**Key / aturan**|**Keterangan**|
|---|---|---|---|
|uname|VARCHAR(15)|PK (gabungan), NN|Asisten atau Instruktur|
||||yang sudah mengambil|
||||makan siang.|
|tanggal|DATE|PK(gabungan),NN|Tanggalpengambilan.|



Pasangan uname dan tanggal bersifat unik sehingga satu orang tidak dapat mengambil dua 

kali pada hari yang sama. Tabel ini hanya menyimpan status pengambilan hari ini dan bukan log pengambilan. 

#### **_C.8 Tabel perangkat (PERANGKAT)_** 

|**Nama kolom**|**Tipe data**|**Key / aturan**|**Keterangan**|
|---|---|---|---|
|uname|VARCHAR(15)|NN|Pemilik perangkat;<br>merujuk akun.uname.|
|fcm_token|VARCHAR(255)|NN|Token Firebase tujuan<br>notifikasi.|



Page 52 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

#### **_C.9 Tabel log_broadcast (LOG BROADCAST)_** 

|**Nama kolom**|**Tipe data**|**Key / aturan**|**Keterangan**<br>i|
|---|---|---|---|
|id_log|INT UNSIGNED|PK,AI|Identitas log.<br>ii|
|uname|VARCHAR(15)|NN|Penerima notifikasi;<br>merujuk akun.uname.|
|waktu_kirim|DATETIME|NN|Waktu notifikasi<br>terkirim.|
|keterangan|VARCHAR(255)|NULL|Keterangan log; dapat<br>diubah oleh Admin.|



Log dibuat otomatis per penerima saat notifikasi terkirim atau ditambahkan manual oleh 

Admin. Log berusia lebih dari 3 bulan dihapus otomatis oleh sistem. 

Page 53 of 53 

Public 

SOFTWARE REQUIREMENT SPECIFICATION-v0.1 

