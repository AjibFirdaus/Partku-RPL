# 01 — Project Brief

**Versi:** 0.3 (20 Des 2026, basis data diganti ke PostgreSQL) · **Pemilik:** Ketua (Project Manager & Lead Developer) · **Status:** Draft, perlu disepakati tim

Dokumen ini menjawab satu pertanyaan: *apa yang kita bangun, untuk siapa, dan sampai mana.* Semua dokumen lain turun dari sini.

---

## 1. Ringkasan

**PartKu** (nama sementara) adalah sistem informasi berbasis web untuk toko part komputer (komponen dan aksesori PC) skala kecil. Sistem mencatat barang masuk dari supplier, stok di rak, dan penjualan di kasir dalam satu alur, sehingga angka stok di layar sama dengan stok di rak.

**Latar belakang (asumsi tim, belum divalidasi dengan toko nyata):**

- Stok dicatat di buku dan sering tidak cocok dengan isi rak.
- Kasir sulit memastikan part yang saling cocok (misalnya socket prosesor dengan motherboard, tipe RAM), karena spesifikasi tidak tercatat di sistem.
- Pemilik baru tahu barang habis saat pelanggan menanyakannya.
- Nota ditulis tangan, lambat, sulit direkap, dan masa garansi barang sering tidak tercatat.

> Rekomendasi: wawancara 10 menit dengan satu pemilik atau karyawan toko komputer (teknik *interview* dan *observasi*, Materi 5). Hasilnya dipakai untuk mengoreksi asumsi di atas dan menjadi bukti elisitasi di laporan. Daftar pertanyaan ada di `10-team-workflow.md` §9.

## 2. Profil domain

Bagian ini dan data seed (§3) adalah yang berubah kalau tim mengganti jenis toko. Alur, requirement, arsitektur, dan panduan desain berlaku untuk toko apa pun; sebagian contoh data di dokumen lain mengikuti seed ini.

| Aspek | Isi |
|---|---|
| Jenis toko | Toko part komputer: komponen rakitan (processor, motherboard, RAM, penyimpanan, power supply, pendingin) dan aksesori. Satu cabang, satu gudang |
| Contoh barang | Processor, motherboard, RAM, SSD, power supply, CPU cooler, thermal paste, mouse, flashdisk, kabel |
| Atribut khusus barang | SKU (kode barang), merek, **spesifikasi kunci** (misalnya `Socket AM4`, `DDR4`; dapat dicari), **masa garansi** (bulan), lokasi rak |
| Satuan | `pcs` saja (tanpa konversi satuan) |
| Pembayaran | Tunai saja |
| Pelanggan | Tidak dicatat (penjualan eceran) |

Alasan memilih domain ini untuk desain: kode model komponen penuh karakter yang mudah tertukar (`B550M`, `0` dan `O`, `1` dan `I`); pencarian sering berdasarkan spesifikasi (socket, tipe memori); harga satuan besar sehingga ketelitian stok dan nota penting; masa garansi harus tertera di nota. Hal-hal itu memengaruhi font, kolom pencarian, dan nota (lihat `06`, `07`, `08`).

Dua atribut pembeda yang ringan dikerjakan: **spesifikasi kunci** (mudah dicari di Kasir dan daftar barang) dan **masa garansi** (tercetak di nota sebagai snapshot). Nomor seri per unit sengaja tidak masuk versi ini (lihat §10) karena mengubah model stok dari per jumlah menjadi per unit.

## 3. Data seed (dummy, untuk pengembangan dan demo)

Harga adalah angka contoh. Tujuan data ini: setiap layar punya isi yang masuk akal, tanpa teks *lorem ipsum* atau nama *John Doe*.

| SKU | Nama barang | Kategori | Merek | Spesifikasi kunci | Rak | Garansi (bln) | Beli | Jual | Stok | Min |
|---|---|---|---|---|---|---|---|---|---|---|
| CPU-R5-001 | Processor Ryzen 5 5600 | Processor | AMD | Socket AM4, 6 core 12 thread | A-01 | 36 | 1.350.000 | 1.550.000 | 8 | 3 |
| MBD-B550-002 | Motherboard B550M mATX | Motherboard | Gigabyte | Socket AM4, DDR4, mATX | A-02 | 36 | 1.150.000 | 1.320.000 | 5 | 2 |
| RAM-D4-003 | RAM DDR4 16 GB (2x8 GB) 3200 MHz | Memori | Kingston | DDR4, 3200 MHz, desktop | B-01 | 60 | 620.000 | 720.000 | 14 | 5 |
| SSD-NV-004 | SSD NVMe 512 GB | Penyimpanan | WD | M.2 NVMe, PCIe 3.0 | B-02 | 36 | 560.000 | 650.000 | 20 | 6 |
| PSU-550-005 | Power supply 550 W 80+ Bronze | Power supply | Corsair | ATX, 550 W | C-01 | 36 | 520.000 | 610.000 | 6 | 3 |
| CLR-TW-006 | CPU cooler tower | Pendingin | Deepcool | Socket AM4, AM5, LGA1700 | C-02 | 12 | 175.000 | 230.000 | 0 | 2 |
| TPS-4G-007 | Thermal paste 4 g | Pendingin | Arctic | Universal | C-03 | 0 | 22.000 | 32.000 | 3 | 8 |
| FAN-12-008 | Fan casing 12 cm | Pendingin | Deepcool | 12 cm, 3-pin | D-01 | 12 | 28.000 | 40.000 | 24 | 6 |
| MSE-OP-009 | Mouse optik USB | Aksesori | Logitech | USB, kabel | D-02 | 12 | 22.000 | 35.000 | 18 | 5 |
| FLD-32-010 | Flashdisk 32 GB USB 3.0 | Penyimpanan | SanDisk | USB 3.0 | D-03 | 12 | 38.000 | 52.000 | 40 | 10 |
| KBL-SA-011 | Kabel SATA III 50 cm | Aksesori | Generik | SATA III, 50 cm | D-04 | 0 | 9.000 | 15.000 | 30 | 8 |
| PAD-30-012 | Mousepad 30 x 25 cm | Aksesori | Generik | 30 x 25 cm | D-05 | 0 | 25.000 | 38.000 | 15 | 5 |

Dua baris sengaja memicu status khusus: `TPS-4G-007` (stok 3, minimum 8) berstatus **Menipis**, `CLR-TW-006` (stok 0) berstatus **Habis**. Pakai keduanya saat demo dan pengujian. Barang murah (`FAN-12-008`, `MSE-OP-009`, `PAD-30-012`) dipakai untuk hitungan uji yang mudah diperiksa; barang mahal (`CPU-R5-001`, `RAM-D4-003`) dipakai untuk menunjukkan nilai transaksi besar dan masa garansi di nota.

**Supplier seed:** CV Rakit Mandiri, UD Sentra Komponen. **Pengguna seed:** `admin` (Admin), `kasir1` (Kasir). Password awal ditaruh di `seed.ts` dan `.env.example`, diganti sebelum demo online.

## 4. Ruang lingkup

**Dalam lingkup**

- Login dengan dua peran (Admin dan Kasir).
- Master barang dan kategori, stok, riwayat mutasi stok, penyesuaian stok.
- Supplier, pesanan pembelian (PO), penerimaan barang.
- Transaksi penjualan tunai, nota cetak, riwayat, pembatalan (void) oleh Admin.
- Dashboard dan laporan dasar.
- Tampilan terang dan gelap.

**Di luar lingkup (versi ini)**

- Retur, diskon, pajak, piutang, pembayaran non-tunai.
- Penerimaan barang sebagian, banyak gudang, banyak cabang.
- Data pelanggan, integrasi akuntansi, aplikasi mobile native.
- Modul payroll (muncul di teks soal sebagai sisa dokumen lama, bukan bagian dari modul a–c).

## 5. Pengguna dan peran

Mengikuti *analisis pengguna* (Materi 9):

| Pertanyaan | Admin (pemilik atau pengelola) | Kasir |
|---|---|---|
| Siapa | Pemilik atau orang kepercayaan pemilik | Karyawan toko |
| Keterampilan komputer | Dasar sampai menengah | Dasar, terbiasa dengan HP |
| Perangkat | Laptop atau PC di ruang belakang | PC atau tablet di meja kasir |
| Frekuensi | Beberapa kali sehari | Sepanjang jam buka |
| Tekanan waktu | Rendah | Tinggi, pelanggan menunggu |
| Dampak kesalahan | Stok dan laporan salah | Salah harga atau salah barang di depan pelanggan |
| Bahasa | Indonesia | Indonesia |

Konsekuensinya untuk desain: layar Kasir harus cepat dan hemat klik; layar Admin boleh lebih padat informasi.

## 6. Modul dan prioritas

Spesifikasi tubes meminta **minimal 2 requirement/modul** dari daftar a–c. Strategi kita:

| Modul | Peran dalam rencana | Prioritas |
|---|---|---|
| Inventory (INV) | Modul inti 1 | Must |
| Sales (SAL) | Modul inti 2 | Must |
| Purchasing (PUR) | Modul ketiga, dikerjakan di Sprint 2 | Should |
| Autentikasi (AUTH), Dashboard dan laporan (REP), Tampilan (UI) | Pendukung | Must / Should |

Jika waktu habis, **PUR boleh dipotong**. Stok masuk tetap bisa lewat stok awal barang dan penyesuaian stok (FR-INV-09). Syarat minimal 2 modul tetap terpenuhi.

Pemetaan prioritas per requirement ada di `03-requirements.md`.

## 7. Tech stack

**Sudah diputuskan Ketua:** Node.js, frontend dan backend tidak dipisah, ORM Prisma, basis data **PostgreSQL** (menggantikan usulan SQLite, 20 Des 2026). **Express 5 + Nunjucks** dan pustaka pendukung di tabel tetap dipakai karena Ketua hanya mengganti basis data; Ketua cukup mencatatnya di decision log (`10` §2.2).

Frontend dan backend **tidak dipisah**: satu proyek, satu bahasa (TypeScript), satu proses. Alasannya satu programmer utama dan waktu sekitar 14 hari; pemisahan menambah kontrak API, CORS, dan validasi ganda tanpa manfaat di skala ini.

| Lapisan | Pilihan | Alasan | Alternatif |
|---|---|---|---|
| Runtime dan bahasa | Node.js (LTS terbaru) + TypeScript | Satu bahasa, tipe data dari Prisma | Next.js (lebih berat) atau SvelteKit bila Ketua sudah mahir |
| Server | Express 5 | Versi aktif dan default di npm, ekosistem terbesar, cepat dipelajari | Fastify (lebih cepat di benchmark, tidak perlu untuk skala ini) |
| Tampilan | Template **Nunjucks** (server-rendered), CSS sendiri berbasis `tokens.css`, JavaScript kecil untuk keranjang, pencarian langsung, dan tema | Ringan, tanpa SPA; Alzeta dapat menulis HTML dan CSS langsung | EJS; htmx atau Alpine.js untuk interaksi |
| ORM | **Prisma 7** | Saran Ketua; skema tunggal, migrasi, tipe otomatis | |
| Basis data | **PostgreSQL** (server lokal atau Docker Compose) | Keputusan Ketua; penulis bersamaan ditangani per baris sehingga dua kasir tidak saling antre | SQLite (usulan awal, ditinggalkan) |
| Validasi | zod | Skema validasi yang diketik | |
| Autentikasi | `express-session` (penyimpanan memori cukup untuk demo, catat batasannya di laporan), hash `bcryptjs` atau `argon2` | Sesuai NFR-SEC | |
| Keamanan tambahan | `helmet`, `express-rate-limit` untuk login, token CSRF sinkron di sesi tanpa paket tambahan (ADR-011; `csurf` sudah ditinggalkan) | NFR-SEC-03 | |
| Ikon | Lucide (satu set) | Konsisten, gratis | Tabler Icons |
| Font | Atkinson Hyperlegible Next dan Mono, disimpan lokal | Dirancang agar huruf dan angka mudah dibedakan | Fallback `system-ui` |
| Pengujian | Vitest (unit service) + Supertest (rute), uji manual berbasis TC | Selaras `09-test-plan.md` | Jest |

**Catatan Prisma 7:** generator `prisma-client` memerlukan `output`, semua database memakai *driver adapter* (PostgreSQL: `@prisma/adapter-pg` dan paket `pg`), URL koneksi dan konfigurasi CLI ada di `prisma.config.ts` (bukan di `schema.prisma`, yang hanya memuat `provider = "postgresql"`), variabel lingkungan perlu dimuat sendiri (`dotenv`), dan proyek memakai ESM (`"type": "module"` di `package.json`). `prisma migrate reset` tidak lagi menjalankan seed otomatis; seed dijalankan lewat `prisma db seed` (skrip `npm run db:reset` menggabungkan keduanya). Detail pemakaian di `05-architecture-data.md` dan dokumentasi resmi Prisma. Pin versi Prisma ke 7.10.1: per 20 Des 2026 tag `latest` di npm menunjuk ke 8.0.0-rc, jadi `npm install prisma` tanpa versi memasang rilis kandidat.

**Catatan PostgreSQL:** setiap mesin yang menjalankan PartKu (pengembang, penguji, laptop presentasi) membutuhkan server PostgreSQL. Usulan untuk menyamakan lingkungan: `docker-compose.yml` di akar repo (`docker compose up -d`), dengan pemasangan PostgreSQL lokal sebagai cadangan. Pakai dua basis data: `partku` (pengembangan dan demo) dan `partku_test` (Vitest dan Supertest). Pencarian teks di PostgreSQL membedakan huruf besar dan kecil secara bawaan, jadi pencarian barang memakai `mode: 'insensitive'` (lihat `05` §6.2).

**Catatan performa:** perbedaan kecepatan antar framework Node tidak terasa di skala toko kecil. Yang menentukan: indeks database (`sku`, `nama`, `merek`), paginasi, mengambil hanya kolom yang perlu, kompresi respons dan cache berkas statis. Target terukur ada di NFR-PERF-01 sampai 03.

Arsitektur detail ada di `05-architecture-data.md`. Kalau stack berubah, perbarui §7 ini dan `05` §1, §8, §10.

## 8. Tools tim

| Kebutuhan | Tool |
|---|---|
| Kode dan versi | Git, GitHub, VS Code |
| Papan tugas | Trello (board "Tubes RPL - PartKu") |
| Dokumen laporan | Google Docs atau Word (laporan akhir), file `.md` ini sebagai sumber |
| Diagram UML formal | draw.io atau StarUML |
| Diagram draf | Mermaid (tertanam di dokumen ini) |
| Wireframe dan mockup | Figma |
| Runtime dan database | Node.js LTS, npm, PostgreSQL (Docker Compose atau pemasangan lokal), Prisma Studio (melihat isi database) |
| Komunikasi | Grup WhatsApp, rapat singkat harian |

## 9. Skenario demo (acuan penerimaan utama)

Demo 5 menit saat presentasi. Jika skenario ini jalan mulus, produk dianggap siap.

1. Login sebagai `admin`, buka Dashboard: terlihat satu barang Menipis dan satu Habis.
2. Tambah barang baru dengan stok awal.
3. Buat PO ke supplier untuk barang Menipis, tandai Dipesan, lalu Terima barang. Stok bertambah, mutasi tercatat.
4. Logout, login sebagai `kasir1`.
5. Cari barang dengan mengetik spesifikasi (misalnya `AM4`), tambah ke keranjang, bayar tunai, simpan dan cetak nota yang memuat masa garansi.
6. Kembali sebagai `admin`: stok berkurang, transaksi muncul di riwayat dan laporan.
7. Void transaksi tadi: stok kembali.
8. Ganti ke mode gelap, tampilan tetap terbaca di semua layar.

## 10. Ide bonus inovasi (jangan disentuh sebelum semua Must selesai)

- Peringatan stok menipis di Dashboard dengan tombol "Buat PO" yang sudah terisi barangnya.
- Pengecekan kompatibilitas sederhana (peringatan bila socket motherboard dan processor berbeda).
- Nomor seri per unit untuk klaim garansi (mengubah model stok, sebaiknya hanya bila semua Must selesai).
- Ekspor laporan ke CSV (FR-REP-05).
- Pindai barcode lewat kamera di halaman Kasir.
- Grafik penjualan 7 hari di Dashboard.

## 11. Keputusan terbuka

| Keputusan | Default saat ini | Pemutus | Batas |
|---|---|---|---|
| Jenis toko | Part komputer (diputuskan Ketua, 19 Des) | Ketua dan tim | Selesai |
| Nama aplikasi | PartKu | Tim | 20 Des 2026 |
| Stack | Node.js + Prisma + PostgreSQL (diputuskan Ketua, 20 Des); Express + Nunjucks (tetap, tinggal dicatat di decision log) | Ketua | Selesai |
| Akun seed dan data demo | §3 | Ketua | 21 Des 2026 |
