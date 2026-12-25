# 03 — Spesifikasi Kebutuhan (SRS-ready)

**Versi:** 0.2 (20 Des 2026, basis data PostgreSQL) · **Pemilik:** Ketua (isi), Oky (penyempurna dan pemelihara SRS formal) · **Dipakai oleh:** semua

Dokumen ini adalah **sumber** untuk dokumen SRS/SKPL di laporan (artefak a). Struktur bab mengikuti pola SRS pada Materi 5: pendahuluan, deskripsi umum, kebutuhan pengguna, kebutuhan sistem (fungsional dan nonfungsional), antarmuka, lalu validasi.

**Cara membaca ID**

| Awalan | Arti | Contoh |
|---|---|---|
| UR | User requirement (kebutuhan pengguna, tingkat abstrak) | UR-05 |
| FR | Functional requirement (kebutuhan sistem, rinci) | FR-SAL-06 |
| NFR | Non-functional requirement | NFR-PERF-01 |
| BR | Business rule (aturan bisnis) | BR-01 |
| UC | Use case (di `04`) | UC-11 |
| P | Halaman (di `08`) | P12 |
| TC | Test case (di `09`) | TC-SAL-01 |

**Prioritas (MoSCoW):** **M** = Must (wajib untuk demo), **S** = Should (dikerjakan bila Must aman), **C** = Could (bonus).

---

## 1. Pendahuluan

### 1.1 Tujuan
Mendefinisikan layanan dan batasan sistem PartKu agar dapat dirancang, dibangun, dan diuji secara konsisten oleh tim.

### 1.2 Ruang lingkup
Lihat `01-project-brief.md` §4. Sistem mencakup modul Inventory, Purchasing, dan Sales untuk satu toko part komputer, ditambah autentikasi, dashboard, laporan, dan pilihan tema tampilan.

### 1.3 Definisi

| Istilah | Arti |
|---|---|
| SKU | Kode unik barang, contoh `FAN-12-008` |
| Stok | Jumlah barang yang tersedia saat ini, dalam `pcs` |
| Stok minimum | Batas stok yang ditetapkan per barang untuk menandai Menipis |
| Mutasi stok | Satu catatan perubahan stok: jenis, jumlah plus atau minus, stok sebelum dan sesudah |
| PO | Purchase Order, pesanan pembelian ke supplier |
| Void | Pembatalan transaksi penjualan yang sudah selesai |
| Snapshot | Salinan nilai (nama, harga, masa garansi) yang disimpan di transaksi, tidak berubah walau data barang berubah |
| Spesifikasi kunci | Teks ringkas ciri teknis barang yang dapat dicari, misalnya `Socket AM4, DDR4` |
| Masa garansi | Lama garansi barang dalam bulan; 0 berarti tanpa garansi. Disalin ke transaksi dan tercetak di nota |

### 1.4 Referensi
Materi RPL 1–11 (Pendahuluan sampai Pengujian), Pressman *Software Engineering: A Practitioner's Approach* 9th ed., Sommerville *Software Engineering* 10th ed., Kung *Software Engineering: An Agile Unified Methodology*.

---

## 2. Deskripsi umum

### 2.1 Perspektif produk
Aplikasi web mandiri (*stand-alone*), diakses lewat browser di jaringan toko. Satu basis data. Tidak terhubung ke sistem lain (lihat konteks di `04` §1 dan `05` §3).

### 2.2 Fungsi produk (ringkas)
Mengelola barang dan stok, mencatat pembelian dari supplier, mencatat penjualan tunai dan mencetak nota, menampilkan ringkasan dan laporan.

### 2.3 Karakteristik pengguna
Admin (pemilik atau pengelola) dan Kasir. Profil lengkap di `01` §5.

### 2.4 Batasan
- Tim 4 orang, waktu sampai 2 Januari 2027.
- Berbasis web (diperbolehkan dan diberi nilai bonus pada spesifikasi tubes).
- Harus menghasilkan artefak a–f pada spesifikasi tubes.

### 2.5 Asumsi dan ketergantungan
- Toko punya satu cabang dan satu gudang.
- Semua harga dalam Rupiah bulat.
- Pengguna memakai browser modern dengan JavaScript aktif.
- Jaringan lokal atau internet tersedia selama jam kerja.

---

## 3. Kebutuhan pengguna (UR)

Ditulis dalam bahasa alami, sudut pandang pengguna (Materi 5: *user requirements*).

| ID | Kebutuhan pengguna | Prioritas |
|---|---|---|
| UR-01 | Pengguna dapat masuk ke sistem dengan akun sendiri dan hanya mengakses fitur sesuai perannya. | M |
| UR-02 | Admin dapat mengelola data barang dan kategori. | M |
| UR-03 | Admin dan Kasir dapat melihat stok setiap barang dan mengetahui barang yang hampir atau sudah habis. | M |
| UR-04 | Admin dapat mengelola supplier dan mencatat pembelian barang dari supplier sampai barang diterima. | S |
| UR-05 | Kasir dapat mencatat penjualan barang secara cepat dan mencetak nota. | M |
| UR-06 | Stok selalu akurat: bertambah otomatis saat barang diterima, berkurang otomatis saat terjual, dan setiap perubahan bisa ditelusuri. | M |
| UR-07 | Admin dapat melihat ringkasan kondisi toko dan laporan penjualan. | M |
| UR-08 | Pengguna dapat memilih tampilan terang atau gelap. | M |

---

## 4. Kebutuhan sistem fungsional (FR)

Ditulis sebagai pernyataan "Sistem harus ..." yang bisa diuji (Materi 5: *verifiability*). Kolom UR dan BR untuk keterlacakan.

### 4.1 Autentikasi dan pengguna (AUTH)

| ID | Kebutuhan | P | UR | BR |
|---|---|---|---|---|
| FR-AUTH-01 | Sistem harus menampilkan form login (username, password) dan memverifikasi kredensial terhadap akun aktif. | M | UR-01 | |
| FR-AUTH-02 | Jika login gagal, sistem harus menampilkan pesan umum yang tidak menyebutkan apakah username atau password yang salah. | M | UR-01 | |
| FR-AUTH-03 | Sistem harus membatasi akses halaman dan aksi berdasarkan peran (Admin, Kasir) di sisi server; akses tidak sah menghasilkan halaman 403, pengguna belum login diarahkan ke login. | M | UR-01 | BR-15 |
| FR-AUTH-04 | Sistem harus menyediakan logout yang mengakhiri sesi. | M | UR-01 | |
| FR-AUTH-05 | Admin harus dapat menambah, mengubah, menonaktifkan pengguna dan mereset password pengguna. Admin tidak boleh menonaktifkan atau mengubah peran akunnya sendiri. | S | UR-01 | |

### 4.2 Inventory (INV)

| ID | Kebutuhan | P | UR | BR |
|---|---|---|---|---|
| FR-INV-01 | Admin harus dapat menambah, mengubah, dan menghapus kategori; kategori yang masih dipakai barang tidak dapat dihapus. | M | UR-02 | BR-14 |
| FR-INV-02 | Admin harus dapat menambah barang dengan data: SKU, nama, kategori, merek, spesifikasi kunci, masa garansi (bulan), lokasi rak, satuan, harga beli, harga jual, stok awal, stok minimum, dan gambar barang opsional (satu berkas JPG/PNG/WebP maksimal 2 MB). | M | UR-02 | BR-06, BR-12 |
| FR-INV-03 | Sistem harus menolak data barang yang tidak valid: SKU duplikat, kolom wajib kosong, angka bukan bilangan bulat atau negatif, serta berkas gambar bukan JPG/PNG/WebP atau lebih dari 2 MB, dan menampilkan pesan di samping kolom yang salah. | M | UR-02 | BR-06, BR-12 |
| FR-INV-04 | Admin harus dapat mengubah data barang, termasuk mengganti atau menghapus gambar barang; formulir ubah tidak boleh mengubah stok. | M | UR-02 | BR-10 |
| FR-INV-05 | Admin harus dapat menonaktifkan dan mengaktifkan kembali barang; barang yang punya riwayat transaksi atau mutasi tidak dapat dihapus; barang nonaktif tidak muncul di halaman Kasir dan PO baru. | M | UR-02 | BR-05 |
| FR-INV-06 | Sistem harus menampilkan daftar barang dengan pencarian (SKU, nama, merek, spesifikasi kunci), filter kategori dan status stok, pengurutan, dan paginasi. | M | UR-03 | |
| FR-INV-07 | Sistem harus menandai status stok setiap barang: Aman, Menipis, atau Habis. | M | UR-03 | BR-07 |
| FR-INV-08 | Sistem harus menampilkan riwayat mutasi stok pada detail barang, terbaru di atas. | M | UR-06 | BR-10 |
| FR-INV-09 | Admin harus dapat menyesuaikan stok dengan mengisi stok hasil hitung fisik dan alasan wajib; sistem mencatat selisihnya sebagai mutasi. | M | UR-06 | BR-01, BR-10 |

### 4.3 Purchasing (PUR)

| ID | Kebutuhan | P | UR | BR |
|---|---|---|---|---|
| FR-PUR-01 | Admin harus dapat menambah, mengubah, dan menonaktifkan supplier. | S | UR-04 | BR-13 |
| FR-PUR-02 | Admin harus dapat membuat PO: memilih supplier dan menambah minimal satu item (barang, jumlah, harga beli); PO baru berstatus Draft. | S | UR-04 | BR-02, BR-08, BR-12 |
| FR-PUR-03 | Sistem harus menghitung subtotal tiap item dan total PO secara otomatis. | S | UR-04 | |
| FR-PUR-04 | Admin harus dapat mengubah PO selama berstatus Draft dan mengubah statusnya menjadi Dipesan. | S | UR-04 | BR-02 |
| FR-PUR-05 | Admin harus dapat menerima barang dari PO berstatus Dipesan; sistem menambah stok setiap item, mencatat mutasi, mengubah status menjadi Diterima, serta menyimpan tanggal dan penerima, dalam satu transaksi database. | S | UR-06 | BR-03, BR-10 |
| FR-PUR-06 | Sistem harus mencegah PO berstatus Diterima atau Dibatalkan diubah atau diterima lagi. | S | UR-04 | BR-02, BR-03 |
| FR-PUR-07 | Admin harus dapat membatalkan PO berstatus Draft atau Dipesan dengan alasan; PO Diterima tidak dapat dibatalkan. | S | UR-04 | BR-02 |
| FR-PUR-08 | Sistem harus menampilkan daftar PO dengan filter status, supplier, dan rentang tanggal, serta halaman detail PO. | S | UR-04 | |

### 4.4 Sales (SAL)

| ID | Kebutuhan | P | UR | BR |
|---|---|---|---|---|
| FR-SAL-01 | Kasir harus dapat mencari barang aktif (SKU, nama, merek, spesifikasi kunci) dan menambahkannya ke keranjang; hasil pencarian menampilkan stok. | M | UR-05 | BR-05 |
| FR-SAL-02 | Sistem harus menolak jumlah yang melebihi stok tersedia dan menampilkan sisa stok; barang berstok 0 tidak dapat ditambahkan. | M | UR-05 | BR-01 |
| FR-SAL-03 | Kasir harus dapat mengubah jumlah dan menghapus item dari keranjang sebelum menyimpan. | M | UR-05 | BR-12 |
| FR-SAL-04 | Sistem harus menghitung subtotal tiap item dan total keranjang secara otomatis. | M | UR-05 | |
| FR-SAL-05 | Kasir harus dapat memasukkan jumlah bayar tunai; sistem menolak simpan bila bayar kurang dari total dan menampilkan kembalian. | M | UR-05 | BR-11 |
| FR-SAL-06 | Saat transaksi disimpan, sistem harus dalam satu transaksi database: menyimpan header dan detail (dengan snapshot nama, harga, dan masa garansi), mengurangi stok, dan mencatat mutasi; bila salah satu langkah gagal, tidak ada perubahan data. Penekanan ganda tombol Simpan tidak boleh membuat dua transaksi. | M | UR-05, UR-06 | BR-01, BR-04, BR-10 |
| FR-SAL-07 | Sistem harus membuat nomor transaksi unik otomatis. | M | UR-05 | BR-08 |
| FR-SAL-08 | Sistem harus menampilkan nota yang dapat dicetak melalui fitur cetak browser, dengan masa garansi pada setiap item yang bergaransi. | M | UR-05 | |
| FR-SAL-09 | Sistem harus menampilkan riwayat penjualan dengan filter tanggal; Kasir hanya melihat transaksinya sendiri, Admin melihat semua. | M | UR-07 | BR-15 |
| FR-SAL-10 | Admin harus dapat membatalkan (void) transaksi Selesai dengan alasan wajib; sistem mengembalikan stok, mencatat mutasi, dan tidak menghitung transaksi itu di laporan. | S | UR-06 | BR-09, BR-10 |

### 4.5 Dashboard dan laporan (REP)

| ID | Kebutuhan | P | UR | BR |
|---|---|---|---|---|
| FR-REP-01 | Dashboard Admin harus menampilkan: total dan jumlah transaksi hari ini, jumlah barang Menipis dan Habis dengan daftar barang yang perlu restock, serta PO yang menunggu diterima. | M | UR-07 | BR-09 |
| FR-REP-02 | Sistem harus menampilkan laporan penjualan per rentang tanggal: daftar transaksi dan totalnya. | S | UR-07 | BR-09 |
| FR-REP-03 | Sistem harus menampilkan barang terlaris (10 teratas berdasarkan jumlah terjual) per rentang tanggal. | C | UR-07 | BR-09 |
| FR-REP-04 | Sistem harus menampilkan laporan barang Menipis dan Habis. | S | UR-03 | BR-07 |
| FR-REP-05 | Sistem harus dapat mengekspor laporan penjualan ke file CSV. | C | UR-07 | |

### 4.6 Tampilan umum (UI)

| ID | Kebutuhan | P | UR | BR |
|---|---|---|---|---|
| FR-UI-01 | Pengguna harus dapat berganti tema Terang atau Gelap dari top bar; pilihan disimpan di browser; tanpa pilihan, tema mengikuti pengaturan perangkat. | M | UR-08 | |
| FR-UI-02 | Sistem harus menampilkan konfirmasi sebelum aksi yang merusak atau tidak dapat dibatalkan (nonaktifkan, batalkan PO, void, penyesuaian stok). | M | UR-02 | |
| FR-UI-03 | Setiap halaman data harus menampilkan keadaan memuat, kosong (dengan petunjuk langkah berikutnya), dan galat (dengan cara memperbaiki). | S | UR-03 | |

---

## 5. Kebutuhan nonfungsional (NFR)

Dikelompokkan menurut tipe pada Kung (Performance, Quality, Safety, Security, Interface) dan dipetakan ke tipe Sommerville (Product, Organizational, External). Setiap NFR ditulis terukur agar bisa diuji.

| ID | Tipe (Kung / Somm.) | Kebutuhan | P |
|---|---|---|---|
| NFR-PERF-01 | Performance / Product | Halaman daftar barang termuat dalam ≤ 2 detik dengan 1.000 barang pada jaringan lokal. | S |
| NFR-PERF-02 | Performance / Product | Pencarian barang di halaman Kasir menampilkan hasil dalam ≤ 1 detik dengan 1.000 barang. | S |
| NFR-PERF-03 | Performance / Product | Penyimpanan transaksi (10 item) selesai dalam ≤ 2 detik. | S |
| NFR-QUAL-01 | Quality (usability) / Product | Pengguna baru yang bukan anggota tim dapat menyelesaikan satu transaksi penjualan satu barang dalam ≤ 3 menit tanpa bantuan. | M |
| NFR-QUAL-02 | Quality (maintainability) / Product | Kode berstruktur berlapis; aturan bisnis hanya berada di lapisan service; satu modul satu folder. | M |
| NFR-QUAL-03 | Quality (reliability) / Product | Stok tidak pernah negatif, termasuk saat dua kasir menjual barang yang sama bersamaan; operasi yang mengubah stok bersifat atomik. | M |
| NFR-QUAL-04 | Quality (efisiensi kerja) / Product | Transaksi satu barang dapat diselesaikan Kasir dalam ≤ 6 interaksi (klik, ketik, tekan tombol). | S |
| NFR-SAFE-01 | Safety (integritas data) / Product | Data yang punya riwayat tidak pernah dihapus permanen; hanya dinonaktifkan atau diberi status. | M |
| NFR-SAFE-02 | Safety (pemulihan) / Product | Repo menyertakan migrasi dan seed, serta prosedur mengembalikan data awal dengan satu perintah (`npm run db:reset`, yaitu `prisma migrate reset` lalu `prisma db seed`). | S |
| NFR-SEC-01 | Security / Product | Password disimpan sebagai hash (bcrypt atau argon2), tidak pernah teks biasa. | M |
| NFR-SEC-02 | Security / Product | Otorisasi diperiksa di server pada setiap rute; menyembunyikan menu saja tidak cukup. | M |
| NFR-SEC-03 | Security / Product | Sistem terlindung dari CSRF, XSS (keluaran di-escape), dan SQL injection (query berparameter). | M |
| NFR-SEC-04 | Security / Product | Sesi berakhir setelah 120 menit tanpa aktivitas. | S |
| NFR-INT-01 | Interface / Product | Tampilan responsif dari lebar 360 px sampai 1920 px; tabel lebar bergulir di dalam wadahnya sendiri. | M |
| NFR-INT-02 | Interface / Product | Tersedia tema Terang dan Gelap pada semua halaman. | M |
| NFR-INT-03 | Interface / Product | Kontras teks minimal 4,5:1 (WCAG AA) di kedua tema; status tidak dibedakan hanya dengan warna. | M |
| NFR-INT-04 | Interface / Product | Bahasa antarmuka Indonesia; uang ditampilkan `Rp 1.250.000`; tanggal `30 Des 2026`; angka rata kanan di tabel. | M |
| NFR-INT-05 | Interface / Product | Fokus keyboard selalu terlihat; alur Kasir utama dapat dijalankan hanya dengan keyboard. | S |
| NFR-ORG-01 | — / Organizational | Pengembangan memakai proses Agile ringan (sprint, daily check, review) dan dokumentasi sesuai paket dokumen ini. | M |
| NFR-ORG-02 | — / Organizational | Kode dikelola di Git dengan konvensi cabang dan commit pada `10-team-workflow.md`. | M |
| NFR-EXT-01 | — / External | Memenuhi spesifikasi tubes: artefak a–f, dikumpulkan paling lambat 2 Januari 2027 dalam zip atau rar ke Edlink. | M |
| NFR-EXT-02 | — / External | Berjalan di Chrome, Edge, atau Firefox (dua versi terakhir) tanpa instalasi di sisi klien. | M |
| NFR-EXT-03 | — / External | Pencetakan nota memakai fitur cetak browser, tanpa driver printer khusus. | M |

Properti NFR (Materi 5): speed → NFR-PERF; ease of use → NFR-QUAL-01, NFR-QUAL-04; reliability dan robustness → NFR-QUAL-03, NFR-SAFE; portability → NFR-EXT-02; size tidak dibatasi.

---

## 6. Aturan bisnis (BR)

| ID | Aturan |
|---|---|
| BR-01 | Stok tidak boleh negatif dalam kondisi apa pun. |
| BR-02 | Status PO: Draft → Dipesan → Diterima. Draft dan Dipesan dapat menjadi Dibatalkan. Diterima dan Dibatalkan bersifat final. Transisi lain dilarang. |
| BR-03 | PO hanya dapat diterima satu kali dan secara penuh (tanpa penerimaan sebagian); stok bertambah sesuai jumlah tiap item. |
| BR-04 | Nama, harga, dan masa garansi barang disalin (snapshot) ke detail transaksi saat disimpan; perubahan data barang kemudian tidak mengubah transaksi lama. |
| BR-05 | Barang yang punya riwayat hanya boleh dinonaktifkan, tidak dihapus; barang nonaktif tidak tampil di Kasir dan PO baru, tetapi tetap tampil di riwayat. |
| BR-06 | SKU unik, tanpa membedakan huruf besar dan kecil. |
| BR-07 | Habis jika stok = 0; Menipis jika 0 < stok ≤ stok minimum; Aman jika stok > stok minimum. |
| BR-08 | Nomor dokumen otomatis: transaksi `TRX-YYYYMMDD-NNNN`, PO `PO-YYYYMMDD-NNNN`; NNNN berurut per hari mulai 0001. |
| BR-09 | Hanya Admin yang dapat void; void mengembalikan stok; alasan wajib; transaksi Void tidak dihitung di laporan dan dashboard. |
| BR-10 | Setiap perubahan stok wajib tercatat sebagai mutasi: jenis, jumlah plus atau minus, stok sebelum dan sesudah, referensi dokumen, pengguna, waktu. |
| BR-11 | Pembayaran tunai: bayar ≥ total; kembalian = bayar − total. |
| BR-12 | Jumlah (qty) bilangan bulat ≥ 1. Harga bilangan bulat Rupiah ≥ 0. Stok awal dan stok minimum bilangan bulat ≥ 0. Masa garansi bilangan bulat ≥ 0 (bulan). Setiap nilai uang (harga, subtotal, total) paling besar 2.000.000.000. |
| BR-13 | Supplier yang pernah dipakai PO hanya boleh dinonaktifkan, tidak dihapus. |
| BR-14 | Kategori yang masih dipakai barang tidak boleh dihapus. |
| BR-15 | Cakupan data per peran: Kasir hanya melihat transaksi yang ia buat; Admin melihat semua. |

---

## 7. Antarmuka eksternal

| Jenis | Kebutuhan |
|---|---|
| Antarmuka pengguna | Lihat `06-design-system.md`, `07-frontend-anti-slop.md`, `08-page-specs.md`. Satu top bar dan satu menu samping di semua halaman. |
| Perangkat keras | Komputer atau tablet dengan browser; printer apa pun yang didukung browser untuk nota. |
| Perangkat lunak | Node.js (LTS) dan basis data relasional yang mendukung transaksi (PostgreSQL untuk versi ini). |
| Komunikasi | HTTP atau HTTPS antara browser dan server. Tidak ada API pihak ketiga. |

---

## 8. Matriks keterlacakan (UR → FR → UC → Halaman → TC)

| UR | FR | UC | Halaman | TC |
|---|---|---|---|---|
| UR-01 | FR-AUTH-01..05 | UC-01, UC-02 | P01, P16, P17 | TC-AUTH-01..08 |
| UR-02 | FR-INV-01..05, FR-UI-02 | UC-03, UC-04 | P03, P04, P06 | TC-INV-01..06, TC-INV-11, TC-INV-15, TC-UI-03 |
| UR-03 | FR-INV-06, FR-INV-07, FR-REP-04, FR-UI-03 | UC-05, UC-16 | P03, P05, P15 | TC-INV-07, TC-INV-08, TC-INV-14, TC-REP-04, TC-UI-04 |
| UR-04 | FR-PUR-01..08 | UC-07..UC-10 | P08..P11 | TC-PUR-01..09 |
| UR-05 | FR-SAL-01..08 | UC-11, UC-12 | P12, P14 | TC-SAL-01..11, TC-SAL-15..20 |
| UR-06 | FR-INV-08, FR-INV-09, FR-PUR-05, FR-SAL-06, FR-SAL-10 | UC-05, UC-06, UC-09, UC-11, UC-14 | P05, P07, P11, P12, P14 | TC-INV-09, TC-INV-10, TC-INV-12, TC-INV-13, TC-PUR-04, TC-SAL-01, TC-SAL-13, TC-SAL-14 |
| UR-07 | FR-SAL-09, FR-REP-01..03, FR-REP-05 | UC-13, UC-15, UC-16 | P02, P13, P15 | TC-SAL-12, TC-REP-01..03, TC-REP-05 |
| UR-08 | FR-UI-01 | UC-17 | Semua | TC-UI-01, TC-UI-02 |

NFR dilacak langsung ke `TC-NFR-*` pada `09-test-plan.md` §6.

---

## 9. Validasi requirement (Materi 5)

Lakukan checklist ini pada setiap perubahan besar dan sebelum Sprint 1 dimulai. Pemilik: Oky; peninjau: seluruh tim (*formal technical review*, Materi 10).

| Pemeriksaan | Pertanyaan | Status |
|---|---|---|
| Validity | Apakah requirement mencerminkan kebutuhan nyata pengguna (cek dengan hasil wawancara toko)? | ☐ |
| Consistency | Adakah dua requirement yang saling bertentangan atau mendeskripsikan fungsi yang sama dengan cara berbeda? | ☐ |
| Completeness | Apakah semua fungsi dan batasan yang dimaksud pengguna sudah tercakup, termasuk jalur gagal? | ☐ |
| Realism | Apakah bisa dibangun dalam waktu dan tim yang ada? (Gunakan prioritas M/S/C.) | ☐ |
| Verifiability | Apakah setiap requirement punya minimal satu test case yang bisa dijalankan? (Lihat `09` §7.) | ☐ |
| Tidak ambigu | Apakah ada kata kabur seperti "cepat", "mudah", "user friendly" tanpa angka? | ☐ |

## 10. Aturan menulis requirement

- Satu requirement, satu hal. Kalau ada kata "dan" yang menyambung dua fungsi berbeda, pecah.
- Pakai "harus" untuk wajib, "dapat" untuk opsional, "tidak boleh" untuk larangan.
- Hindari kata yang tak terukur. Ganti "cepat" dengan angka (NFR-PERF).
- Tulis **apa** yang dilakukan sistem, bukan **bagaimana** (Materi 6: fokus pada *what*, bukan *how*).
- Perubahan requirement dicatat di *change log* pada `10-team-workflow.md` §2.
