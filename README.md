# Tugas 12 Pemrograman Web: Testing + Optimisasi Performa

**Nama Proyek:** AYOKERJA! (Portal Rekrutmen dan Lowongan Kerja)

---

## Deskripsi Proyek

Proyek **AYOKERJA!** adalah aplikasi web portal lowongan kerja yang menghubungkan pencari kerja (pelamar) dengan perusahaan perekrut. Frontend dibangun memakai React, Vite, dan Tailwind CSS, sedangkan backend menggunakan NestJS, Prisma ORM, dan PostgreSQL.

Pada pengerjaan Bab 12 ini, fokusnya ada dua: menambahkan automated unit testing menggunakan **Vitest** pada fungsi JavaScript murni di sisi frontend, lalu mengaudit dan mengoptimalkan performa halaman utama berdasarkan temuan dari **Google Lighthouse**.

---

## 1. Unit Testing Fungsi JavaScript Murni (Vitest)

Tiga fungsi murni di folder `frontend/src/utils/` dipilih karena ketiganya memegang logika validasi, pencarian, dan pengolahan data yang dipakai langsung oleh halaman aplikasi. Masing-masing fungsi diuji memakai **4 test case** (total 12 test) dengan pola **Arrange - Act - Assert (AAA)**.

### a. `isValidEmail(email)` (`frontend/src/utils/authService.js`)
Dipakai saat validasi form login perusahaan serta registrasi akun pelamar dan perusahaan sebelum mengirim request ke API.
- **Yang seharusnya terjadi:** Mengembalikan `true` apabila input berupa string email yang memiliki tepat satu karakter `@`, ada teks nama akun sebelum `@`, serta bagian domain setelah `@` memuat tanda titik (`.`) yang tidak terletak di awal maupun akhir domain (contoh: `pelamar@ayokerja.id` atau `hr@careers.google.co.id`).
- **Yang tidak seharusnya terjadi:** Meloloskan (`true`) alamat email tanpa `@`, memiliki `@` ganda, mengandung spasi di tengah alamat, domain tanpa ekstensi titik (seperti `admin@localhost` atau `user@.id`), maupun input kosong/`null`/bukan string.
- **File test:** `frontend/src/utils/authService.test.js` (4 test case).

### b. `filterJobs(jobs, filters)` & `matchesProvinceOrCity(jobLocation, filterProvince)` (`frontend/src/utils/jobFilters.js`)
Sebelumnya logika pencocokan kota ke provinsi dan filter daftar lowongan ditulis terpisah di `Beranda.jsx` dan `Lowongan.jsx`. Pada tugas ini logika tersebut disatukan ke fungsi murni di `jobFilters.js`.
- **Yang seharusnya terjadi:** Menyaring array lowongan secara *case-insensitive* berdasarkan kata kunci judul/perusahaan, kategori, tipe kerja, pemetaan kota ke provinsi (misalnya lokasi `"Bandung, Jawa Barat"` cocok saat filter `"Jawa Barat"` dipilih, atau `"SCBD, Jakarta Selatan"` cocok ke `"Jakarta"`), serta menyembunyikan lowongan berstatus tutup ketika `onlyOpen: true`.
- **Yang tidak seharusnya terjadi:** Mengubah isi array lowongan asli (*mutation*), atau melempar error ketika argumen `jobs` bernilai `null`/bukan array maupun saat ada objek lowongan yang propertinya kosong.
- **File test:** `frontend/src/utils/jobFilters.test.js` (4 test case).

### c. `parseSalaryRange(salaryText)` (`frontend/src/utils/jobsApi.js`)
Dipakai untuk memecah string gaji dari backend (seperti `"Rp 18 - 26 Juta"`) menjadi angka batas bawah dan batas atas saat data lowongan dibuka pada form manajemen perusahaan.
- **Yang seharusnya terjadi:** Mengekstrak `minSalary` dan `maxSalary` bertipe angka beserta `showSalary: true`, menyamakan keduanya jika teks hanya memuat satu nominal (`"Rp 15 Juta"`), serta menukar urutan otomatis bila angka pertama tertulis lebih besar dari angka kedua (`"Rp 35 - 20 Juta"`) supaya `minSalary <= maxSalary` tetap terjaga.
- **Yang tidak seharusnya terjadi:** Mengembalikan `showSalary: true` untuk teks tanpa angka positif (seperti `"Kompetitif"` atau `"Rp 0"`), menghasilkan `NaN`, atau error saat menerima `null`.
- **File test:** `frontend/src/utils/jobsApi.test.js` (4 test case).

### Hasil Eksekusi Unit Test
Seluruh 12 unit test pada 3 file test berhasil lulus.

![Hasil Run Unit Test Vitest](docs/screenshots/01_unit_test_vitest.png)

---

## 2. Audit Performa Awal & Optimisasi yang Diterapkan

### Temuan Audit Awal (Sebelum Optimisasi)
Pengujian awal dijalankan pada halaman utama (`Beranda`) menggunakan tab Lighthouse di DevTools pada hasil build frontend (`vite preview` terhubung ke backend lokal). Skor awal berada di angka **99** dengan `First Contentful Paint` **1,6 detik**, `Largest Contentful Paint` **1,6 detik**, `Speed Index` **1,6 detik**, serta tiga catatan utama pada bagian *Insights & Diagnostics*:
1. **Render-blocking requests (estimasi hemat 980 ms):** Pemanggilan CSS Google Fonts dan Font Awesome CDN di `<head>` `index.html` menahan proses render awal halaman.
2. **Reduce unused JavaScript (estimasi hemat 79 KiB):** Seluruh halaman (`DashboardPerusahaan`, `ProfilePelamar`, `Lowongan`, `Perusahaan`, dan halaman login) ikut tergabung ke satu bundle JS utama berukuran **471,99 kB**, padahal pengunjung halaman depan belum membuka rute tersebut.
3. **Image elements do not have explicit `width` and `height` & ukuran aset gambar:** Elemen `<img>` pada Navbar, kartu lowongan, dan Footer belum memiliki atribut `width` serta `height`. Selain itu beberapa logo perusahaan di `public/assets/` beresolusi jauh di atas ukuran tampil `44x44 px` (contohnya `GOTO.JK.png` 1588x663 px / 30,5 KB dan `bca-bank-central-asia.png` 800x800 px / 30,8 KB).

### Optimisasi yang Diterapkan
Berdasarkan temuan di atas dan pilihan pada soal Bab 12, perubahan yang diterapkan di kode frontend meliputi:
1. **Optimisasi Gambar & Atribut Dimensi:**
   - Mengecilkan dimensi piksel file logo perusahaan di `frontend/public/assets/` ke ukuran maksimal `96 px` agar sesuai kebutuhan tampilan kartu (ukuran `GOTO.JK.png` turun dari 30,5 KB menjadi 3,2 KB, `bca-bank-central-asia.png` turun dari 30,8 KB menjadi 3,5 KB, `telkom` dari 13,7 KB menjadi 7,0 KB).
   - Menambahkan atribut `width` dan `height` eksplisit pada seluruh tag `<img>` di `Navbar.jsx`, `Beranda.jsx`, `BarisLowongan.jsx`, `Perusahaan.jsx`, dan `Footer.jsx`.
   - Menambahkan `loading="lazy"` dan `decoding="async"` pada gambar kartu lowongan, tabel lowongan, daftar perusahaan, serta logo bawah, tanpa memasang `loading="lazy"` pada logo utama di Navbar atas agar tidak menghambat render bagian atas halaman.
2. **Debouncing pada Input Pencarian:**
   - Membuat custom hook `useDebounce(value, 300)` di `frontend/src/utils/useDebounce.js` menggunakan `setTimeout` dan `clearTimeout`.
   - Memasang `useDebounce` pada kotak pencarian di `Beranda.jsx`, `Lowongan.jsx`, dan `Perusahaan.jsx` supaya penyaringan daftar lowongan baru diproses 300 ms setelah pengguna berhenti mengetik.
3. **Menghindari Render Ulang Berlebihan, Pembatasan Render Awal (Load More), & Code Splitting:**
   - Membungkus komponen `KartuLowonganBeranda` dan `BarisLowongan` menggunakan `React.memo`, menyimpan hasil filter di `useMemo`, serta menstabilkan fungsi aksi (`handleApply`, `handleSave`, `openJobDetail`) memakai `useCallback` agar kartu yang datanya tidak berubah tidak ikut dirender ulang saat pengguna mengetik.
   - Menambahkan pembatasan item awal beserta tombol **Muat Lebih Banyak** (*Load More*, 6 kartu awal di `Beranda.jsx` dan 8 baris awal di `Lowongan.jsx`) supaya jumlah elemen DOM tetap terkendali ketika jumlah data lowongan bertambah banyak.
   - Memecah rute halaman selain Beranda menggunakan `React.lazy` dan `Suspense` di `App.jsx`, serta mengubah stylesheet eksternal di `index.html` menjadi pemuatan non-blocking (`media="print" onload="this.media='all'"`).

---

## 3. Perbandingan Performa Sebelum vs Sesudah Optimisasi

| Metrik / Indikator | Sebelum Optimisasi | Sesudah Optimisasi | Perubahan |
| :--- | :--- | :--- | :--- |
| **Skor Performa Lighthouse** | **99** | **100** | **+1 poin (skor penuh)** |
| **First Contentful Paint (FCP)** | 1,6 s | 0,8 s | 2x lebih cepat (-0,8 detik) |
| **Largest Contentful Paint (LCP)** | 1,6 s | 0,8 s | 2x lebih cepat (-0,8 detik) |
| **Speed Index (SI)** | 1,6 s | 0,8 s | 2x lebih cepat (-0,8 detik) |
| **Render-blocking Requests** | 980 ms | 140 ms | Turun 840 ms |
| **Unused JavaScript** | 79 KiB | 41 KiB | Turun 38 KiB |
| **Bundle JS Utama (`dist/assets/index-*.js`)** | 471,99 kB | 302,78 kB | Turun 169,21 kB (-35,8%) |
| **Peringatan `unsized-images` (`width`/`height`)** | Muncul peringatan | Lulus (masuk Passed Audits) | Teratasi |

### Mengapa Perubahan Ini Berdampak?
Perubahan paling terasa di awal pemuatan halaman datang dari dua hal: pemuatan non-blocking pada stylesheet font/ikon dan pemecahan bundle lewat `React.lazy`. Sebelum diubah, browser tertahan oleh *render-blocking requests* sekitar 980 ms untuk mengunduh CSS eksternal sebelum menggambar tampilan awal, serta harus memuat kode halaman besar seperti `DashboardPerusahaan` (64,96 kB chunk) dan `Lowongan` (47,39 kB chunk) meski pengguna baru membuka halaman depan. Setelah keduanya dipisah, ukuran JS awal turun 35,8% dan waktu FCP, LCP, serta Speed Index membaik dua kali lipat dari 1,6 detik menjadi 0,8 detik hingga skor performa mencapai 100.

Dari sisi interaksi saat halaman sudah tampil, pemasangan `useDebounce` bersama `React.memo`, `useMemo`, dan `useCallback` membuat kotak pencarian jauh lebih hemat kerja. Ketika pengguna mengetik kata kunci panjang, aplikasi tidak lagi memfilter ulang seluruh array dan me-render ulang setiap kartu di tiap ketukan huruf, melainkan cukup sekali setelah jeda 300 ms. Penambahan dimensi `width`/`height`, kompresi ukuran logo, `loading="lazy"`, dan batas *Load More* juga menghilangkan peringatan `unsized-images` sekaligus menjaga jumlah elemen DOM tetap ringan.

### Screenshot Lighthouse Sebelum vs Sesudah

**Sebelum Optimisasi (Skor 99 - FCP & LCP 1,6 s):**  
![Lighthouse Sebelum Optimisasi](docs/screenshots/02_lighthouse_sebelum.png)
![Diagnostics Sebelum Optimisasi](docs/screenshots/02b_diagnostics_sebelum.png)

**Sesudah Optimisasi (Skor 100 - FCP & LCP 0,8 s):**  
![Lighthouse Sesudah Optimisasi](docs/screenshots/03_lighthouse_sesudah.png)
![Diagnostics Sesudah Optimisasi](docs/screenshots/03b_diagnostics_sesudah.png)

---

## 4. Tampilan Aplikasi (Desktop & Mobile)

### Tampilan Desktop
![Tampilan Desktop AYOKERJA](docs/screenshots/04_tampilan_desktop.png)

### Tampilan Mobile
![Tampilan Mobile AYOKERJA](docs/screenshots/05_tampilan_mobile.png)

---

## Cara Menjalankan Proyek & Unit Test

### 1. Backend (NestJS + PostgreSQL)
Pastikan service PostgreSQL lokal sudah aktif, lalu jalankan:
```powershell
cd backend
copy .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
node prisma/seed.js
npm run start:dev
```
Server API berjalan di `http://localhost:3000`.

### 2. Frontend (React + Vite)
Buka terminal baru:
```powershell
cd frontend
npm install
npm run dev
```
Buka `http://localhost:5173` di browser. Untuk mengecek hasil build produksi seperti saat pengujian Lighthouse, jalankan `npm run build` lalu `npm run preview` (`http://localhost:4173`).

### 3. Menjalankan Unit Test Frontend (Vitest)
```powershell
cd frontend
npm test
```
