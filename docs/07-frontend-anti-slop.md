# 07 — Panduan Frontend: Menghindari Tampilan Generik ("AI Slop")

**Versi:** 0.1 · **Pemilik:** Alzeta (standar), Ketua (penerapan) · **Berlaku untuk:** siapa pun yang menulis UI, termasuk asisten AI

---

## 1. Cara pakai dokumen ini

Antarmuka yang dibuat tanpa arah biasanya jatuh ke bentuk yang sama: kartu bulat berbayangan, gradasi ungu, ikon di lingkaran warna, kalimat promosi. Tidak salah secara teknis, tetapi tidak menunjukkan bahwa ini aplikasi **toko part komputer** yang dipakai kasir yang sedang diburu pelanggan.

Dokumen ini adalah **kontrak**:

- Sebelum menulis UI, baca `06-design-system.md` (nilai dan komponen), `tokens.css` (nilai sebenarnya), dan spesifikasi halaman di `08-page-specs.md`.
- Saat menulis, patuhi aturan di §4.
- Sebelum menggabungkan kode, jalankan checklist §10 dan pemeriksaan otomatis §11.
- Kalau memakai asisten AI untuk menulis UI, tempelkan templat di §12. Jangan hanya menulis "buat UI yang modern dan bersih": kata-kata itu menghasilkan templat generik.

---

## 2. Tanda-tanda tampilan generik dan penggantinya

| # | Tanda | Mengapa terasa generik | Gantinya di PartKu |
|---|---|---|---|
| 1 | Gradasi ungu-biru atau warna neon di tombol, latar, judul | Dipakai hampir semua templat; tidak ada hubungannya dengan toko | Satu aksen datar `--accent` |
| 2 | Semua isi dibungkus kartu: sudut sangat bulat, bayangan sama, jarak sama | Kit antarmuka yang seragam; hierarki hilang | Tabel dan panel berbatas 1 px; radius menurut peran (06 §4) |
| 3 | Kartu di dalam kartu | Kedalaman tanpa makna | Satu tingkat panel |
| 4 | Empat kartu statistik identik di atas dashboard, masing-masing dengan ikon berwarna | Pola paling umum; semua angka tampak sama penting | Dashboard disusun menurut tindakan: "Perlu tindakan" dulu (08, P02) |
| 5 | Ikon di lingkaran berwarna sebagai hiasan; emoji sebagai ikon | Hiasan, bukan informasi | Lucide, hanya untuk fungsi atau status, selalu bersama teks |
| 6 | Kaca buram (*glassmorphism*), blur, cahaya berpendar | Gaya, bukan fungsi; menurunkan keterbacaan | Tidak dipakai |
| 7 | Hero besar dengan judul promosi dan tombol ajakan di dalam aplikasi internal | Ini alat kerja, bukan halaman penjualan | Halaman langsung berisi tugasnya |
| 8 | "Selamat datang di platform masa depan", "Tingkatkan produktivitas Anda", lorem ipsum, "John Doe", "Acme Corp" | Teks yang bisa ditempel di aplikasi apa pun | Kalimat spesifik dan data seed nyata (01 §3) |
| 9 | Angka palsu ("99,9% uptime"), testimoni, logo mitra | Tidak ada gunanya di sistem toko | Tidak ada |
| 10 | Font bawaan yang dipakai di mana-mana (Inter, Roboto, Arial, bawaan framework) | Tidak ada keputusan di baliknya | Atkinson Hyperlegible, dengan alasan (06 §3) |
| 11 | Tulisan kecil HURUF KAPITAL di atas judul (*eyebrow*), atau keterangan dirangkai titik tengah ("AMD · AM4 · 6 core") | Penanda gaya yang diulang tanpa isi | Label kolom huruf biasa; pemisah berupa koma |
| 12 | Satu kata di judul diberi warna aksen | Hiasan | Judul satu warna |
| 13 | Panah "→" di akhir tautan ("Lihat selengkapnya →") | Penanda templat | Tautan menyebut aksinya: "Buka daftar barang" |
| 14 | Huruf mono untuk label kecil supaya "terlihat teknis" | Gaya tanpa alasan | Mono hanya untuk kode barang, nomor dokumen, dan nota cetak |
| 15 | Latar hampir hitam dengan aksen neon | Pasangan warna yang menandai "dark mode templat" | "Tinta malam" dengan aksen biru lembut (06 §2) |
| 16 | Setiap bagian memudar masuk, kartu naik saat disorot | Gerak tanpa fungsi | Gerak hanya sebagai tanggapan atas tindakan |
| 17 | Semua di tengah, tiga kolom fitur simetris | Susunan templat landing page | Rata kiri, susunan mengikuti isi |
| 18 | Hanya "jalur bahagia": tidak ada keadaan kosong, memuat, atau galat | Terlihat bagus di tangkapan layar, rusak di pemakaian | Keadaan wajib per halaman (§8) |
| 19 | Pesan dengan garis warna tebal di sisi kiri | Pola yang mudah dikenali sebagai bawaan | Latar tint penuh + ikon + teks |
| 20 | Tombol berbentuk kapsul di semua tempat | Satu bentuk untuk semua peran | Tombol 4 px; kapsul hanya untuk badge |

---

## 3. Satu hal yang diingat

Identitas PartKu bukan gradasi atau animasi. Identitasnya adalah **label SKU**: setiap kode barang dan nomor dokumen tampil di kotak tipis bergaya label rak dengan huruf mono. Itu yang membedakannya dari templat lain, dan itu fungsional (kode mudah dicocokkan dengan rak).

Aturan turunannya: semua elemen lain **tenang**. Tidak ada elemen lain yang meminta perhatian lebih dari label SKU, status stok, dan tombol utama.

---

## 4. Aturan keras

ID aturan dipakai saat review kode ("melanggar R-06").

| ID | Aturan |
|---|---|
| R-01 | Semua warna, ukuran huruf, spasi, dan radius berasal dari token di `tokens.css`. |
| R-02 | Hanya dua keluarga font: `--font-ui` dan `--font-kode`. Font kode hanya untuk `.kode` dan isi nota cetak. |
| R-03 | Hanya satu warna aksen. Warna status (hijau, kuning, merah) hanya untuk status. |
| R-04 | Satu tombol utama (`.btn-primary`) per layar. |
| R-05 | Radius mengikuti tabel peran (06 §4). Tidak ada `border-radius` bebas. |
| R-06 | Bayangan hanya untuk elemen melayang (dialog, dropdown). |
| R-07 | Satu set ikon (Lucide), satu ukuran dasar. Tidak ada emoji di antarmuka. |
| R-08 | Setiap layar diisi data seed yang masuk akal. Tidak ada lorem ipsum atau nama contoh generik. |
| R-09 | Data berbentuk daftar ditampilkan dalam tabel, bukan kartu. |
| R-10 | Kolom angka rata kanan dengan `.num`. |
| R-11 | Setiap halaman data punya keadaan memuat, kosong, galat, dan tanpa izin (§8). |
| R-12 | Status selalu ikon + teks + warna. |
| R-13 | Teks antarmuka berbahasa Indonesia sesuai glosarium §6. |
| R-14 | Aksi merusak selalu lewat dialog konfirmasi dengan fokus awal di Batal. |
| R-15 | Gerak hanya sebagai tanggapan atas tindakan, 120 ms, menghormati `prefers-reduced-motion`. |
| R-16 | Tidak ada hero, tombol ajakan, testimoni, atau statistik hiasan. |
| R-17 | Semua fungsi bisa dijangkau keyboard; fokus terlihat. |
| R-18 | Pesan galat menyebut apa yang salah **dan** cara memperbaikinya. |
| R-19 | Setiap elemen di layar punya fungsi. Elemen yang hanya menghias dihapus. |
| R-20 | Dua tema diuji di setiap halaman. |
| R-21 | Gambar barang hanya untuk identifikasi produk: rasio 1:1, thumbnail 40 px di daftar/Kasir, detail maksimal 12 rem, fallback ikon `image-off`; tidak ada gambar hiasan. |

---

## 5. Susunan halaman

**Dashboard (P02).** Urutan berdasarkan apa yang perlu dilakukan Admin sekarang:

1. *Perlu tindakan*: barang Habis dan Menipis (dengan tombol "Buat PO"), PO yang menunggu diterima.
2. *Penjualan hari ini*: satu angka total, jumlah transaksi, dibandingkan dengan kemarin.
3. *Transaksi terbaru*: tabel lima baris.

Tidak ada empat kartu angka sejajar. Angka total hari ini boleh besar karena itu memang informasi utama, tetapi hanya satu.

**Halaman daftar (P03, P08, P09, P13).** Judul + tombol utama di kanan, satu baris pencarian dan filter, tabel, paginasi.

**Formulir (P04, P10, P16).** Satu kolom, label di atas isian, bagian berjudul bila panjang, aksi di bawah rata kiri: **Simpan** (utama) lalu **Batal**. Galat tampil di bawah kolomnya, bukan sebagai satu daftar di atas.

**Halaman detail (P05, P11, P14).** Atas: label SKU atau nomor dokumen, nama, badge status, aksi. Bawah: bagian-bagian berurutan. Tidak lebih dari dua tingkat bagian.

**Kasir (P12).** Dua zona: kiri mencari dan memilih, kanan keranjang dan pembayaran. Total dan kembalian adalah angka terbesar di layar. Tombol Simpan dan cetak nota selalu terlihat tanpa menggulir.

---

## 6. Teks antarmuka (Bahasa Indonesia)

**Prinsip:** kalimat aktif; tombol berupa kata kerja; jelaskan dampak; tidak ada seruan, emoji, atau permintaan maaf berlebihan; hindari kata ganti, bila perlu pakai "Anda".

**Glosarium istilah**

| Pakai | Jangan pakai | Catatan |
|---|---|---|
| Masuk, Keluar | Login, Logout | |
| Simpan, Batal | Submit, Cancel | |
| Tambah barang, Ubah, Cari | Add, Edit, Search | |
| Nonaktifkan | Hapus | Untuk data yang punya riwayat (BR-05, BR-13) |
| Hapus | Delete | Hanya untuk data tanpa riwayat, misalnya kategori kosong |
| Pesan ke supplier | Order, Kirim | Draft → Dipesan |
| Terima barang | Receive, Konfirmasi | Dipesan → Diterima |
| Batalkan transaksi | Hapus transaksi | Void; transaksi tidak pernah dihapus |
| Sesuaikan stok | Edit stok, Koreksi | |
| Stok minimum | Batas stok, Min stok | |
| Menipis, Habis, Aman | Low, Out of stock | |
| Simpan dan cetak nota | Bayar | |
| Mutasi stok | Log stok, History stok | Riwayat perubahan stok |

**Pola pesan**

| Jenis | Pola | Contoh |
|---|---|---|
| Galat | Apa yang salah. Cara memperbaiki. | "SKU FAN-12-008 sudah dipakai barang lain. Gunakan kode yang berbeda." |
| Keadaan kosong | Mengapa kosong. Langkah berikutnya (tombol). | "Belum ada pesanan pembelian. Buat PO pertama untuk menambah stok dari supplier." |
| Konfirmasi | Pertanyaan. Dampak. | "Nonaktifkan CPU cooler tower? Barang tidak akan muncul di Kasir. Riwayatnya tetap tersimpan." |
| Hasil singkat (toast) | Hasil dalam bentuk lampau. | "Barang disimpan." |

**Sebelum dan sesudah**

| Generik | Spesifik |
|---|---|
| "Oops! Terjadi kesalahan 😢" | "Transaksi belum tersimpan. Stok Thermal paste 4 g tinggal 3. Kurangi jumlahnya." |
| "Selamat datang kembali, Pengguna! 🚀" | (tidak ada sapaan; judul halaman: "Dashboard") |
| "Data tidak ditemukan" | "Barang untuk 'ddr5' tidak ditemukan. Coba kata lain, misalnya merek, kode, atau socket." |
| "Apakah Anda yakin?" | "Batalkan PO-20261224-0003? PO yang dibatalkan tidak bisa dibuka kembali." |
| "Error 422" | "Jumlah harus berupa bilangan bulat, minimal 1." |
| "Sukses!" | "PO diterima. Stok 3 barang diperbarui." |

**Format**

| Data | Format | Contoh |
|---|---|---|
| Uang | `Rp` + spasi tak terputus + titik ribuan, tanpa desimal | `Rp 1.250.000` |
| Tanggal | Hari, singkatan bulan, tahun | `30 Des 2026` |
| Tanggal dan jam | Tanggal, titik, jam 24 | `30 Des 2026, 14.05` |
| Jumlah stok | Bilangan bulat, titik ribuan, diikuti satuan di kolom atau label | `24` (satuan di header kolom) |

---

## 7. Pola interaksi Kasir (utamakan keyboard dan kecepatan)

- Saat halaman Kasir dibuka, fokus ada di kolom cari.
- Hasil pencarian muncul saat mengetik (jeda 200 ms). Baris pertama tersorot. Panah atas dan bawah memindahkan sorotan. **Enter** menambahkan barang ke keranjang dan mengembalikan fokus ke kolom cari.
- Pencarian cocok dengan SKU, nama, merek, dan spesifikasi kunci (FR-SAL-01). Hasil menampilkan stok dan harga di baris yang sama.
- Jumlah bisa diketik atau diatur dengan tombol plus dan minus besar.
- **Ctrl + Enter** menyimpan dan mencetak nota, hanya bila bayar cukup.
- Setelah simpan: nota tampil, lalu keranjang kosong dan fokus kembali ke kolom cari.
- Tombol Simpan dinonaktifkan sesaat setelah diklik untuk mencegah kirim ganda (TC-SAL-16).

---

## 8. Keadaan wajib per halaman

✔ = wajib ada dan diuji.

| Halaman | Memuat | Kosong | Galat | Tanpa izin | Sukses |
|---|---|---|---|---|---|
| P01 Login | | | ✔ | | |
| P02 Dashboard | ✔ | ✔ (tiap bagian) | ✔ | ✔ | |
| P03 Daftar barang | ✔ | ✔ (belum ada barang; pencarian tanpa hasil) | ✔ | | |
| P04 Form barang | | | ✔ (per kolom) | ✔ | ✔ |
| P05 Detail dan mutasi | ✔ | ✔ (belum ada mutasi) | ✔ | | |
| P06 Kategori | ✔ | ✔ | ✔ | ✔ | ✔ |
| P08 Supplier | ✔ | ✔ | ✔ | ✔ | ✔ |
| P09 Daftar pembelian | ✔ | ✔ | ✔ | ✔ | |
| P10 Form PO | | ✔ (belum ada item) | ✔ | ✔ | ✔ |
| P11 Detail PO | ✔ | | ✔ | ✔ | ✔ |
| P12 Kasir | ✔ | ✔ (keranjang kosong; barang tidak ditemukan) | ✔ | | ✔ |
| P13 Riwayat penjualan | ✔ | ✔ | ✔ | | |
| P14 Detail dan nota | ✔ | | ✔ | ✔ | ✔ |
| P15 Laporan | ✔ | ✔ (rentang tanpa data) | ✔ | ✔ | |
| P16 Pengguna | ✔ | | ✔ | ✔ | ✔ |
| P17 Halaman 403 dan 404 | | | ✔ | | |

---

## 9. Responsif

- Rancang dari 360 px ke atas. Uji di 360, 768, 1366 px.
- Di ≤ 600 px, baris tabel ditumpuk menjadi blok berlabel kolom (label diisi `shell.js`). Elemennya tetap `<table>`. Judul kolom disembunyikan secara visual, sehingga urut lewat judul tidak tersedia di HP. Di layar lebih lebar, tabel bergulir di dalam `.table-wrap`; halaman tidak pernah bergulir ke samping.
- Di layar sempit, kolom tabel yang tidak penting disembunyikan (misalnya lokasi rak), bukan dipaksa kecil.
- Area sentuh minimal 44 px di Kasir.

---

## 10. Checklist review (salin ke deskripsi pull request)

```markdown
### Checklist UI (07-frontend-anti-slop)
- [ ] Tidak ada warna, font, atau radius di luar token (R-01, R-02, R-05)
- [ ] Hanya satu tombol utama per layar (R-04)
- [ ] Tidak ada gradasi, kaca buram, bayangan di luar elemen melayang (R-06)
- [ ] Tidak ada emoji atau ikon dekoratif (R-07, R-19)
- [ ] Data seed nyata, tidak ada lorem ipsum atau nama contoh generik (R-08)
- [ ] Daftar data berupa tabel, angka rata kanan (R-09, R-10)
- [ ] Keadaan memuat, kosong, galat, tanpa izin sudah dibuat dan dilihat (R-11)
- [ ] Status memakai ikon + teks + warna (R-12)
- [ ] Teks sesuai glosarium dan pola pesan (R-13, R-18)
- [ ] Aksi merusak memakai dialog konfirmasi (R-14)
- [ ] Bisa dioperasikan dengan keyboard, fokus terlihat (R-17)
- [ ] Sudah dilihat di tema Terang dan Gelap, lebar 360, 768, 1366 px (R-20)
- [ ] Sesuai spesifikasi halaman di 08-page-specs.md
```

---

## 11. Pemeriksaan otomatis

Jalankan dari akar repo. Hasil kosong berarti lolos; hasil yang muncul perlu ditinjau.

```bash
# 1. Warna di luar tokens.css (CSS dan atribut style)
grep -rnE '#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b|rgba?\(|hsla?\(' public/css --include='*.css' --exclude='tokens.css'
grep -rnE 'style="[^"]*(#[0-9A-Fa-f]{3,6}|rgb|hsl)' src/views

# 2. Gradasi, blur, bayangan di luar elemen melayang
grep -rnE 'gradient|backdrop-filter|filter: *blur|box-shadow' public/css src/views --include='*.css' --include='*.njk' --include='*.ts' --exclude='tokens.css'

# 3. Font selain token
grep -rnE 'font-family' public/css --include='*.css' --exclude='tokens.css'

# 4. Teks contoh generik
grep -rniE 'lorem|ipsum|john doe|jane doe|acme|example\.com' src/views prisma

# 5. Emoji dan panah hiasan di tampilan (grep -P perlu locale UTF-8; di macOS pakai ripgrep: rg)
LC_ALL=C.UTF-8 grep -rnP '[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]' src/views
grep -rnE '&rarr;|→' src/views
```

Perintah nomor 2 bisa menampilkan `box-shadow: var(--shadow-overlay)` pada dialog atau dropdown; itu sah. Yang dicari adalah bayangan, gradasi, atau blur lain. Perintah nomor 1 tidak menandai tautan seperti `href="#top"` karena hanya memeriksa atribut `style` dan berkas CSS.

---

## 12. Templat perintah untuk asisten AI

Tempelkan, isi bagian dalam kurung siku, dan lampirkan `tokens.css`, `06-design-system.md`, serta bagian halaman dari `08-page-specs.md`.

```text
Kamu menulis tampilan untuk PartKu, sistem informasi toko part komputer
(Express + Nunjucks, tanpa SPA). Kerjakan satu halaman saja: [P03 Daftar barang].

Baca dan patuhi:
- tokens.css: seluruh warna, ukuran huruf, spasi, radius berasal dari variabel ini
- 06-design-system.md: komponen dan pemetaan status
- 08-page-specs.md bagian [P03]: isi, aksi, validasi, keadaan
- 07-frontend-anti-slop.md: aturan R-01 sampai R-20

Larangan keras:
- Tidak boleh ada warna heksadesimal, rgb(), atau hsl() selain var(--...)
- Tidak boleh gradasi, blur, kaca buram, emoji, ikon di lingkaran berwarna
- Tidak boleh kartu bersudut besar berbayangan; daftar data wajib berupa tabel
- Tidak boleh hero, tombol ajakan, testimoni, teks "selamat datang"
- Tidak boleh font selain var(--font-ui) dan var(--font-kode) (kode saja)
- Tidak boleh animasi selain transisi hover 120 ms
- Tidak boleh kata promosi; teks harus spesifik dan berbahasa Indonesia sesuai glosarium

Wajib:
- Gunakan data seed dari 01-project-brief.md bagian 3
- Buat keadaan memuat, kosong, galat, dan tanpa izin
- Status memakai badge dengan ikon Lucide + teks
- Kolom angka memakai kelas .num
- SKU memakai kelas .kode
- Semua kontrol bisa dioperasikan dengan keyboard, fokus terlihat

Keluaran:
1. Berkas template Nunjucks dan CSS (CSS hanya memakai var(--...))
2. Daftar token yang dipakai
3. Catatan keputusan layout yang tidak ada di spesifikasi
```

**Cara memakai AI dengan benar**

- Satu halaman per perintah. Minta komponen dulu (tombol, badge, tabel), baru halaman.
- Jangan memakai kata "modern", "bersih", "profesional" sebagai instruksi. Kata itu tidak membawa keputusan desain. Rujuk token dan spesifikasi.
- Jalankan §11 dan checklist §10 pada hasilnya. AI cenderung kembali ke kartu dan gradasi saat instruksi kurang tegas.
- Lihat hasilnya di kedua tema sebelum menerima.

---

## 13. Tiga uji cepat kualitas visual

1. **Uji tukar nama.** Ganti "PartKu" dengan nama aplikasi lain. Jika halaman terasa cocok untuk aplikasi apa pun, halaman itu terlalu generik.
2. **Uji tutup logo.** Tangkap layar, tutup logo dan judul. Apakah masih terlihat bahwa ini sistem toko yang bekerja dengan kode barang, rak, dan stok?
3. **Uji kasir.** Minta seseorang yang bukan anggota tim menjual satu barang tanpa petunjuk (NFR-QUAL-01). Amati di mana ia berhenti.
