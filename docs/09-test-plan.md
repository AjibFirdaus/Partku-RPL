# 09 — Rencana Pengujian

**Versi:** 0.2 (20 Des 2026, PostgreSQL) · **Pemilik:** Jasmine (QA Engineer) · **Acuan:** Materi 10 (Kualitas Software) dan 11 (Pengujian Software), `03-requirements.md`

Dokumen ini adalah sumber untuk bagian **deskripsi pengujian** di laporan (artefak d). Kolom *Status* sengaja kosong: Jasmine mengisinya saat menjalankan pengujian (`Lulus`, `Gagal`, `Blok`) dan menyalin hasilnya ke laporan.

---

## 1. Tujuan dan ruang lingkup

**Tujuan:** menemukan kesalahan sebelum perangkat lunak diserahkan, dan menunjukkan bahwa setiap requirement Must dan Should terpenuhi.

**Ruang lingkup:** seluruh FR dan NFR di `03`. Modul Purchasing diuji bila dikerjakan.

**Di luar lingkup:** uji beban besar, uji penetrasi mendalam, uji kompatibilitas browser lama.

---

## 2. Prinsip yang dipegang (Materi 11)

| Prinsip | Penerapan |
|---|---|
| Tujuan pengujian adalah **menemukan kesalahan** | Pengujian yang berhasil adalah yang menemukan bug. "Semua lulus" bukan bukti tanpa cacat; pengujian hanya menunjukkan adanya kesalahan, bukan ketiadaannya |
| Semua pengujian dapat ditelusuri ke requirement | Setiap TC punya kolom *Req*; matriks cakupan di §7 |
| Direncanakan jauh sebelum dimulai | TC ditulis dari requirement sebelum fiturnya selesai |
| Prinsip Pareto | Mulai dari area berisiko tinggi: logika stok dan transaksi. Sekitar 80% kesalahan biasanya terkumpul di sedikit modul |
| Dari kecil ke besar | Unit, integrasi, validasi, sistem (§3) |
| Pengujian menyeluruh tidak mungkin | Pakai nilai batas dan partisi ekuivalensi, bukan semua kombinasi |
| Penguji independen | Jasmine menguji; Ketua yang menulis kode tidak menjadi penguji utama fiturnya sendiri |
| Test case yang baik | Peluang tinggi menemukan kesalahan, tidak berulang, tidak terlalu sederhana atau terlalu rumit |

---

## 3. Strategi

### 3.1 Tingkat pengujian

| Tingkat | Fokus | Pelaksana | Alat | Kapan |
|---|---|---|---|---|
| **Unit** | Satu service atau fungsi: aturan stok, penomoran, transisi status | Ketua (dengan daftar §10) | Vitest | Bersamaan dengan coding |
| **Integrasi** | Controller + service + basis data: satu use case dari request sampai data tersimpan | Ketua dan Jasmine | Supertest, Postman | Akhir tiap sprint |
| **Validasi** | Produk memenuhi kebutuhan pengguna (UAT, §11) | Jasmine dan penguji non-tim | Skrip UAT | Sprint 2 akhir |
| **Sistem** | Seluruh sistem bersama: alur demo, NFR, tema, responsif, keamanan dasar | Jasmine | Browser, DevTools, TC §6 | Stabilisasi |

### 3.2 Teknik

- **Black-box** (utama): TC dari spesifikasi, memakai *partisi ekuivalensi* dan *analisis nilai batas* (stok = qty, stok = qty + 1, qty = 0, qty = −1).
- **White-box** (unit test): memastikan setiap jalur penting di service teruji, terutama cabang gagal dan rollback.

---

## 4. Verifikasi dan validasi

| | Pertanyaan | Kegiatan di proyek ini |
|---|---|---|
| **Verifikasi** | Apakah kita membangun produk dengan benar? | Tinjauan requirement (`03` §9), tinjauan kode (PR), unit dan integrasi, TC §6 |
| **Validasi** | Apakah kita membangun produk yang benar? | UAT dengan penguji non-tim (§11), wawancara toko bila ada |

---

## 5. Lingkungan, data, dan akun uji

| Item | Isi |
|---|---|
| Lingkungan | Mesin bersih (bukan mesin pengembang): Node.js LTS, npm, PostgreSQL (server lokal atau `docker compose up -d`); instal dari zip sesuai README (`npm install`, salin `.env.example` ke `.env`, lalu `npm run db:reset`) |
| Data | Seeder dari `01-project-brief.md` §3: 12 barang, 2 supplier, 2 pengguna |
| Akun | `admin` (Admin), `kasir1` (Kasir), tambah `kasir2` untuk uji konkurensi |
| Data besar | Seeder tambahan menghasilkan 1.000 barang untuk uji performa |
| Basis data uji | Unit dan integration test memakai basis data terpisah `partku_test`, dikosongkan dan diisi ulang sebelum tiap putaran, supaya uji tidak merusak data demo di `partku` |
| Browser | Chrome, Edge, Firefox (dua versi terakhir) |
| Reset | Perintah satu baris untuk mengembalikan data ke kondisi seed sebelum tiap putaran uji |

**Kondisi awal acuan (setelah seed):** FAN-12-008 stok 24, TPS-4G-007 stok 3 (min 8, Menipis), CLR-TW-006 stok 0 (Habis), FLD-32-010 stok 40.

---

## 6. Test case

### 6.1 Fungsional

**Autentikasi (AUTH)**

| ID | Req | Skenario dan data | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| TC-AUTH-01 | FR-AUTH-01 | Login `admin` dengan password benar | Masuk, diarahkan ke Dashboard | |
| TC-AUTH-02 | FR-AUTH-02 | Login `admin` dengan password salah; lalu username yang tidak ada | Pesan umum yang sama di kedua kasus; password dikosongkan; tidak ada petunjuk mana yang salah | |
| TC-AUTH-03 | FR-AUTH-03, BR-15 | Login `kasir1`, buka `/pengguna` dan `/pembelian` lewat alamat langsung, juga dengan huruf besar (`/Pengguna`) | Halaman 403 | |
| TC-AUTH-04 | FR-AUTH-03 | Tanpa login, buka `/barang` | Diarahkan ke login | |
| TC-AUTH-05 | FR-AUTH-04 | Klik Keluar, lalu tekan tombol Kembali di browser | Sesi berakhir; halaman terproteksi tidak tampil | |
| TC-AUTH-06 | FR-AUTH-05 | Admin menambah pengguna, mereset password, menonaktifkan; pengguna nonaktif mencoba login | Perubahan tersimpan; login pengguna nonaktif ditolak | |
| TC-AUTH-07 | FR-AUTH-02, `05` §9 | Gagal login 5 kali dalam semenit dari satu perangkat, lalu coba lagi; login yang berhasil tidak dihitung | Percobaan ke-6 ditolak dengan pesan "Terlalu banyak percobaan. Coba lagi dalam 1 menit." | |
| TC-AUTH-08 | FR-AUTH-03, FR-AUTH-05 | Kasir sedang masuk; Admin menonaktifkan akun itu; Kasir membuka halaman lain | Kasir diarahkan ke login tanpa menunggu sesi berakhir | |

**Inventory (INV)**

| ID | Req | Skenario dan data | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| TC-INV-01 | FR-INV-02 | Tambah barang valid, stok awal 10 | Barang tersimpan; satu mutasi `stok_awal` +10 (sebelum 0, sesudah 10) | |
| TC-INV-02 | FR-INV-03, BR-06 | Tambah barang dengan SKU `fan-12-008` (huruf kecil, sudah ada) | Ditolak; pesan di bawah kolom SKU; isian lain tidak hilang | |
| TC-INV-03 | FR-INV-03, BR-12 | Harga jual kosong; harga beli `-100`; stok minimum `2,5`; masa garansi `-1` | Masing-masing ditolak dengan pesan di kolomnya | |
| TC-INV-04 | FR-INV-04, BR-10 | Ubah nama dan harga barang; lihat stok dan mutasi | Data berubah; stok dan jumlah mutasi tidak berubah | |
| TC-INV-05 | FR-INV-05, BR-05 | Nonaktifkan MSE-OP-009; buka halaman Kasir dan form PO | Tidak muncul di Kasir dan PO baru; tetap tampil di daftar barang (badge Nonaktif) dan di riwayat | |
| TC-INV-06 | FR-INV-05, NFR-SAFE-01 | Coba menghapus barang yang punya transaksi (lewat UI dan permintaan langsung) | Ditolak; tidak ada data hilang | |
| TC-INV-07 | FR-INV-06 | Cari `am4` dan `AM4`, `kingston`, `tps-4`, `ssd`, dua kata (`ryzen am4`), serta `%` dan `_`; filter kategori Pendingin; filter status Menipis | Hasil sesuai; pencarian tidak membedakan huruf besar-kecil; semua kata harus cocok; `%` dan `_` dicari sebagai karakter biasa; filter bisa digabung | |
| TC-INV-08 | FR-INV-07, BR-07 | Atur stok: 9 (min 8), 8, 1, 0 pada satu barang | Aman, Menipis (batas: stok = min), Menipis, Habis | |
| TC-INV-09 | FR-INV-09, BR-10 | Sesuaikan stok FAN-12-008 dari 24 ke 22 dengan alasan "rusak" | Stok 22; mutasi `penyesuaian` −2 dengan alasan, pelaku, waktu | |
| TC-INV-10 | FR-INV-09 | Sesuaikan tanpa alasan; ke −1 | Ditolak dengan pesan | |
| TC-INV-11 | FR-INV-01, BR-14 | Hapus kategori yang dipakai; hapus kategori kosong | Pertama ditolak (tombol nonaktif dengan alasan); kedua berhasil setelah konfirmasi | |
| TC-INV-12 | FR-INV-08, BR-10 | Buka detail FAN-12-008 setelah ada penjualan, penyesuaian, dan penerimaan PO | Tabel mutasi terbaru di atas; kolom waktu, jenis, perubahan (bertanda + atau −), stok sebelum dan sesudah, referensi tertaut, pelaku; keadaan kosong tampil untuk barang tanpa mutasi | |
| TC-INV-13 | FR-INV-09, BR-01 | Admin membuka penyesuaian stok (stok sistem 24); sebelum disimpan stok turun menjadi 20 karena penjualan; Admin menyimpan hasil hitung 22 | Ditolak dengan pesan "Stok barang berubah menjadi 20 sejak halaman dibuka..."; stok tetap 20; tidak ada mutasi baru | |
| TC-INV-14 | FR-AUTH-03, NFR-SEC-02 | Login `kasir1` (harga beli barang 123.456): buka daftar dan detail barang; coba alamat tambah, ubah, kategori, dan kirim form perubahan langsung | Harga beli tidak ada di halaman maupun kolom tabel; tidak ada tombol Tambah, Ubah, Sesuaikan, Nonaktifkan; semua alamat perubahan 403 dan data tidak berubah | |
| TC-INV-15 | FR-INV-02, FR-INV-03, FR-INV-04 | Tambah barang dengan gambar JPG; ganti dengan PNG; simpan tanpa berkas; centang hapus gambar; unggah berkas palsu > 2 MB; kirim multipart tanpa CSRF | Berkas tersimpan di `public/uploads/products/` dan tampil di P03/P04/P05 serta pencarian dan keranjang Kasir; gambar lama terhapus saat diganti/dihapus, dipertahankan bila tidak diubah; berkas tidak valid/terlalu besar ditolak 400 dengan pesan di kolom gambar; tanpa CSRF 403; tidak ada berkas tertinggal saat gagal | Lulus (otomatis) |

**Purchasing (PUR)**

| ID | Req | Skenario dan data | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| TC-PUR-01 | FR-PUR-02, BR-08 | Buat PO: CV Rakit Mandiri, TPS-4G-007 × 20 | PO Draft, nomor `PO-YYYYMMDD-0001` | |
| TC-PUR-02 | FR-PUR-03 | PO dengan 2 item (20 × 22.000 dan 4 × 175.000) | Subtotal 440.000 dan 700.000; total 1.140.000 | |
| TC-PUR-03 | FR-PUR-04, FR-PUR-06 | Ubah PO Draft; ubah PO yang sudah Dipesan (UI dan alamat langsung) | Draft bisa diubah; Dipesan ditolak | |
| TC-PUR-04 | FR-PUR-05, BR-03, BR-10 | Terima PO Dipesan di TC-PUR-02 | Stok TPS-4G-007 3 → 23, CLR-TW-006 0 → 4; dua mutasi `pembelian`; status Diterima; penerima dan waktu tercatat | |
| TC-PUR-05 | FR-PUR-06, BR-03 | Terima PO yang sama dua kali (dua tab, atau muat ulang kirim ulang) | Stok bertambah tepat sekali; kali kedua ditolak | |
| TC-PUR-06 | FR-PUR-07, BR-02 | Batalkan PO Draft dan PO Dipesan dengan alasan | Status Dibatalkan; stok tidak berubah | |
| TC-PUR-07 | FR-PUR-07, BR-02 | Batalkan PO Diterima; ubah PO Dibatalkan | Ditolak | |
| TC-PUR-08 | FR-PUR-01, BR-13 | Hapus supplier yang punya PO; nonaktifkan | Hapus tidak tersedia; nonaktif berhasil dan tidak muncul di PO baru | |
| TC-PUR-09 | FR-PUR-08 | Filter daftar PO berdasarkan status, supplier, tanggal | Hasil sesuai filter | |

**Sales (SAL)**

| ID | Req | Skenario dan data | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| TC-SAL-01 | FR-SAL-01, 06, BR-10 | Jual FAN-12-008 × 2, bayar 100.000 | Transaksi Selesai, total 80.000, kembalian 20.000; stok 24 → 22; mutasi `penjualan` −2 | |
| TC-SAL-02 | FR-SAL-02, BR-01 | Jual TPS-4G-007 × 3 (stok 3) | Berhasil; stok 0; status Habis (nilai batas: qty = stok) | |
| TC-SAL-03 | FR-SAL-02, BR-01 | Jual TPS-4G-007 × 4 (stok 3) | Ditolak, pesan "Stok tersisa 3."; keranjang tetap | |
| TC-SAL-04 | FR-SAL-03, BR-12 | Isi jumlah 0, −1, 1,5, huruf | Semua ditolak | |
| TC-SAL-05 | FR-SAL-05, BR-11 | Total 80.000, bayar 79.999; lalu bayar 80.000 | Pertama: tombol Simpan nonaktif dengan teks kurang Rp 1; kedua: berhasil, kembalian 0 | |
| TC-SAL-06 | FR-SAL-05 | Total 108.000, bayar 120.000 | Kembalian 12.000 tampil sebelum simpan | |
| TC-SAL-07 | FR-SAL-03, 04 | Tambah 3 barang, ubah jumlah, hapus satu | Subtotal dan total selalu benar | |
| TC-SAL-08 | FR-SAL-06, BR-04 | Jual barang; ubah harga jual dan masa garansi barang itu; buka nota lama | Nota lama tetap memakai nama, harga, dan masa garansi saat transaksi | |
| TC-SAL-09 | FR-SAL-06, NFR-QUAL-03 | Paksa galat saat menyimpan item kedua (matikan koneksi database atau sisipkan galat uji) | Tidak ada transaksi, stok semua barang tidak berubah, tidak ada mutasi yatim | |
| TC-SAL-10 | FR-SAL-07, BR-08 | Buat 3 transaksi berurutan; transaksi pertama esok hari | Nomor `TRX-YYYYMMDD-0001`, `-0002`, `-0003`; hari berikutnya kembali ke `-0001`; tidak ada nomor ganda | |
| TC-SAL-11 | FR-SAL-08, NFR-EXT-03 | Cetak nota (pratinjau cetak) di Chrome | Hanya nota yang tercetak: putih, hitam, tanpa menu dan tombol; masa garansi tampil di item bergaransi | |
| TC-SAL-12 | FR-SAL-09, BR-15 | `kasir1` dan `kasir2` masing-masing membuat transaksi; `kasir1` membuka riwayat dan alamat transaksi milik `kasir2` | `kasir1` hanya melihat miliknya; alamat langsung milik lain: 403; Admin melihat semua | |
| TC-SAL-13 | FR-SAL-10, BR-09, BR-10 | Admin void transaksi TC-SAL-01 dengan alasan | Status Void; stok 22 → 24; mutasi `void` +2; tidak dihitung di laporan dan dashboard | |
| TC-SAL-14 | FR-SAL-10, FR-AUTH-03 | Kasir membuka tombol void (tidak ada) dan memanggil rutenya langsung | Tombol tidak tampil; server menjawab 403 | |
| TC-SAL-15 | FR-SAL-02 | Cari dan tambah CLR-TW-006 (stok 0) | Tampil Habis; tombol Tambah nonaktif | |
| TC-SAL-16 | FR-SAL-06 | Klik Simpan dua kali cepat; kirim ulang form lewat tombol refresh | Hanya satu transaksi tersimpan; stok berkurang sekali | |
| TC-SAL-17 | FR-SAL-08, BR-04 | Jual CPU-R5-001 × 1 dan KBL-SA-011 × 1; buka nota; ubah garansi CPU-R5-001 menjadi 24; buka nota lama | Nota menampilkan "Garansi 36 bulan" untuk processor dan tidak ada baris garansi untuk kabel; nota lama tetap 36 bulan setelah garansi barang diubah | |
| TC-SAL-18 | FR-SAL-06, FR-SAL-02, 08 P12 | Simpan transaksi saat stok berubah (barang berstok 3 dibeli 4), saat barang dinonaktifkan, dan saat bayar kurang | Tidak ada transaksi tersimpan; pesan menyebut barangnya dan cara memperbaiki (contoh: "Transaksi belum tersimpan. Stok Thermal paste 4 g tinggal 3. Ubah jumlahnya."); keranjang, jumlah bayar, dan token kirim tetap; Simpan terkunci sampai diperbaiki | |
| TC-SAL-19 | FR-SAL-01, NFR-QUAL-04, NFR-INT-05 | Ketik SKU lalu Enter segera; panah atas dan bawah memindah sorotan; Enter menambah; Ctrl + Enter dengan bayar kurang dan bayar cukup | Barang pertama masuk keranjang tanpa menunggu hasil; fokus kembali ke kolom cari; Ctrl + Enter hanya menyimpan bila bayar cukup | |
| TC-SAL-20 | FR-SAL-01, NFR-SEC-02 | Buka `/kasir/cari?q=fan` sebagai Kasir dan periksa seluruh isi JSON | Hanya barang aktif; tidak ada harga beli; stok dan status stok ada | |

**Dashboard dan laporan (REP)**

| ID | Req | Skenario dan data | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| TC-REP-01 | FR-REP-01, BR-09 | Buat 2 transaksi dan 1 void hari ini; buka Dashboard | Total dan jumlah hanya dari 2 transaksi Selesai; barang Habis dan Menipis benar; PO Dipesan tampil | |
| TC-REP-02 | FR-REP-02, BR-09 | Laporan penjualan untuk rentang yang memuat transaksi Selesai dan Void | Daftar dan total tidak memuat Void; rentang tanpa data menampilkan keadaan kosong | |
| TC-REP-03 | FR-REP-03 | Jual barang berbeda dengan jumlah berbeda; buka Barang terlaris | Urut menurun menurut jumlah terjual, maksimal 10 | |
| TC-REP-04 | FR-REP-04, BR-07 | Buka laporan stok menipis | Memuat semua Habis dan Menipis, dan hanya itu | |
| TC-REP-05 | FR-REP-05 | Ekspor CSV penjualan, buka di spreadsheet | Kolom dan total cocok dengan layar; tanggal dan angka terbaca | |

**Tampilan (UI)**

| ID | Req | Skenario dan data | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| TC-UI-01 | FR-UI-01 | Ganti ke Gelap, muat ulang, pindah halaman, logout dan login | Pilihan tetap; tanpa berkedip terang saat memuat | |
| TC-UI-02 | FR-UI-01 | Hapus pilihan tersimpan; ubah pengaturan tema sistem operasi | Tema mengikuti perangkat | |
| TC-UI-03 | FR-UI-02 | Coba nonaktifkan barang, batalkan PO, void, penyesuaian stok | Semua meminta konfirmasi; fokus awal di Batal; Batal tidak mengubah data | |
| TC-UI-04 | FR-UI-03 | Untuk tiap halaman di `07` §8: paksa kondisi memuat (jaringan lambat), kosong, galat | Keadaan yang wajib tampil sesuai spesifikasi, dengan teks yang menjelaskan langkah berikutnya | |
| TC-UI-05 | FR-UI-01, NFR-INT-03 | Periksa tema Gelap di `/dev/komponen` dan halaman P03/P04/P05/P12: kanvas `#000000`, header tabel `#0A0A0A`, hover `#0F0F0F`, border baris `#1A1A1A`, border kuat `#262626`, dan badge berborder sesuai palet tim | Warna dan badge gelap sesuai palet; tema Terang tidak berubah; teks tetap terbaca dan badge memakai ikon + teks | |

### 6.2 Nonfungsional

| ID | Req | Skenario dan data | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| TC-NFR-01 | NFR-PERF-01 | Seed 1.000 barang; buka `/barang` (DevTools, jaringan lokal), 5 kali | Median ≤ 2 detik | |
| TC-NFR-02 | NFR-PERF-02, 03 | Cari barang di Kasir pada 1.000 barang; simpan transaksi 10 item | Hasil cari ≤ 1 detik; simpan ≤ 2 detik | |
| TC-NFR-03 | NFR-INT-01 | Buka semua halaman di lebar 360, 768, 1366, 1920 px | Tidak ada gulir ke samping pada halaman; tabel bergulir dalam wadahnya; semua aksi terjangkau | |
| TC-NFR-04 | NFR-INT-02, 03 | Periksa kontras teks dan batas di kedua tema (alat pemeriksa kontras, atau `tokens.css` + tangkapan layar) | Teks ≥ 4,5:1; status memakai ikon dan teks | |
| TC-NFR-05 | NFR-SEC-01, 02, 03 | (a) Lihat kolom password di database. (b) Kirim form tanpa token CSRF. (c) Isi nama barang dengan `<script>alert(1)</script>` dan `' OR 1=1 --`. (d) Panggil rute Admin sebagai Kasir | (a) Hash, bukan teks biasa. (b) Ditolak (403) dengan halaman "Permintaan tidak dapat diproses". (c) Tampil sebagai teks, tidak dieksekusi; tidak ada galat SQL. (d) 403 | |
| TC-NFR-06 | NFR-QUAL-01, 04 | Tiga orang non-tim menjual satu barang tanpa petunjuk; catat waktu dan jumlah interaksi | Setiap orang ≤ 3 menit; transaksi satu barang oleh pengguna terlatih ≤ 6 interaksi | |
| TC-NFR-07 | NFR-INT-04, 05 | Jalankan transaksi hanya dengan keyboard; periksa format uang, tanggal, rata angka | Bisa diselesaikan tanpa mouse, fokus terlihat; `Rp 1.250.000`, `30 Des 2026`, angka rata kanan | |
| TC-NFR-08 | NFR-QUAL-03, BR-01 | `kasir1` dan `kasir2` menjual barang yang sama (stok 1) hampir bersamaan | Satu transaksi berhasil; yang lain ditolak dengan pesan stok; stok tidak negatif | |
| TC-NFR-09 | NFR-SAFE-02 | Kembalikan data awal dengan `npm run db:reset` (`prisma migrate reset` lalu `prisma db seed`) di mesin bersih | Aplikasi berjalan dengan data seed lengkap (12 barang, 2 supplier, 2 pengguna); `migrate reset` saja tidak mengisi data | |
| TC-NFR-10 | NFR-SEC-04 | Biarkan sesi tanpa aktivitas lewat batas (atur batas pendek saat uji) | Sesi berakhir; diarahkan ke login | |
| TC-NFR-11 | NFR-EXT-02 | Jalankan alur demo di Chrome, Edge, Firefox | Berfungsi sama di ketiganya | |
| TC-NFR-12 | NFR-QUAL-02, ADR-002 | Tinjauan kode: cari semua pemakaian `decrement` dan `increment` pada stok (`grep -rn "decrement" src --exclude-dir=generated \| grep -v stock.service`) | Hanya `StockService` yang menulis stok; controller tidak berisi aturan bisnis | |
| TC-NFR-13 | NFR-QUAL-03, BR-08 | `kasir1` dan `kasir2` menjual barang berbeda (stok cukup) hampir bersamaan; ulangi 20 kali dengan skrip | Semua transaksi berhasil; tidak ada nomor transaksi kembar; tidak ada galat 500 atau transaksi yang menggantung | |

---

## 7. Keterlacakan dan cakupan

Setiap FR dan NFR harus punya minimal satu TC. Matriks lengkap ada di `03` §8 (UR → TC). Pemeriksaan yang sudah dijalankan saat menyusun paket ini: setiap FR dan NFR yang dapat diuji dirujuk oleh minimal satu TC di §6.

**Diverifikasi lewat tinjauan, bukan test case:** NFR-ORG-01 (bukti: catatan sprint dan daily check), NFR-ORG-02 (bukti: riwayat Git), NFR-EXT-01 (bukti: checklist pengumpulan di `10` §11).

**Kriteria selesai per jenis requirement**

| Prioritas | Syarat |
|---|---|
| Must | Semua TC terkait Lulus |
| Should | Minimal 90% TC terkait Lulus, sisanya terdokumentasi sebagai batasan |
| Could | Tidak menghalangi rilis |

---

## 8. Kriteria masuk dan keluar

**Masuk (mulai menguji sebuah fitur):** fitur sudah digabung ke cabang `dev`, berjalan di lingkungan uji dari mesin bersih, ada TC untuk fitur itu, data seed tersedia.

**Keluar (siap dikumpulkan):**

- Semua TC Must Lulus.
- Tidak ada cacat Severity 1 atau 2 yang terbuka.
- Minimal 90% TC Should Lulus.
- Semua keadaan UI di `07` §8 sudah dilihat di kedua tema.
- Skenario demo (`01` §9) berjalan tiga kali berturut-turut tanpa galat di mesin bersih.
- Laporan ringkasan pengujian (§12) terisi.

---

## 9. Pelaporan cacat

| Severity | Arti | Contoh | Tindakan |
|---|---|---|---|
| S1 Kritis | Data rusak, stok salah, tidak bisa bertransaksi, celah keamanan | Stok menjadi negatif; transaksi tersimpan dua kali | Hentikan, perbaiki segera |
| S2 Mayor | Fitur Must gagal tetapi ada jalan lain | Void tidak mengembalikan satu item | Perbaiki dalam sprint berjalan |
| S3 Minor | Salah tampilan atau teks, fungsi benar | Pesan galat tidak menjelaskan perbaikan | Perbaiki bila waktu ada |
| S4 Kosmetik | Penyimpangan kecil dari desain | Jarak tidak sesuai token | Masukkan ke daftar akhir |

**Templat laporan cacat** (satu isu per cacat di GitHub Issues):

```markdown
**ID:** BUG-xxx            **Severity:** S1 / S2 / S3 / S4
**TC terkait:** TC-xxx-xx  **Ditemukan oleh / tanggal:**
**Lingkungan:** peramban dan versi, tema, lebar layar, akun
**Langkah mereproduksi:**
1.
2.
**Hasil sebenarnya:**
**Hasil yang diharapkan:**
**Bukti:** tangkapan layar atau rekaman
**Status:** Baru / Ditugaskan / Diperbaiki / Diuji ulang / Ditutup
```

**Alur:** Jasmine menemukan dan mencatat → Ketua memperbaiki → Jasmine menguji ulang dan **menjalankan ulang TC di sekitarnya** (uji regresi) → tutup.

---

## 10. Unit test yang diusulkan (white-box)

| Kelas | Pengujian | Req |
|---|---|---|
| `StockServiceTest` | kurangi stok mencatat mutasi dengan stok sebelum dan sesudah benar | BR-10 |
| | kurangi stok melebihi stok melempar galat dan tidak mengubah apa pun | BR-01 |
| | tambah stok dan sesuaikan stok mencatat mutasi dan selisih benar | BR-10 |
| `SaleServiceTest` | total dan kembalian benar untuk beberapa item | FR-SAL-04, BR-11 |
| | bayar kurang ditolak | BR-11 |
| | kegagalan di item ke-2 membatalkan seluruh transaksi (rollback) | FR-SAL-06 |
| | nama dan harga tersalin sebagai snapshot | BR-04 |
| | void mengembalikan stok dan menolak void kedua | BR-09 |
| `PurchaseServiceTest` | hanya transisi status yang sah (tabel BR-02) | BR-02 |
| | terima menambah stok sekali; terima kedua ditolak | BR-03 |
| `DocumentNumberServiceTest` | urut per hari, mulai 0001 setiap hari baru, tidak ganda | BR-08 |
| `ProductTest` | `statusStok()` pada nilai batas: min+1, min, 1, 0 | BR-07 |

---

## 11. Skrip UAT (validasi dengan penguji non-tim)

Tiga penguji yang bukan anggota tim, tanpa petunjuk selain tugas di bawah. Pengamat (Jasmine) mencatat waktu, kesalahan, dan komentar.

| # | Tugas untuk penguji | Diamati |
|---|---|---|
| 1 | "Masuk sebagai kasir, jual satu fan casing 12 cm, bayar uang pas." | Waktu selesai, kebingungan, salah klik |
| 2 | "Cari part yang memakai DDR4 dan jual satu." | Apakah memakai pencarian spesifikasi |
| 3 | "Pelanggan membayar kurang dari total. Apa yang terjadi?" | Apakah pesan dipahami |
| 4 | "Cetak nota." | Apakah nota terbaca dan masa garansi terlihat |
| 5 | "Ganti tampilan menjadi gelap." | Apakah tombol ditemukan |
| 6 | Penguji sebagai Admin: "Buat PO untuk barang yang hampir habis dan terima barangnya." | Langkah yang membingungkan |
| 7 | "Apa satu hal yang membingungkan atau tidak kamu suka?" | Catatan bebas |

Hasil UAT dilampirkan di laporan sebagai bukti validasi.

---

## 12. Templat laporan ringkasan pengujian

```markdown
## Ringkasan Pengujian — putaran ke-N (tanggal)
- Versi yang diuji (commit): 
- Lingkungan: 
- TC dijalankan / Lulus / Gagal / Blok: __ / __ / __ / __
- Cacat ditemukan per severity: S1 __  S2 __  S3 __  S4 __
- Cacat terbuka yang menghalangi rilis: 
- Cakupan requirement: Must __/__  Should __/__  Could __/__
- Catatan risiko dan batasan: 
- Kesimpulan (siap / belum siap kumpul): 
```

**Metrik yang dilaporkan:** persentase TC lulus, jumlah cacat per severity, rata-rata waktu perbaikan cacat, dan hasil UAT (waktu transaksi, jumlah kesalahan).
