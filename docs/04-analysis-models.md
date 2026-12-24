# 04 — Model Analisis

**Versi:** 0.1 · **Pemilik:** Oky (System Analyst) · **Sumber kebenaran:** `02-user-flow.md` dan `03-requirements.md`

Dokumen ini berisi **draf** model analisis sesuai Materi 6 (Pemodelan Sistem): model konteks, model interaksi (use case, sequence), model proses bisnis (activity, ada di `02`), dan model perilaku (state). Fokusnya *apa* yang dilakukan sistem, bukan *bagaimana* (lihat `05` untuk rancangan).

**Aturan kerja:** model di sini mengikuti website yang dibangun Ketua. Kalau alur di website berubah, perbarui `02` dan `03` dulu, lalu model ini. Untuk laporan, gambar ulang semua diagram dengan notasi UML yang benar di draw.io atau StarUML (§6).

---

## 1. Model konteks

Menentukan batas sistem: apa yang bagian dari PartKu dan apa yang bukan (Materi 6).

```mermaid
flowchart LR
    ADM(["Admin"])
    KSR(["Kasir"])
    subgraph SISTEM["Batas sistem: PartKu"]
        APP["Aplikasi web PartKu: Inventory, Purchasing, Sales, Laporan"]
    end
    DB[("Basis data")]
    PRN["Printer lewat fitur cetak browser"]

    ADM -->|"kelola barang, supplier, PO, pengguna. Lihat laporan"| APP
    KSR -->|"transaksi penjualan, lihat stok"| APP
    APP -->|"baca dan tulis data"| DB
    APP -->|"nota"| PRN
```

Di luar sistem: supplier (berhubungan dengan Admin secara manual, di luar aplikasi), pelanggan (tidak punya akun), sistem akuntansi (tidak ada).

---

## 2. Use case diagram

Mermaid tidak punya diagram use case resmi, jadi ini pendekatan dengan flowchart. Notasi yang benar (aktor, oval, garis asosiasi, kotak batas sistem) digambar Oky di draw.io.

```mermaid
flowchart LR
    ADM(["Admin"])
    KSR(["Kasir"])
    subgraph PartKu
        UC01(["UC-01 Masuk dan keluar"])
        UC02(["UC-02 Kelola pengguna"])
        UC03(["UC-03 Kelola kategori"])
        UC04(["UC-04 Kelola barang"])
        UC05(["UC-05 Lihat stok dan mutasi"])
        UC06(["UC-06 Sesuaikan stok"])
        UC07(["UC-07 Kelola supplier"])
        UC08(["UC-08 Buat PO"])
        UC09(["UC-09 Terima barang"])
        UC10(["UC-10 Batalkan PO"])
        UC11(["UC-11 Proses penjualan"])
        UC12(["UC-12 Cetak nota"])
        UC13(["UC-13 Lihat riwayat penjualan"])
        UC14(["UC-14 Void transaksi"])
        UC15(["UC-15 Lihat dashboard"])
        UC16(["UC-16 Lihat laporan"])
        UC17(["UC-17 Ganti tema"])
    end
    ADM --- UC01
    ADM --- UC02
    ADM --- UC03
    ADM --- UC04
    ADM --- UC05
    ADM --- UC06
    ADM --- UC07
    ADM --- UC08
    ADM --- UC09
    ADM --- UC10
    ADM --- UC11
    ADM --- UC13
    ADM --- UC14
    ADM --- UC15
    ADM --- UC16
    ADM --- UC17
    KSR --- UC01
    KSR --- UC05
    KSR --- UC11
    KSR --- UC13
    KSR --- UC17
    UC11 -.->|include| UC12
    UC13 -.->|include| UC12
    UC09 -.->|prasyarat| UC08
```

**Matriks aktor dan use case**

| UC | Nama | Admin | Kasir | FR utama | Halaman |
|---|---|---|---|---|---|
| UC-01 | Masuk dan keluar | ✔ | ✔ | FR-AUTH-01..04 | P01 |
| UC-02 | Kelola pengguna | ✔ | | FR-AUTH-05 | P16 |
| UC-03 | Kelola kategori | ✔ | | FR-INV-01 | P06 |
| UC-04 | Kelola barang | ✔ | | FR-INV-02..05 | P03, P04 |
| UC-05 | Lihat stok dan mutasi | ✔ | ✔ (lihat saja) | FR-INV-06..08 | P03, P05 |
| UC-06 | Sesuaikan stok | ✔ | | FR-INV-09 | P05, P07 |
| UC-07 | Kelola supplier | ✔ | | FR-PUR-01 | P08 |
| UC-08 | Buat PO | ✔ | | FR-PUR-02..04, 08 | P09, P10 |
| UC-09 | Terima barang | ✔ | | FR-PUR-05, 06 | P11 |
| UC-10 | Batalkan PO | ✔ | | FR-PUR-07 | P11 |
| UC-11 | Proses penjualan | ✔ | ✔ | FR-SAL-01..07 | P12 |
| UC-12 | Cetak nota | ✔ | ✔ | FR-SAL-08 | P14 |
| UC-13 | Lihat riwayat penjualan | ✔ (semua) | ✔ (milik sendiri) | FR-SAL-09 | P13, P14 |
| UC-14 | Void transaksi | ✔ | | FR-SAL-10 | P14 |
| UC-15 | Lihat dashboard | ✔ | | FR-REP-01 | P02 |
| UC-16 | Lihat laporan | ✔ | | FR-REP-02..05 | P15 |
| UC-17 | Ganti tema | ✔ | ✔ | FR-UI-01 | semua |

---

## 3. Spesifikasi use case

Format mengikuti deskripsi use case pada Materi 6 (aktor, prasyarat, alur utama, alur alternatif, pascakondisi). Tujuh use case paling kritis dijabarkan; sisanya cukup mengikuti `02` dan tabel di atas.

### UC-01 Masuk dan keluar

| Elemen | Isi |
|---|---|
| Aktor | Admin, Kasir |
| Prasyarat | Pengguna punya akun aktif |
| Alur utama | 1. Pengguna membuka alamat sistem. 2. Sistem menampilkan form login. 3. Pengguna mengisi username dan password, menekan Masuk. 4. Sistem memverifikasi. 5. Sistem mengarahkan Admin ke Dashboard, Kasir ke halaman Kasir. |
| Alur alternatif | 4a. Kredensial salah atau akun nonaktif: sistem menampilkan pesan umum, mengosongkan password, kembali ke langkah 2. Keluar: pengguna menekan Keluar, sistem mengakhiri sesi dan kembali ke login. |
| Pascakondisi | Sesi aktif dengan peran pengguna, atau sesi berakhir |
| Aturan | FR-AUTH-01..04, NFR-SEC-01..04 |

### UC-04 Kelola barang

| Elemen | Isi |
|---|---|
| Aktor | Admin |
| Prasyarat | Admin sudah login; minimal satu kategori ada |
| Alur utama | 1. Admin membuka Barang, menekan Tambah barang. 2. Sistem menampilkan form. 3. Admin mengisi data dan boleh mengunggah satu gambar barang (JPG/PNG/WebP, maksimal 2 MB). 4. Admin menekan Simpan. 5. Sistem memvalidasi data dan isi berkas, menyimpan barang beserta path gambar, mencatat mutasi stok awal bila stok awal > 0. 6. Sistem menampilkan daftar barang dengan pesan sukses. |
| Alur alternatif | 4a. Data tidak valid (SKU kembar, angka salah, berkas gambar bukan JPG/PNG/WebP atau > 2 MB): sistem menampilkan pesan di samping kolom yang salah, data tetap terisi. Ubah: sama, tetapi kolom stok tidak ada dan Admin dapat mempertahankan, mengganti, atau menghapus gambar lama. Nonaktifkan: sistem meminta konfirmasi (FR-UI-02), lalu menyembunyikan barang dari Kasir dan PO baru. |
| Pascakondisi | Data barang tersimpan (termasuk path gambar atau kosong); mutasi tercatat bila ada stok awal; berkas gambar baru tersimpan di `public/uploads/products/` dan berkas lama dihapus bila diganti/dihapus |
| Aturan | FR-INV-02..05, BR-05, BR-06, BR-10, BR-12 |

### UC-06 Sesuaikan stok

| Elemen | Isi |
|---|---|
| Aktor | Admin |
| Prasyarat | Barang ada dan aktif |
| Alur utama | 1. Admin membuka detail barang, menekan Sesuaikan stok. 2. Sistem menampilkan stok sistem. 3. Admin mengisi stok hasil hitung dan alasan. 4. Sistem menampilkan konfirmasi selisih. 5. Admin mengonfirmasi. 6. Sistem memperbarui stok dan mencatat mutasi jenis penyesuaian. |
| Alur alternatif | 3a. Alasan kosong atau stok negatif: sistem menolak dengan pesan. 5a. Admin membatalkan: tidak ada perubahan. |
| Pascakondisi | Stok = hasil hitung; mutasi tercatat dengan pelaku dan alasan |
| Aturan | FR-INV-09, BR-01, BR-10 |

### UC-08 Buat PO

| Elemen | Isi |
|---|---|
| Aktor | Admin |
| Prasyarat | Minimal satu supplier aktif dan satu barang aktif |
| Alur utama | 1. Admin membuka Pembelian, menekan Buat PO. 2. Admin memilih supplier. 3. Admin menambah item (barang, jumlah, harga beli terisi dari data barang). 4. Sistem menghitung total. 5. Admin menekan Simpan draft. 6. Sistem menyimpan PO berstatus Draft dengan nomor otomatis. 7. Admin menekan Pesan ke supplier; status menjadi Dipesan. |
| Alur alternatif | 5a. Tidak ada item: sistem menolak. Ubah Draft: boleh. Ubah setelah Dipesan: ditolak. |
| Pascakondisi | PO tersimpan berstatus Draft atau Dipesan; stok belum berubah |
| Aturan | FR-PUR-02..04, BR-02, BR-08, BR-12 |

### UC-09 Terima barang

| Elemen | Isi |
|---|---|
| Aktor | Admin |
| Prasyarat | PO berstatus Dipesan |
| Alur utama | 1. Admin membuka detail PO. 2. Admin mencocokkan item dengan surat jalan, menekan Terima barang. 3. Sistem meminta konfirmasi. 4. Sistem, dalam satu transaksi database, menambah stok tiap item, mencatat mutasi jenis pembelian, mengubah status menjadi Diterima, menyimpan tanggal dan penerima. 5. Sistem menampilkan detail PO dengan pesan sukses. |
| Alur alternatif | 4a. Status bukan Dipesan (misalnya sudah diterima di tab lain): sistem menolak, tidak ada perubahan stok. 4b. Kegagalan teknis: seluruh perubahan dibatalkan (rollback). |
| Pascakondisi | Stok bertambah tepat satu kali per item; PO final |
| Aturan | FR-PUR-05, FR-PUR-06, BR-02, BR-03, BR-10 |

### UC-11 Proses penjualan

| Elemen | Isi |
|---|---|
| Aktor | Kasir (juga Admin) |
| Prasyarat | Sudah login; ada barang aktif berstok |
| Alur utama | 1. Kasir membuka halaman Kasir. 2. Kasir mencari barang, menambahkannya ke keranjang. 3. Kasir mengatur jumlah. 4. Sistem menghitung total. 5. Kasir mengisi bayar tunai; sistem menampilkan kembalian. 6. Kasir menekan Simpan dan cetak nota. 7. Sistem, dalam satu transaksi database, menyimpan transaksi dan detail (snapshot), mengurangi stok, mencatat mutasi. 8. Sistem menampilkan nota (UC-12). |
| Alur alternatif | 2a. Barang habis: tombol Tambah nonaktif. 3a. Jumlah melebihi stok: ditolak, tampil sisa stok. 5a. Bayar kurang: Simpan nonaktif. 7a. Stok berubah sejak ditambahkan (kasir lain menjual duluan): simpan dibatalkan, keranjang tetap, sistem menunjukkan barang yang bermasalah. 7b. Tombol Simpan ditekan dua kali: hanya satu transaksi tersimpan. |
| Pascakondisi | Transaksi Selesai tersimpan; stok berkurang tepat sebesar jumlah; mutasi tercatat |
| Aturan | FR-SAL-01..08, BR-01, BR-04, BR-08, BR-10, BR-11, BR-12, NFR-QUAL-03 |

### UC-14 Void transaksi

| Elemen | Isi |
|---|---|
| Aktor | Admin |
| Prasyarat | Transaksi berstatus Selesai |
| Alur utama | 1. Admin membuka detail transaksi, menekan Batalkan transaksi. 2. Sistem menampilkan dialog dengan peringatan dan kolom alasan wajib. 3. Admin mengisi alasan, mengonfirmasi. 4. Sistem, dalam satu transaksi database, mengembalikan stok tiap item, mencatat mutasi jenis void, mengubah status menjadi Void, menyimpan alasan, pelaku, dan waktu. |
| Alur alternatif | 3a. Alasan kosong: ditolak. 4a. Transaksi sudah Void: ditolak. Kasir tidak melihat tombol ini dan server menolak bila rute dipanggil langsung (403). |
| Pascakondisi | Transaksi Void; stok kembali; tidak dihitung di laporan |
| Aturan | FR-SAL-10, BR-09, BR-10 |

---

## 4. Diagram sequence

Menunjukkan urutan interaksi antara aktor dan objek sistem (Materi 6, diagram sequence). Nama objek di sini sudah mengikuti rancangan di `05` (controller, service). Untuk laporan, bagian analisis boleh menyederhanakan menjadi *aktor ↔ sistem* saja.

### 4.1 Login (UC-01)

```mermaid
sequenceDiagram
    autonumber
    actor U as Pengguna
    participant V as Halaman Login
    participant C as AuthController
    participant D as Database
    U->>V: Isi username dan password, klik Masuk
    V->>C: POST /login
    C->>D: Cari pengguna berdasarkan username
    D-->>C: Data pengguna
    alt akun aktif dan hash password cocok
        C->>C: Buat sesi baru
        C-->>V: Redirect sesuai peran
    else gagal
        C-->>V: Pesan umum, isian password dikosongkan
    end
```

### 4.2 Simpan transaksi penjualan (UC-11)

```mermaid
sequenceDiagram
    autonumber
    actor K as Kasir
    participant V as Halaman Kasir
    participant C as SaleController
    participant S as SaleService
    participant T as StockService
    participant D as Database
    K->>V: Klik Simpan dan cetak nota
    V->>C: POST /kasir (keranjang, bayar)
    C->>C: Validasi input dan otorisasi
    C->>S: checkout(keranjang, bayar, kasirId)
    S->>D: BEGIN
    loop setiap item di keranjang
        S->>T: kurangiStok(barangId, qty, referensi)
        T->>D: UPDATE stok, kurangi qty hanya bila stok cukup (atomik)
        alt 1 baris berubah
            T->>D: INSERT mutasi
        else 0 baris berubah
            T-->>S: StokTidakCukup
            S->>D: ROLLBACK
            S-->>C: gagal(StokTidakCukup)
            C-->>V: Pesan galat, keranjang tetap
        end
    end
    S->>D: INSERT penjualan dan detail (snapshot nama, harga, garansi)
    S->>D: COMMIT
    S-->>C: penjualan
    C-->>V: Redirect ke nota
```

### 4.3 Terima barang dari PO (UC-09)

```mermaid
sequenceDiagram
    autonumber
    actor A as Admin
    participant V as Halaman Detail PO
    participant C as PurchaseController
    participant S as PurchaseService
    participant T as StockService
    participant D as Database
    A->>V: Klik Terima barang, konfirmasi
    V->>C: POST /pembelian/ID/terima
    C->>S: terima(poId, adminId)
    S->>D: BEGIN
    S->>D: UPDATE status PO ke Diterima hanya bila status masih Dipesan (atomik)
    alt 0 baris berubah
        S->>D: ROLLBACK
        S-->>C: gagal(StatusTidakValid)
        C-->>V: Pesan: PO sudah diterima atau dibatalkan
    else 1 baris berubah
        loop setiap item PO
            S->>T: tambahStok(barangId, qty, referensi)
            T->>D: UPDATE stok, INSERT mutasi
        end
        S->>D: simpan tanggal dan penerima
        S->>D: COMMIT
        S-->>C: berhasil
        C-->>V: Redirect ke detail PO dengan pesan sukses
    end
```

### 4.4 Void transaksi (UC-14)

```mermaid
sequenceDiagram
    autonumber
    actor A as Admin
    participant V as Halaman Detail Transaksi
    participant C as SaleController
    participant S as SaleService
    participant T as StockService
    participant D as Database
    A->>V: Klik Batalkan transaksi, isi alasan, konfirmasi
    V->>C: POST /penjualan/ID/void (alasan)
    C->>C: Periksa peran Admin
    C->>S: void(penjualanId, alasan, adminId)
    S->>D: BEGIN
    S->>D: UPDATE status penjualan ke Void hanya bila status masih Selesai (atomik)
    alt 0 baris berubah
        S->>D: ROLLBACK
        S-->>C: gagal(StatusTidakValid)
    else 1 baris berubah
        loop setiap item transaksi
            S->>T: tambahStok(barangId, qty, referensi)
            T->>D: UPDATE stok, INSERT mutasi
        end
        S->>D: simpan alasan, pelaku, dan waktu void
        S->>D: COMMIT
        S-->>C: berhasil
    end
    C-->>V: Redirect ke detail transaksi
```

---

## 5. Diagram state (model perilaku)

Sistem ini *event-driven* pada dokumen yang punya siklus status (Materi 6: model behavioral).

### 5.1 Status PO

```mermaid
stateDiagram-v2
    [*] --> Draft : buat PO
    Draft --> Dipesan : pesan ke supplier
    Draft --> Dibatalkan : batalkan dengan alasan
    Dipesan --> Diterima : terima barang
    Dipesan --> Dibatalkan : batalkan dengan alasan
    Diterima --> [*]
    Dibatalkan --> [*]
```

### 5.2 Status transaksi penjualan

```mermaid
stateDiagram-v2
    [*] --> Selesai : simpan transaksi
    Selesai --> Void : void oleh Admin dengan alasan
    Void --> [*]
```

### 5.3 Status stok barang

```mermaid
stateDiagram-v2
    [*] --> Aman : stok lebih dari minimum
    Aman --> Menipis : stok turun ke minimum atau kurang
    Menipis --> Habis : stok mencapai nol
    Aman --> Habis : stok mencapai nol
    Habis --> Menipis : stok naik tetapi masih di bawah atau sama dengan minimum
    Menipis --> Aman : stok naik melebihi minimum
    Habis --> Aman : stok naik melebihi minimum
```

---

## 6. Checklist diagram untuk laporan (artefak a dan b)

| Diagram | Jumlah | Sumber draf | Pemilik |
|---|---|---|---|
| Diagram konteks | 1 | §1 | Oky |
| Use case diagram | 1 (atau 1 per modul bila terlalu ramai) | §2 | Oky |
| Deskripsi use case | UC-01, 04, 06, 08, 09, 11, 14 minimal | §3 | Oky |
| Activity diagram dengan swimlane | 4: penjualan, pembelian dan terima, penyesuaian stok, void | `02` Alur C–F | Oky |
| Sequence diagram | 4 | §4 | Oky |
| State diagram | 2–3 | §5 | Oky |
| Class diagram | 1 | `05` §5 | Oky |
| ERD | 1 | `05` §6 | Oky |
| Diagram arsitektur (layered/MVC) dan ACD | 2 | `05` §1, §3 | Oky |
| Wireframe dan mockup | semua halaman P01–P17 | `08` | Alzeta |

**Pengingat notasi UML (tugas Materi 6)**

| Diagram | Notasi utama |
|---|---|
| Use case | Aktor (orang), use case (oval), asosiasi (garis), `«include»` dan `«extend»` (panah putus-putus), batas sistem (kotak) |
| Activity | Node awal (titik), aksi (kotak bulat), decision dan merge (belah ketupat), fork dan join (batang), node akhir (titik dalam lingkaran), swimlane per aktor |
| Sequence | Lifeline, aktivasi, pesan sinkron dan kembali, frame `alt`, `opt`, `loop` |
| Class | Kotak tiga bagian (nama, atribut, operasi), asosiasi dengan multiplisitas, agregasi, komposisi, generalisasi |
| State | State (kotak bulat), transisi `event [guard] / aksi`, state awal dan akhir |
| ERD | Entitas, atribut, kunci (PK, FK), relasi dengan kardinalitas |
