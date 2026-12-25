# 08 — Spesifikasi Halaman

**Versi:** 0.1 · **Pemilik:** Alzeta (UI/UX Designer) · **Pelaksana:** Ketua · **Acuan:** `02-user-flow.md`, `03-requirements.md`, `06-design-system.md`, `07-frontend-anti-slop.md`

Setiap halaman di sini adalah **kontrak antara desain dan kode**. Alzeta membuat wireframe dan mockup Figma dari spesifikasi ini; Ketua membangun halaman sesuai spesifikasi dan mockup. Kalau implementasi menyimpang, perbarui dokumen ini dulu (lihat `10` §2).

Wireframe teks di bawah hanya menunjukkan **susunan dan isi**, bukan tampilan akhir. Data contoh diambil dari `01-project-brief.md` §3.

**Urutan kerja Alzeta di Figma**

| Sprint | Halaman |
|---|---|
| 1 (21–25 Des) | Shell, P01, P03, P04, P05, P12, P14, P17 |
| 2 (26–30 Des) | P02, P06, P07, P08, P09, P10, P11, P13, P15, P16 |

---

## 0. Shell (semua halaman setelah login)

```text
+--------------------------------------------------------------------------+
| PartKu     Barang / Detail                     Mode gelap   Admin Toko v  |
+---------------+----------------------------------------------------------+
| Dashboard     |  Judul halaman                          [ Aksi utama ]    |
| Barang        |  ------------------------------------------------------  |
| Pembelian     |                                                          |
| Kasir         |   isi halaman                                            |
| Penjualan     |                                                          |
| Laporan       |                                                          |
| Pengguna      |                                                          |
+---------------+----------------------------------------------------------+
```

- Menu samping hanya memuat menu sesuai peran (`02` §1). Kasir melihat: Barang, Kasir, Penjualan.
- Top bar kiri: breadcrumb. Kanan: tombol tema, nama dan peran pengguna, menu berisi Keluar.
- Di ≤ 768 px menu samping menjadi *drawer*.
- Menu samping memakai ikon dan teks. Breadcrumb hanya tampil di halaman bertingkat. Tombol tema berupa ikon.

---

## P01 Login

| | |
|---|---|
| Rute | `/login` |
| Peran | Tamu |
| Tujuan | Masuk ke sistem |
| FR / UC | FR-AUTH-01, 02 / UC-01 |

**Isi:** nama aplikasi "PartKu" sebagai teks, kolom *Username*, kolom *Password* (dengan tombol ikon mata di dalam kolom), tombol utama **Masuk**. Tidak ada gambar ilustrasi, tidak ada tautan "lupa password" (Admin mereset password, FR-AUTH-05).

**Perilaku:** fokus awal di *Username*. Enter mengirim form. Galat login: pesan umum "Username atau password salah." di atas tombol, password dikosongkan. Terlalu banyak percobaan: "Terlalu banyak percobaan. Coba lagi dalam 1 menit." Akun nonaktif menghasilkan pesan yang sama dengan salah password.

**Keadaan:** galat; tombol memproses (roda kecil, nonaktif).

---

## P02 Dashboard

| | |
|---|---|
| Rute | `/dashboard` |
| Peran | Admin |
| Tujuan | Tahu apa yang perlu dilakukan hari ini |
| FR / UC | FR-REP-01 / UC-15 |

```text
+--------------------------------------------------------------------------+
| Dashboard                                                 Sab, 19 Des 2026 |
+--------------------------------------------------------------------------+
| Perlu tindakan                                                            |
| +----------------------------------------------------------------------+ |
| | Barang             SKU           Stok  Min  Status      Aksi          | |
| | CPU cooler tower   CLR-TW-006      0    2   Habis       Buat PO       | |
| | Thermal paste 4 g  TPS-4G-007      3    8   Menipis     Buat PO       | |
| +----------------------------------------------------------------------+ |
| PO menunggu diterima: PO-20261218-0001, CV Rakit Mandiri, 3 item  Buka PO |
+--------------------------------------------------------------------------+
| Penjualan hari ini                                                        |
|   Rp 1.480.000        12 transaksi        Kemarin: Rp 1.210.000           |
+--------------------------------------------------------------------------+
| Transaksi terbaru                                                         |
|   TRX-20261219-0012   14.05   Kasir 1   3 item   Rp 108.000   Selesai     |
+--------------------------------------------------------------------------+
```

- Urutan bagian tetap seperti di atas (07 §5). Tidak ada empat kartu angka sejajar.
- "Buat PO" membuka P10 dengan barang sudah terisi.
- Menampilkan maksimal 5 barang paling perlu restock (Habis dulu, lalu Menipis); tautan "Lihat semua barang menipis" ke P03 dengan filter.
- Transaksi Void tidak dihitung (BR-09).

**Keadaan kosong per bagian:** "Semua stok aman." / "Tidak ada PO yang menunggu." / "Belum ada transaksi hari ini."

---

## P03 Daftar barang

| | |
|---|---|
| Rute | `/barang` |
| Peran | Admin (penuh), Kasir (lihat saja) |
| Tujuan | Menemukan barang dan melihat stoknya |
| FR / UC | FR-INV-06, 07 / UC-04, UC-05 |

```text
+--------------------------------------------------------------------------+
| Barang                                                  [ Tambah barang ] |
+--------------------------------------------------------------------------+
| [ Cari SKU, nama, merek, atau spesifikasi  ] [Kategori v] [Status stok v] |
+--------------------------------------------------------------------------+
| SKU           Nama barang              Rak   Stok   Harga jual   Status    |
| CPU-R5-001    Processor Ryzen 5 5600   A-01     8   Rp 1.550.000 Aman  Lihat|
|               AMD, Socket AM4, 6 core 12 thread                           |
| TPS-4G-007    Thermal paste 4 g        C-03     3   Rp 32.000    Menipis Lihat|
|               Arctic, Universal                                           |
| CLR-TW-006    CPU cooler tower         C-02     0   Rp 230.000   Habis   Lihat|
|               Deepcool, Socket AM4, AM5, LGA1700                          |
+--------------------------------------------------------------------------+
| Menampilkan 1–12 dari 12                              Sebelumnya  Berikutnya|
+--------------------------------------------------------------------------+
```

- SKU memakai `.kode`. Merek dan spesifikasi kunci tampil sebagai baris kedua redup di bawah nama, dipisah koma.
- Di depan nama ada thumbnail gambar barang 40 × 40 px (`object-fit: cover`); bila barang tidak punya gambar, tampil kotak dengan ikon `image-off` dan `aria-hidden="true"`. Thumbnail juga muncul untuk Kasir.
- Kolom Stok, Harga beli (hanya Admin), dan Harga jual rata kanan. Satuan tertulis di header ("Stok (pcs)"). 20 baris per halaman (06 §7).
- Pencarian jalan saat mengetik (jeda 300 ms) dan juga cocok dengan spesifikasi kunci (misalnya `AM4`). Beberapa kata harus cocok semuanya; `%` dan `_` dicari apa adanya. Filter: kategori dan status (Aman, Menipis, Habis, Nonaktif).
- Aksi per baris: **Lihat** (semua), **Ubah** (Admin). Barang nonaktif tampil redup dengan badge Nonaktif, dapat difilter.
- Filter status stok: Semua, Aman, Menipis, Habis, dan Nonaktif. Admin juga melihat kolom Harga beli (disembunyikan di layar sempit seperti kolom Rak). Pencarian beberapa kata harus cocok semuanya (misalnya `ryzen am4`); karakter `%` dan `_` dicari apa adanya. 20 baris per halaman (06 §7), jadi wireframe "1–10 dari 12" di atas hanya contoh.
- Urut default: nama A–Z. Header Stok, Nama, Harga jual bisa diurutkan.
- Kasir tidak melihat tombol Tambah barang, kolom Harga beli, dan aksi Ubah.

**Keadaan:** memuat (kerangka baris); kosong awal: "Belum ada barang. Tambahkan barang pertama untuk mulai mencatat stok." dengan tombol; pencarian tanpa hasil: "Barang untuk '…' tidak ditemukan. Coba kata lain, misalnya merek atau kode."; galat muat dengan tombol Coba lagi.

---

## P04 Form barang (tambah dan ubah)

| | |
|---|---|
| Rute | `/barang/tambah`, `/barang/:id/ubah` |
| Peran | Admin |
| FR / UC | FR-INV-02, 03, 04 / UC-04 |

**Kelompok isian (satu kolom, label di atas):**

| Kelompok | Kolom | Wajib | Validasi |
|---|---|---|---|
| Identitas | SKU | Ya | Unik tanpa membedakan besar-kecil huruf, maksimal 30 karakter (BR-06) |
| | Nama barang | Ya | Maksimal 150 karakter |
| | Kategori | Ya | Dipilih dari daftar |
| | Merek | Ya | Maksimal 60 karakter |
| | Spesifikasi kunci | Tidak | Teks bebas, maksimal 255 karakter, petunjuk: "Pisahkan dengan koma, misalnya Socket AM4, DDR4" |
| Penyimpanan | Lokasi rak | Tidak | Maksimal 20 karakter |
| | Masa garansi (bulan) | Tidak | Bilangan bulat ≥ 0, default 0; petunjuk: "0 berarti tanpa garansi" |
| Harga | Harga beli | Ya | Bilangan bulat ≥ 0 (BR-12) |
| | Harga jual | Ya | Bilangan bulat ≥ 0; peringatan (bukan galat) bila lebih kecil dari harga beli |
| Stok | Stok awal | Hanya saat tambah | Bilangan bulat ≥ 0 |
| | Stok minimum | Ya | Bilangan bulat ≥ 0 |
| Gambar | Gambar barang | Tidak | Satu berkas JPG/PNG/WebP, maksimal 2 MB; tipe diperiksa dari isi berkas di server; pratinjau langsung di form |

- Form memakai `enctype="multipart/form-data"`. Saat menambah atau mengganti gambar, pilih berkas lewat kolom **Gambar barang** dan pratinjau tampil sebelum disimpan; gambar baru menggantikan gambar lama dan berkas lama dihapus.
- Mode **ubah**: kolom stok awal diganti tampilan stok saat ini (hanya baca) dengan tautan "Sesuaikan stok". Petunjuk: "Stok berubah lewat pembelian, penjualan, atau penyesuaian stok." (FR-INV-04) Bila barang sudah punya gambar, tampilkan gambar saat ini dan centang **Hapus gambar saat menyimpan**; membiarkan kolom berkas kosong tanpa centang mempertahankan gambar lama.
- Aksi: **Simpan barang** (utama), Batal. Galat tampil di bawah tiap kolom (termasuk pesan ukuran/format gambar) dan data yang sudah diisi tidak hilang.

---

## P05 Detail barang dan riwayat mutasi

| | |
|---|---|
| Rute | `/barang/:id` |
| Peran | Admin, Kasir (lihat saja) |
| FR / UC | FR-INV-07, 08 / UC-05 |

**Atas:** `.kode` SKU, nama barang, badge status stok, badge Nonaktif bila perlu. Aksi Admin: **Sesuaikan stok** (utama), Ubah, Nonaktifkan.

**Gambar** di kiri ringkasan: foto barang persegi (maksimal 12 rem, `object-fit: contain`); bila tidak ada, kotak garis putus-putus dengan ikon `image-off` dan teks "Belum ada gambar." Di layar sempit, gambar tampil di atas ringkasan.

**Ringkasan** (dua kolom label dan nilai): Stok, Stok minimum, Kategori, Merek, Spesifikasi kunci, Masa garansi, Lokasi rak, Harga jual; untuk Admin juga Harga beli.

**Riwayat mutasi stok** (tabel, terbaru di atas, 20 baris per halaman):

| Waktu | Jenis | Perubahan | Stok sebelum | Stok sesudah | Referensi | Oleh | Catatan |
|---|---|---|---|---|---|---|---|
| 19 Des 2026, 14.05 | Penjualan | −2 | 26 | 24 | `TRX-20261219-0012` | Kasir 1 | |
| 19 Des 2026, 09.00 | Penyesuaian | −1 | 27 | 26 | | Admin Toko | Rusak saat bongkar |

- Perubahan positif dan negatif diberi tanda `+` dan `−`, rata kanan. Tidak hanya warna.
- Referensi adalah tautan ke P14 atau P11.
- **Keadaan kosong:** "Belum ada perubahan stok untuk barang ini."
- Barang nonaktif: tombol Sesuaikan stok diganti **Aktifkan**, karena penyesuaian hanya untuk barang aktif (UC-06). Tombol Nonaktifkan membuka dialog konfirmasi dengan fokus awal di Batal; Aktifkan langsung diproses.

---

## P06 Kategori

| | |
|---|---|
| Rute | `/kategori` |
| Peran | Admin |
| FR / UC | FR-INV-01 / UC-03 |

Tabel: Nama kategori, Jumlah barang, Aksi (Ubah, Hapus). Tambah dan ubah lewat dialog kecil dengan satu kolom Nama. **Hapus** nonaktif (dengan keterangan "Dipakai 4 barang") bila kategori dipakai (BR-14); bila tidak dipakai, meminta konfirmasi.

---

## P07 Penyesuaian stok (dialog di P05)

| | |
|---|---|
| Peran | Admin |
| FR / UC | FR-INV-09 / UC-06 |

Isi dialog: Stok di sistem (hanya baca), **Stok hasil hitung** (angka), Selisih (dihitung langsung, tampil dengan tanda), **Alasan** (wajib). Tombol **Sesuaikan stok** membuka konfirmasi: "Stok berubah dari 7 menjadi 5 (selisih −2). Lanjutkan?" Stok di sistem yang dilihat pengguna ikut terkirim; bila stok berubah sebelum disimpan (misalnya ada penjualan), penyesuaian ditolak dengan pesan "Stok barang berubah menjadi N sejak halaman dibuka. Hitung ulang, lalu coba lagi." Selisih nol ditolak. Barang nonaktif tidak dapat disesuaikan (UC-06).

---

## P08 Supplier

| | |
|---|---|
| Rute | `/supplier` |
| Peran | Admin |
| FR / UC | FR-PUR-01 / UC-07 |

Tabel: Nama, Kontak, Telepon, Status, Aksi (Ubah, Nonaktifkan). Dialog tambah dan ubah: Nama (wajib), Kontak, Telepon, Alamat. Supplier yang pernah dipakai PO tidak punya aksi Hapus, hanya Nonaktifkan (BR-13).

---

## P09 Daftar pembelian

| | |
|---|---|
| Rute | `/pembelian` |
| Peran | Admin |
| FR / UC | FR-PUR-08 / UC-08 |

Tombol utama **Buat PO**. Filter: Status, Supplier, rentang tanggal. Kolom: Nomor PO (`.kode`), Tanggal, Supplier, Jumlah item, Total (rata kanan), Status (badge), Buka. Urut: terbaru di atas.

**Kosong:** "Belum ada pesanan pembelian. Buat PO pertama untuk menambah stok dari supplier."

---

## P10 Form PO (buat dan ubah draft)

| | |
|---|---|
| Rute | `/pembelian/buat`, `/pembelian/:id/ubah` |
| Peran | Admin |
| FR / UC | FR-PUR-02, 03, 04 / UC-08 |

```text
+--------------------------------------------------------------------------+
| Buat PO                                                                   |
+--------------------------------------------------------------------------+
| Supplier  [ CV Rakit Mandiri          v ]        Tanggal  [ 19 Des 2026 ] |
| Catatan   [                                                            ]  |
+--------------------------------------------------------------------------+
| Barang                          Jumlah   Harga beli     Subtotal           |
| [ Cari barang...              ]                                           |
| TPS-4G-007  Thermal paste 4 g   [ 20 ]   [ 22.000 ]    Rp 440.000   Hapus   |
| CLR-TW-006  CPU cooler tower    [  4 ]   [ 175.000]    Rp 700.000   Hapus   |
+--------------------------------------------------------------------------+
|                                               Total    Rp 1.140.000       |
+--------------------------------------------------------------------------+
|  [ Simpan draft ]   Batal                                                 |
+--------------------------------------------------------------------------+
```

- Menambah barang lewat kolom cari dengan daftar pilihan (`datalist`, hanya barang aktif). Harga beli terisi dari data barang dan boleh diubah.
- Barang yang sama tidak bisa ditambah dua kali; menambahkannya lagi menambah jumlah di baris yang ada.
- Total dihitung langsung. Simpan draft ditolak bila tidak ada item (pesan di bawah tabel).
- Datang dari Dashboard "Buat PO": supplier kosong, barang terisi dengan jumlah usulan = stok minimum dikurangi stok, minimal 1.

---

## P11 Detail PO

| | |
|---|---|
| Rute | `/pembelian/:id` |
| Peran | Admin |
| FR / UC | FR-PUR-04..07 / UC-09, UC-10 |

Atas: `.kode` nomor PO, badge status, supplier, tanggal, pembuat. Tabel item (hanya baca) dan total.

**Aksi menurut status** (BR-02):

| Status | Aksi tersedia | Tombol utama |
|---|---|---|
| Draft | Ubah, Pesan ke supplier, Batalkan | Pesan ke supplier |
| Dipesan | Terima barang, Batalkan | Terima barang |
| Diterima | Tidak ada. Tampil: diterima oleh siapa dan kapan | |
| Dibatalkan | Tidak ada. Tampil: alasan dan siapa yang membatalkan | |

- **Terima barang** membuka konfirmasi: "Terima 2 jenis barang dari PO-20261219-0001? Stok akan bertambah sesuai jumlah di PO." Setelah sukses, tampil pesan "PO diterima. Stok 2 barang diperbarui."
- **Batalkan** membuka dialog dengan alasan wajib.

---

## P12 Kasir

| | |
|---|---|
| Rute | `/kasir` |
| Peran | Kasir, Admin |
| Tujuan | Menjual barang secepat mungkin |
| FR / UC | FR-SAL-01..07 / UC-11 |

```text
+------------------------------------+-------------------------------------+
| Cari barang                        | Keranjang                  (2 item) |
| [ ddr4                           ] |                                     |
|                                    | MSE-OP-009  Mouse optik USB         |
| RAM-D4-003  RAM DDR4 16 GB         |   Rp 35.000   [-] 2 [+]  Rp 70.000  |
|   Kingston, DDR4, 3200 MHz         |                                  Hapus |
|   Stok 14       Rp 720.000  Tambah | PAD-30-012  Mousepad 30 x 25 cm     |
| MBD-B550-002  Motherboard B550M    |   Rp 38.000   [-] 1 [+]  Rp 38.000  |
|   Gigabyte, Socket AM4, DDR4       |                                  Hapus |
|   Stok 5        Rp 1.320.000 Tambah|-------------------------------------|
| CLR-TW-006  CPU cooler tower       | Total                   Rp 108.000  |
|   Deepcool, Socket AM4, AM5        | Bayar tunai          [ Rp 120.000 ] |
|   Stok 0 (Habis)  Rp 230.000       | Kembalian               Rp 12.000   |
|                                    |                                     |
|                                    | [ Batal ]   [ Simpan dan cetak nota ] |
+------------------------------------+-------------------------------------+
```

- **Total dan kembalian adalah angka terbesar di halaman.** Tombol Simpan dan cetak nota tidak pernah keluar dari layar.
- Baris hasil pencarian dan baris keranjang menampilkan thumbnail gambar barang 40 × 40 px; bila tidak ada gambar, tampil fallback ikon `image-off`. Data gambar berasal dari `Product.gambar` dan ikut di JSON `/kasir/cari`, tanpa harga beli.
- Perilaku keyboard dan pencarian: lihat `07` §7.
- Enter segera sesudah mengetik SKU (tanpa menunggu hasil tampil) menambahkan hasil pertama, supaya pemindai atau pengetik cepat tidak menunggu. Hasil pencarian menampilkan status stok (Aman, Menipis, Habis). Pencarian yang gagal menampilkan pesan di bawah kolom cari, bukan halaman galat. Kolom bayar hanya menerima angka. Jumlah yang diketik ditolak bila bukan bilangan bulat minimal 1 atau melebihi stok, dan nilainya kembali ke semula.
- Bila transaksi gagal disimpan (stok berubah, barang dinonaktifkan, uang kurang), halaman Kasir terbuka lagi dengan keranjang dan jumlah bayar yang sama, harga dan stok sudah diperbarui, barang yang bermasalah ditandai, dan Simpan terkunci sampai diperbaiki. Token kirim tidak berubah.
- Barang Habis tampil di hasil cari dengan label "Habis" dan tombol Tambah nonaktif. Pencarian juga mencocokkan spesifikasi kunci, misalnya `ddr4` atau `am4`.
- Jumlah melebihi stok: kolom jumlah galat dengan teks "Stok tersisa 18."
- Bayar kurang dari total: teks "Uang kurang Rp 8.000", tombol Simpan nonaktif.
- Setelah sukses: arahkan ke nota (P14), lalu tombol "Transaksi baru" mengosongkan keranjang dan mengembalikan fokus ke pencarian.
- Di ≤ 768 px: satu kolom; ringkasan total, bayar, dan tombol menempel di bawah layar.
- Tiap barang di keranjang dua baris: nama dan Hapus, lalu jumlah dan subtotal.

**Keadaan:** keranjang kosong ("Cari barang lalu tambahkan ke keranjang."); pencarian tanpa hasil; galat simpan stok berubah ("Transaksi belum tersimpan. Stok Thermal paste 4 g tinggal 3. Ubah jumlahnya."); memproses.

---

## P13 Riwayat penjualan

| | |
|---|---|
| Rute | `/penjualan` |
| Peran | Admin (semua), Kasir (milik sendiri, BR-15) |
| FR / UC | FR-SAL-09 / UC-13 |

Filter tanggal (default: hari ini), Admin juga filter Kasir dan Status. Kolom: Nomor (`.kode`), Waktu, Kasir (hanya Admin), Jumlah item, Total, Status, Buka. Di bawah tabel: "Total transaksi Selesai: Rp X" (tidak menghitung Void).

**Kosong:** "Belum ada transaksi pada tanggal ini."

Filter tanggal memakai satu hari kalender WIB (tanggal rusak kembali ke hari ini); filter Kasir dan Status ikut terkirim otomatis saat diubah. "Jumlah item" adalah jumlah baris barang. Kasir tidak melihat kolom Kasir dan tidak dapat memakai filter Kasir untuk melihat transaksi orang lain.

---

## P14 Detail transaksi dan nota

| | |
|---|---|
| Rute | `/penjualan/:id` |
| Peran | Admin, Kasir (milik sendiri) |
| FR / UC | FR-SAL-08, 10 / UC-12, UC-13, UC-14 |

Layar menampilkan nota di tengah (lebar sekitar 80 mm), dengan tombol **Cetak nota** (utama), Kembali, dan untuk Admin **Batalkan transaksi** (bahaya, sekunder). Transaksi Void menampilkan pesan `.alert-bad`: "Transaksi dibatalkan oleh Admin Toko pada 19 Des 2026, 15.10. Alasan: salah input jumlah." dan tombol batalkan hilang.

**Nota** (cetak: putih, hitam, tanpa elemen navigasi; `.no-print` untuk semua yang bukan nota):

```text
        [NAMA TOKO DARI KONFIGURASI]
        [ALAMAT DARI KONFIGURASI]
----------------------------------------
TRX-20261219-0012          19 Des 2026 14.05
Kasir: Kasir 1
----------------------------------------
Mouse optik USB
  2 x 35.000                      70.000
  Garansi 12 bulan
Mousepad 30 x 25 cm
  1 x 38.000                      38.000
----------------------------------------
Total                            108.000
Tunai                            120.000
Kembali                           12.000
----------------------------------------
     Simpan nota ini sebagai bukti
     pembelian dan klaim garansi.
```

- Nama dan alamat toko berasal dari konfigurasi (`.env`), tidak ditulis keras di kode.
- Setelah "Simpan dan cetak nota", nota dibuka dengan `?cetak=1` dan dialog cetak browser terbuka otomatis satu kali (alamat dibersihkan supaya muat ulang tidak mencetak lagi). Dari riwayat, nota dibuka tanpa cetak otomatis. Tombol: **Cetak nota** (utama), Transaksi baru, Kembali. Admin melihat tombol Batalkan transaksi pada transaksi Selesai; alasan wajib. Di HP, Cetak nota selebar layar, tombol lain di bawahnya. Kasir yang membuka transaksi milik orang lain mendapat 403.
- Nota memakai `--font-kode` karena kolom angka harus sejajar. Ini satu-satunya pengecualian pemakaian font kode di luar `.kode`.
- Nama, harga, dan masa garansi di nota berasal dari snapshot transaksi (BR-04), bukan dari data barang saat ini. Baris "Garansi N bulan" hanya muncul untuk item yang bergaransi.

---

## P15 Laporan

| | |
|---|---|
| Rute | `/laporan` |
| Peran | Admin |
| FR / UC | FR-REP-02..05 / UC-16 |

Tiga bagian dipilih lewat navigasi tab: **Penjualan**, **Barang terlaris**, **Stok menipis**. Filter rentang tanggal (default: 7 hari terakhir) berlaku untuk dua tab pertama.

- *Penjualan:* ringkasan (total, jumlah transaksi), tabel transaksi, tombol **Ekspor CSV** (sekunder).
- *Barang terlaris:* tabel 10 teratas (Barang, Jumlah terjual, Pendapatan).
- *Stok menipis:* tabel barang Habis dan Menipis dengan tombol Buat PO.
- Transaksi Void tidak dihitung (BR-09).

**Kosong:** "Tidak ada transaksi pada rentang tanggal ini."

---

## P16 Pengguna

| | |
|---|---|
| Rute | `/pengguna` |
| Peran | Admin |
| FR / UC | FR-AUTH-05 / UC-02 |

Tabel: Nama, Username, Peran, Status, Aksi (Ubah, Reset password, Nonaktifkan). Dialog tambah dan ubah: Nama, Username, Peran, Password (hanya saat tambah dan reset).

Admin tidak dapat menonaktifkan atau mengubah peran akunnya sendiri, sehingga selalu ada Admin aktif. Username disimpan huruf kecil; password minimal 8 karakter.

---

## P17 Halaman galat (403, 404, 500)

Judul pendek, satu kalimat, satu tombol.

| Kode | Judul | Kalimat | Tombol |
|---|---|---|---|
| 403 | Tidak punya akses | "Peran Anda tidak dapat membuka halaman ini." | Kembali ke halaman utama |
| 404 | Halaman tidak ditemukan | "Alamat yang Anda buka tidak ada atau sudah dipindahkan." | Kembali ke halaman utama |
| 500 | Terjadi gangguan | "Permintaan belum dapat diproses. Data Anda tidak berubah. Coba lagi sebentar lagi." | Muat ulang |

"Halaman utama" = Dashboard untuk Admin, Kasir untuk Kasir. Tidak ada ilustrasi.
