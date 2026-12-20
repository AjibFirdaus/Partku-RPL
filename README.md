# PartKu

Sistem informasi toko part komputer: stok, pembelian dari supplier, dan penjualan di kasir (Tubes RPL kelas B).
Node.js + TypeScript, Express 5, Nunjucks, Prisma 7, PostgreSQL. Dokumen lengkap ada di `docs/`.

Status: kerangka repo (Sprint 0). Sudah ada shell layout, tema Terang dan Gelap, font lokal, halaman galat, halaman
komponen, skema basis data (draf), dan data seed. Login, barang, kasir, dan lainnya dikerjakan mulai Sprint 1.

## Kebutuhan

- Node.js 22 atau lebih baru
- PostgreSQL (diuji di versi 16)

## Menjalankan dari nol

1. Buat dua basis data (misalnya lewat `psql -U postgres`):

   ```sql
   CREATE DATABASE partku;
   CREATE DATABASE partku_test;
   ```

2. Salin `.env.example` ke `.env`, lalu sesuaikan `DATABASE_URL` dan `TEST_DATABASE_URL` dengan user dan password PostgreSQL Anda.

3. Pasang dependensi (otomatis menjalankan `prisma generate`):

   ```bash
   npm install
   ```

4. **Sekali saja:** buat migrasi awal. Folder `prisma/migrations` belum disertakan karena migrasi harus dibuat dari
   `schema.prisma` yang sudah final (OKY-05). Buat dulu tanpa menerapkan:

   ```bash
   npx prisma migrate dev --create-only --name init
   ```

   Buka `prisma/migrations/<waktu>_init/migration.sql`, tambahkan di baris paling akhir:

   ```sql
   ALTER TABLE "products" ADD CONSTRAINT "products_stok_nonnegatif" CHECK ("stok" >= 0);
   ```

   Lalu terapkan dengan `npm run db:migrate` dan commit folder `prisma/migrations`.

5. Isi data seed, lalu jalankan:

   ```bash
   npm run db:seed
   npm run dev
   ```

   Buka http://localhost:3000. Setelah langkah 4 selesai, `npm run db:reset` mengosongkan basis data dan mengisi seed lagi kapan saja.

## Halaman yang tersedia

| Alamat | Isi |
|---|---|
| `/dashboard` | Halaman awal (masih kerangka, dikerjakan di Sprint 2) |
| `/dev/komponen` | Token dan komponen di dua tema; hanya saat pengembangan |
| `/health` | Memeriksa koneksi ke PostgreSQL |
| alamat lain di menu | Menampilkan halaman 404 sampai modulnya dibuat |

Akun seed: `admin` / `admin123` (Admin), `kasir1` / `kasir123` (Kasir). Ganti sebelum demo online.
Sebelum login selesai, peran untuk melihat menu diatur lewat `DEV_ROLE` (`admin` atau `kasir`) di `.env`.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server dengan muat ulang otomatis |
| `npm start` | Server tanpa muat ulang |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm test` | Vitest (unit dan integrasi, memakai `partku_test`) |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:seed` | Mengisi data seed (menolak bila sudah ada data) |
| `npm run db:reset` | Mengosongkan basis data, menerapkan migrasi, lalu seed |
| `npm run db:studio` | Prisma Studio |

`prisma migrate reset` di Prisma 7 tidak menjalankan seed sendiri, karena itu `db:reset` memanggil `prisma db seed` setelahnya.

## Struktur

```text
prisma/         schema.prisma (draf), seed.ts, seed-data.ts
src/app.ts      Express: middleware, keamanan, rute
src/config/     env, konstanta status, menu per peran
src/lib/        prisma, format Rupiah dan tanggal, ikon Lucide, peta badge
src/middleware/ dev-user (sementara), shell, halaman galat
src/modules/    satu modul satu folder; service memegang aturan bisnis
src/views/      layouts, components (makro), pages, errors, dev
public/         css (tokens.css, app.css, fonts.css), js (theme.js, shell.js), fonts
tests/          unit dan integration
docs/           paket dokumen (01 sampai 11)
```

## Yang masih sementara

- `src/middleware/dev-user.ts` memberi pengguna tiruan. Aplikasi menolak jalan dengan `NODE_ENV=production` selama berkas ini dipakai. Ganti dengan sesi login, `requireLogin`, dan `requireRole` di KTA-04.
- Menu Keluar belum ada di top bar (menunggu KTA-04).
- CSRF, `express-session`, dan `express-rate-limit` belum dipasang. Untuk CSRF pilih paket yang masih dipelihara (`csurf` sudah ditinggalkan; `csrf-csrf` salah satu kandidat, cek dulu statusnya).
- Prisma dipin ke 7.10.1. Jangan jalankan `npm install prisma` tanpa versi: tag `latest` di npm saat ini menunjuk ke 8.0.0-rc.

## Aturan UI

Semua warna, ukuran huruf, spasi, dan radius berasal dari `tokens.css` (`docs/07-frontend-anti-slop.md`). Pemeriksaan
otomatis ada di 07 §11. Dua hasil yang sah: `box-shadow` pada drawer menu (elemen melayang) dan `font-family` di `fonts.css` (`@font-face`).
