# MJBCourt

Aplikasi pemesanan lapangan olahraga: web untuk pengelola (owner), mobile untuk pelanggan, dengan satu API dan database.

## Fitur

- **Web (owner):** dashboard, data lapangan, jadwal, harga, pemesanan, pembayaran, rekening bank, laporan, dan profil.
- **Mobile (pelanggan):** daftar, login, booking, unggah bukti bayar, riwayat pemesanan, dan profil.
- **Lupa password:** email dikirim lewat Brevo.

## Teknologi

React + Vite (web), React Native + Expo (mobile), Node.js + Express (API), SQLite, JWT.

## Struktur

```
base_server/       API dan database
  server.js        titik masuk server
  make-owner.js    membuat akun owner
  src/routes/      endpoint API
  src/sql_scripts/ init.sql (skema dan data awal)
futsal-frontend/   web owner
futsal-mobile/     aplikasi pelanggan
```

## Cara menjalankan

Butuh Node.js dan npm.

### 1. Backend

```bash
cd base_server
npm install
```

Buat `base_server/.env`:

```env
PORT=3000
JWT_SECRET=isi-dengan-teks-panjang-dan-acak
JWT_EXPIRES_IN=1d
FRONTEND_ORIGIN=http://localhost:5173
SQLITE_DB_PATH=database.sqlite
BREVO_API_KEY=isi-api-key-brevo
BREVO_SENDER_EMAIL=email-pengirim-terverifikasi
```

```bash
npm run dev
```

### 2. Akun owner

Web tidak menyediakan pendaftaran. Akun owner dibuat lewat script (di folder `base_server`, setelah server pernah dijalankan):

```bash
node make-owner.js
```

```bash
atau pakai:
email : jumitatambunan@gmail.com
pw : 12345678
```

### 3. Web

Buat `futsal-frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:3000
```

```bash
cd futsal-frontend
npm install
npm run dev
```

Buka `http://localhost:5173`.

### 4. Mobile

```bash
cd futsal-mobile
npm install
npx expo start
```

Atur alamat API ke IP laptop (bukan `localhost`), dengan HP dan laptop di Wi-Fi yang sama. 

## Tim pengembang

S-1 Sistem Informasi, Universitas Mikroskil, Medan, 2026.

- Michael Nicholas Sirait
- Jumita Paulina Blanzesky Tambunan
- Boyris Lolodo Hutajulu