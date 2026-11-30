# Warung D’carik Soeper — Website Resmi & Dashboard Admin

Website resmi dan sistem manajemen konten untuk **Warung D’carik Soeper**, berlokasi di **Sanur Kaja, Denpasar Selatan, Bali**. Dibangun dengan konsep **Premium Black & White Liquid Glass UI**, folder menu kaca 3D, ikon kaca duotone kustom, serta dashboard admin real-time yang terhubung langsung ke **Firebase Authentication** dan **Cloud Firestore**.

---

## Fitur Utama

### Website Publik
- **Desain Black & White Liquid Glass UI**: Latar obsidian `#080808`, permukaan frosted glass dengan refleksi cahaya lembut, tipografi `Cormorant Garamond` + `Plus Jakarta Sans` + `JetBrains Mono` (angka tabular), dan responsif di mobile, tablet, serta desktop.
- **Beranda**: Hero section, Kategori Menu berbentuk **3D Liquid Glass Folder**, Best Seller, Special Offers & Paket Makanan, Tentang Restoran, Lokasi & Google Maps, dan Footer.
- **Halaman Menu (`/menu`)**: Pencarian menu real-time, filter kategori, filter menu promo, kartu paket makanan dengan perhitungan hemat, serta modal **Detail Menu** (harga normal, harga promo aktif, periode berlaku, status tersedia/habis).
- **Halaman About (`/about`) & Location (`/location`)**: Informasi profil restoran yang dapat diedit admin, peta Google Maps, dan tombol **Directions**.
- **Pemesanan via WhatsApp (Opsional)**: Dapat diaktifkan/nonaktifkan oleh admin. Menghitung total harga secara otomatis berdasarkan data promo valid di Firestore dan menyusun ringkasan pesanan ke WhatsApp restoran.

### Dashboard Admin (`/admin`)
- **Autentikasi Aman**: Login Email/Password dan Google Sign-In via Firebase Auth dengan proteksi rute dan verifikasi role `ADMIN`. Tidak ada registrasi admin publik.
- **Ringkasan Statistik Nyata**: Total menu, total kategori, menu aktif, menu habis, menu sedang promo, total paket, dan promo yang akan berakhir dalam 72 jam.
- **Manajemen Kategori**: CRUD kategori, slug URL, gambar sampul, urutan tampil, status aktif, dan proteksi penghapusan jika kategori masih dipakai oleh menu.
- **Manajemen Menu**: CRUD menu, kategori, harga positif Rupiah, preview gambar, toggle cepat Tersedia/Habis, Best Seller, Publikasi, serta penanda *Perlu Konfirmasi Admin* untuk teks buku menu yang belum terbaca.
- **Manajemen Diskon & Promo**: Diskon persentase (`1–100%`), potongan nominal (`Rp`), atau harga promo manual, dengan validasi tanggal mulai/berakhir otomatis.
- **Manajemen Paket Makanan**: Pembuat paket multi-menu + jumlah porsi, harga normal vs harga promo, periode promo, dan kalkulasi penghematan pelanggan.
- **Upload Gambar Hemat Biaya (Spark Plan)**: Kompresi client-side ke WebP (`max 1400px`) sebelum diunggah ke endpoint terautentikasi `/api/upload` (verifikasi token Firebase Auth + validasi magic bytes file), atau melalui URL HTTPS eksternal.
- **Pengaturan Website**: Nama restoran, tagline, logo, foto hero/about/location, deskripsi, alamat, URL Google Maps, nomor WhatsApp, toggle pemesanan WhatsApp, Instagram, dan jam operasional.

---

## Arsitektur Sistem

```mermaid
flowchart LR
  Pelanggan["Browser Pelanggan"] -->|HTTPS / SPA| App["React + Vite Frontend"]
  Admin["Browser Admin"] -->|Firebase Auth Token| App
  App -->|Read Public Active Data| Firestore["Cloud Firestore"]
  App -->|Admin CRUD + Rules Validation| Firestore
  App -->|POST /api/upload + Bearer ID Token| Express["Express Server (server.ts)"]
  Express -->|Verify JWT via Google JWKS + Magic Bytes| Uploads["Local /uploads/*.webp"]
```

---

## Teknologi yang Digunakan

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router DOM, Motion, Lucide React
- **Backend & Upload**: Node.js + Express (`server.ts`), verifikasi Firebase ID Token tanpa kunci privat statis
- **Database & Auth**: Cloud Firestore & Firebase Authentication (target Firebase Spark Plan)

---

## Struktur Folder

```text
├── firebase-blueprint.json   # Definisi skema entitas & path Firestore
├── firestore.rules           # Security Rules produksi (Eight Pillars)
├── firestore.indexes.json    # Composite index Firestore
├── storage.rules             # Aturan opsional jika Firebase Storage diaktifkan
├── firebase.json             # Konfigurasi Firebase Hosting & Rules
├── server.ts                 # Express server + Vite middleware + /api/upload
├── src/
│   ├── components/           # Navbar, Footer, MenuCard, GlassFolderCard, GlassIcons, dll.
│   ├── context/              # AuthContext & RestaurantContext
│   ├── lib/                  # Inisialisasi Firebase, error handler, kalkulasi promo & gambar
│   ├── pages/                # HomePage, MenuPage, AboutPage, LocationPage
│   └── pages/admin/          # AdminLoginPage, Overview, Categories, Menu, Promos, Packages, Settings
└── uploads/                  # Direktori penyimpanan gambar teroptimasi (WebP/JPG/PNG)
```

---

## Persiapan & Konfigurasi Firebase (Spark Plan)

### 1. Membuat & Menyiapkan Firebase Project
1. Buka [Firebase Console](https://console.firebase.google.com/) dan pilih/buat project.
2. Gunakan paket **Spark Plan (Gratis)** — tidak diperlukan upgrade ke Blaze untuk Authentication, Cloud Firestore, dan hosting frontend.

### 2. Mengaktifkan Authentication
1. Masuk ke **Authentication → Sign-in method**.
2. Aktifkan **Google** (untuk login admin via Google).
3. Untuk login **Email/Password** di `/admin/login`: klik **Add new provider → Email/Password → Enable → Save**.

### 3. Membuat Database Cloud Firestore
1. Masuk ke **Firestore Database → Create database**.
2. Pilih lokasi server terdekat (misal `asia-southeast2` Jakarta atau `asia-southeast1` Singapore).
3. Deploy file `firestore.rules` dan `firestore.indexes.json` ke project Anda.

### 4. Penyimpanan Gambar pada Spark Plan (Tanpa Upgrade Billing)
Firebase Storage pada project baru sering mewajibkan upgrade ke paket **Blaze (Pay-as-you-go)**. Agar biaya operasional tetap nol pada **Spark Plan**:
- Aplikasi ini secara default mengompresi gambar di browser menjadi **WebP** dan mengunggahnya melalui endpoint `/api/upload` di `server.ts` yang memverifikasi token admin Firebase dan memeriksa *magic bytes* file.
- Alternatif lain, admin dapat menempelkan **URL gambar HTTPS eksternal** (misalnya dari CDN atau object storage gratis) langsung di form upload tanpa menyimpan Base64 di Firestore.
- Jika suatu saat Anda memutuskan mengaktifkan Firebase Storage (Blaze), file `storage.rules` sudah disiapkan agar hanya admin terverifikasi yang dapat mengunggah/menghapus gambar.

### 5. Membuat Admin Pertama
1. Pastikan **Authentication → Users** memiliki akun admin Anda (atau login menggunakan email owner yang terdaftar di aturan keamanan).
2. Jika ingin menambah admin baru dengan Email/Password:
   - Buat user di **Firebase Console → Authentication → Users → Add user**.
   - Pastikan email user berstatus `email_verified: true`.
   - Tambahkan dokumen di Firestore pada koleksi `/admins/{uid}` berisi `{ uid, email, createdAt }` menggunakan admin utama, atau tambahkan email pada environment variable `ADMIN_EMAILS` untuk izin upload server.

---

## Menjalankan Secara Lokal (Windows PowerShell / macOS / Linux)

### Prasyarat Lingkungan Lokal
- **Node.js**: `v22.12+` / teruji di target **Node.js v26.13.0**
- **npm**: teruji di target **npm v11.20.0** (menggunakan `package-lock.json`)
- **Git**: `v2.56.0` (jika mengkloning dari repositori)
- Koneksi internet untuk mengakses **Cloud Firestore**, **Firebase Authentication**, **Google Fonts**, dan **Google Maps**.

### Langkah Instalasi di Windows PowerShell
1. Buka **PowerShell** dan arahkan ke folder hasil download / clone project ini.
2. Pastikan file konfigurasi `firebase-applet-config.json` tersedia di root project (sudah disertakan di source code).
3. *(Opsional)* Jika ingin menyesuaikan `PORT` atau daftar `ADMIN_EMAILS`, salin `.env.example` menjadi `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
   *(Di macOS/Linux gunakan `cp .env.example .env`)*.
4. Instal seluruh dependensi menggunakan `npm`:
   ```powershell
   npm install
   ```
5. Jalankan development server:
   ```powershell
   npm run dev
   ```
6. Buka browser dan akses:
   - Website publik: `http://localhost:3000`
   - Dashboard admin: `http://localhost:3000/admin`

### Catatan Keamanan Auth di Localhost
- `localhost` secara default sudah masuk dalam **Authorized Domains** Firebase Authentication. Jika mengakses lewat IP lain (mis. `127.0.0.1` atau IP LAN), tambahkan domain/IP tersebut di **Firebase Console → Authentication → Settings → Authorized domains**.
- Pastikan provider **Email/Password** dan/atau **Google** sudah aktif di **Firebase Console → Authentication → Sign-in method**.

---

## Deployment & Mode Produksi Lokal

### Opsi A: Full-Stack Node.js (Disarankan agar `/api/upload` aktif)

**Di Windows PowerShell:**
```powershell
npm run build
$env:NODE_ENV="production"
npm start
```

**Di macOS / Linux (Bash/Zsh):**
```bash
npm run build
NODE_ENV=production npm start
```

Server Express akan melayani hasil build `dist/`, endpoint `/api/upload`, serta folder gambar `/uploads` pada `http://localhost:3000` (atau port sesuai `process.env.PORT`).

### Opsi B: Firebase Hosting (Static Frontend + External HTTPS Image URLs)
1. Build aplikasi:
   ```powershell
   npm run build
   ```
2. Login dan deploy menggunakan Firebase CLI:
   ```powershell
   npm install -g firebase-tools
   firebase login
   firebase deploy --only hosting,firestore:rules,firestore:indexes
   ```
*(Catatan: Jika hanya menggunakan Firebase Hosting statis tanpa server Node.js, gunakan opsi **URL Gambar Eksternal** pada Dashboard Admin untuk foto menu, atau aktifkan Firebase Storage).*

---

## Ringkasan Security Rules (`firestore.rules`)

- **Default Deny**: Semua koleksi yang tidak didefinisikan secara eksplisit ditolak.
- **Public Read Terbatas**: Pengunjung publik hanya dapat membaca dokumen dengan `isActive == true` pada `categories`, `menu_items`, `promotions`, `packages`, serta dokumen tunggal `site_settings/main`. Koleksi `/admins` dan `/users` tertutup dari akses publik.
- **Admin-Only Write**: Seluruh operasi tulis (`create`, `update`, `delete`) memerlukan `request.auth != null`, `email_verified == true`, dan status admin terverifikasi.
- **Validasi Ketat & Anti-Tampering**:
  - `keys().hasOnly(...)` mencegah penyisipan *shadow fields*.
  - Harga menu wajib bernilai positif (`price > 0`), persentase diskon dibatasi `1–100%`, harga promo paket tidak boleh melebihi harga normal.
  - Timestamps `createdAt` dan `updatedAt` divalidasi langsung terhadap `request.time`.

---

## Troubleshooting

- **Error `auth/operation-not-allowed` saat login Email/Password**: Aktifkan provider **Email/Password** di Firebase Console → Authentication → Sign-in method, atau gunakan tombol **Masuk dengan Akun Google Admin**.
- **Error `Missing or insufficient permissions`**: Pastikan akun yang login memiliki `email_verified == true` dan terdaftar sebagai admin. Periksa juga apakah `firestore.rules` sudah di-deploy.
- **Gambar gagal diunggah**: Pastikan format file adalah JPG, JPEG, PNG, atau WebP dan ukuran sumber di bawah 10 MB. Jika berjalan di hosting statis murni tanpa `server.ts`, gunakan opsi **Gunakan URL Eksternal**.
