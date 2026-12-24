# PartKu

Sistem informasi toko part komputer: stok, pembelian dari supplier, dan penjualan di kasir (Tubes RPL kelas B).
Node.js + TypeScript, Express 5, Nunjucks, Prisma 7, PostgreSQL. Dokumen lengkap ada di `docs/`.

Status: Sprint 1 berjalan. Sudah ada shell layout, tema Terang dan Gelap, font lokal, halaman galat, halaman komponen,
skema basis data (draf), data seed, **login** (KTA-04), dan **modul Inventory** (KTA-05 dan KTA-06): daftar barang dengan
pencarian langsung, tambah dan ubah barang, gambar barang (unggah satu berkas lokal), nonaktifkan, detail dengan riwayat mutasi,
penyesuaian stok, dan kategori. Tema Gelap memakai revisi token warna dari tim; tema Terang dipertahankan.
Modul **Sales** (KTA-07 sampai KTA-09): halaman Kasir dengan pencarian langsung dan keranjang, simpan transaksi atomik dengan
nomor `TRX-YYYYMMDD-NNNN`, nota cetak, dan riwayat penjualan. Void, pembelian, dashboard, laporan, dan pengguna menyusul.

## Kebutuhan

- Node.js 22 atau lebih baru
- PostgreSQL (diuji di versi 16)

## Menjalankan dari nol

1. Buat dua basis data (misalnya lewat `psql -U postgres`):

   ```sql
   CREATE DATABASE partku;
   CREATE DATABASE partku_test;
   ```

2. Salin `.env.example` ke `.env`, lalu sesuaikan:
   - `DATABASE_URL` dan `TEST_DATABASE_URL`: user dan password PostgreSQL Anda.
   - `SESSION_SECRET`: teks acak minimal 32 karakter. Buat dengan
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Aplikasi menolak jalan tanpa nilai ini.

3. Pasang dependensi (otomatis menjalankan `prisma generate`):

   ```bash
   npm install
   ```

4. Terapkan migrasi yang sudah disertakan (migrasi awal dan kolom `gambar` barang):

   ```bash
   npx prisma migrate deploy
   ```

   Folder `public/uploads/` dibuat otomatis saat gambar barang pertama diunggah dan tidak ikut git. Backup basis data perlu
   menyertakan folder itu bila gambar ingin dipertahankan.

5. Isi data seed, lalu jalankan:

   ```bash
   npm run db:seed
   npm run dev
   ```

   Buka http://localhost:3000 dan masuk dengan akun seed di bawah. Setelah langkah 4 selesai, `npm run db:reset` mengosongkan basis data dan mengisi seed lagi kapan saja.

## Halaman yang tersedia

| Alamat | Isi |
|---|---|
| `/login` | Masuk (P01). Tamu hanya bisa membuka halaman ini |
| `/barang` | Daftar barang: cari (SKU, nama, merek, spesifikasi), filter kategori dan status, urut, paginasi, thumbnail gambar. Admin dan Kasir |
| `/barang/tambah`, `/barang/:id/ubah` | Form barang termasuk unggah gambar opsional (Admin) |
| `/barang/:id` | Detail dengan gambar, riwayat mutasi stok, penyesuaian stok dan nonaktifkan (Admin) |
| `/kategori` | Kelola kategori (Admin) |
| `/dashboard` | Halaman awal Admin (masih kerangka, dikerjakan di Sprint 2) |
| `/kasir` | Kasir (P12): cari barang, keranjang, bayar tunai, simpan dan cetak nota. Admin dan Kasir; butuh JavaScript |
| `/kasir/cari?q=` | Pencarian untuk Kasir (JSON, tanpa harga beli) |
| `/penjualan` | Riwayat penjualan per tanggal (P13). Kasir hanya transaksinya sendiri |
| `/penjualan/:id` | Detail transaksi dan nota (P14). Kasir hanya miliknya; `?cetak=1` membuka dialog cetak |
| `/dev/komponen` | Token dan komponen di dua tema; hanya Admin dan hanya saat pengembangan |
| `/health` | Memeriksa koneksi ke PostgreSQL; terbuka tanpa login |
| Pembelian, Laporan, Pengguna | Halaman 404 sampai modulnya dibuat |

Akun seed: `admin` / `admin123` (Admin), `kasir1` / `kasir123` (Kasir). Ganti sebelum demo online.
Username tidak membedakan huruf besar dan kecil; simpan username dalam huruf kecil saat menambah pengguna.

Aturan login (FR-AUTH-01..04): pesan gagal selalu "Username atau password salah." (tidak menyebut mana yang salah, akun
nonaktif sama), 5 percobaan gagal per menit per IP, ID sesi diganti saat masuk, sesi berakhir setelah
`SESSION_TIMEOUT_MENIT` (bawaan 120) tanpa aktivitas, dan akun yang dinonaktifkan langsung kehilangan akses. Kasir yang
membuka alamat khusus Admin mendapat halaman 403; pengguna yang belum masuk diarahkan ke `/login`.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server dengan muat ulang otomatis |
| `npm start` | Server tanpa muat ulang |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm test` | Menerapkan migrasi ke `partku_test` (`db:test:setup`), lalu Vitest (unit dan integrasi) |
| `npm run db:test:setup` | Hanya menerapkan migrasi ke `partku_test` |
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
src/middleware/ auth (login dan peran), session, csrf, shell, halaman galat
src/modules/    satu modul satu folder; service memegang aturan bisnis (auth, inventory, shared/StockService)
src/views/      layouts, components (makro), pages, errors, dev
public/         css (tokens.css, app.css, fonts.css), js, fonts, uploads/products (gambar barang, tidak ikut git)
tests/          unit dan integration
docs/           paket dokumen (01 sampai 11)
```

## Yang masih sementara

- Halaman `/dashboard` hanya kerangka; Pembelian, Laporan, dan Pengguna menampilkan 404 sampai dibuat. Void transaksi (tombol di nota) dikerjakan di KTA-12.
- Token kirim ganda di Kasir disimpan di memori proses (`docs/05` ADR-012): benar untuk satu proses Node. Bila aplikasi dijalankan lebih dari satu proses, pindahkan ke basis data.
- Kolom Referensi di riwayat mutasi sudah bertaut ke nota (untuk Admin); tautan ke PO menunggu KTA-11.
- Gambar barang disimpan di disk lokal `public/uploads/products/` (bukan object storage), maksimal 2 MB per berkas. Cocok untuk satu proses/satu toko; backup harus menyertakan folder `public/uploads/` (ADR-013). Catatan: `vitest.config.ts` memuat `.env` otomatis agar `TEST_DATABASE_URL` dipakai.
- Penyimpanan sesi di memori: sesi hilang saat server dimulai ulang. Cukup untuk demo; opsi `connect-pg-simple` ada di `docs/05` §9.
- `NODE_ENV=production` lewat http: cookie sesi tidak diberi `Secure` (otomatis hanya untuk HTTPS). Untuk HTTPS di belakang proxy, atur `trust proxy`.
- Prisma dipin ke 7.10.1. Jangan jalankan `npm install prisma` tanpa versi: tag `latest` di npm saat ini menunjuk ke 8.0.0-rc.

## Aturan UI

Semua warna, ukuran huruf, spasi, dan radius berasal dari `tokens.css` (`docs/07-frontend-anti-slop.md`). Pemeriksaan
otomatis ada di 07 §11. Hasil yang sah: `box-shadow` pada drawer, menu pengguna, dan toast (elemen melayang), serta `font-family` di `fonts.css` (`@font-face`) dan `.nota` (satu-satunya pemakaian huruf kode di luar `.kode`, 06 §3).

## Git

```bash
git init -b main
git add .
git commit -m "chore: kerangka repo PartKu"
git branch dev
git remote add origin <alamat-repo-github>
git push -u origin main dev
```

Cabang `main` hanya diubah lewat PR dari `dev`. Format commit: `jenis(modul): deskripsi` (lihat `docs/10-team-workflow.md` §6).

## Aturan stok

`products.stok` hanya ditulis oleh `src/modules/shared/stock.service.ts` (BR-10, ADR-002). Fungsi `tambahStok`, `kurangiStok`,
dan `sesuaikanStok` menerima `tx` (transaksi Prisma) supaya penjualan, pembelian, dan void menyatukannya dalam satu
transaksi. Pemeriksaan (TC-NFR-12): `grep -rn "decrement" src --exclude-dir=generated | grep -v stock.service` harus kosong (folder `generated` berisi kode Prisma, bukan kode kita). Satu pengecualian yang
disengaja: `prisma/seed.ts` menulis stok awal langsung dan mencatat mutasinya sendiri.
