# MJB Court Mobile

Aplikasi pelanggan MJB Court menggunakan Expo SDK 58, React Native, TypeScript, React Navigation, Axios, AsyncStorage, dan Expo Image Picker.

## Menjalankan aplikasi

1. Pastikan backend `base_server` sudah berjalan pada port `3000`.
2. Masuk ke folder `futsal-mobile`.
3. Install dependensi:

   ```bash
   npm install
   ```

4. Salin `.env.example` menjadi `.env`.
5. Atur `EXPO_PUBLIC_API_BASE_URL`:
   - Android Emulator: `http://10.0.2.2:3000`
   - iOS Simulator: `http://localhost:3000`
   - HP fisik: `http://IP_LAN_KOMPUTER:3000` (HP dan komputer harus satu Wi-Fi).
6. Jalankan:

   ```bash
   npx expo start
   ```

## Integrasi akun

Mobile memakai endpoint `/api/auth/login` dan `/api/auth/register` dari backend yang sama dengan `futsal-frontend`. Data pengguna disimpan di tabel `users` pada SQLite yang sama. Mobile hanya menerima role `customer`; web pengelola tetap dibatasi untuk role `owner`. Ini menjaga batas hak akses antar-client.

## Alur yang tersedia

- Welcome, Register, Login, dan penyimpanan sesi JWT di AsyncStorage.
- Daftar lapangan dari REST API, pencarian, dan pull-to-refresh.
- Detail lapangan, pilihan tanggal tiga hari, durasi, dan ketersediaan jadwal.
- Checkout dengan metode Transfer Bank atau Bayar di Tempat.
- Pembayaran transfer dengan countdown 10 menit yang disinkronkan dari waktu server (`GET /api/time`) dan unggah bukti gambar.
- My Book, detail booking, pembatalan maksimal sampai satu jam sebelum jadwal.
- Profil, ubah data akun, ubah password, dan logout.
- Status refund ditampilkan setelah petugas memprosesnya.

## Catatan rekening

Rekening bank tidak di-hardcode. Owner dapat menambah rekening melalui `POST /api/owner/bank-accounts` dengan token owner dan JSON:

```json
{
  "bank_name": "BCA",
  "account_number": "nomor rekening resmi",
  "account_holder": "nama pemilik rekening"
}
```

Daftar rekening aktif dibaca mobile dari `GET /api/customer-payments/banks`.

## Catatan jaringan

`10.0.2.2` hanya untuk Android Emulator. Jika menjalankan aplikasi di perangkat fisik, alamat `localhost` atau `10.0.2.2` tidak menunjuk ke komputer backend. Gunakan alamat IPv4 komputer yang satu jaringan dengan HP.
