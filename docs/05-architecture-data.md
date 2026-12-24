# 05 — Arsitektur dan Data

**Versi:** 0.3 (stack Node.js + Prisma + PostgreSQL) · **Pemilik:** Oky (Software Architect) bersama Ketua · **Sumber kebenaran:** kode di repo; dokumen ini diperbarui bila struktur berubah

Rancangan ini adalah titik awal untuk Ketua yang membangun dan untuk Oky yang memeriksa, menyempurnakan, dan menggambar ulang menjadi dokumen perancangan formal (artefak b). Oky juga menulis `schema.prisma` dan `seed.ts` dari bagian §6. Materi acuan: 7 (Perancangan Software), 8 (Arsitektur), 9 (Design Pattern).

---

## 1. Gaya arsitektur: berlapis (layered) dengan MVC

Alasan memilih (Materi 8: gaya arsitektur): aplikasi bisnis CRUD dengan aturan stok yang ketat paling mudah dijaga bila **aturan bisnis ada di satu lapisan** dan tidak tercecer di tampilan atau controller. MVC menjadi bentuk lapisan paling luar. Di Node.js: *controller* adalah penangan rute Express, *view* adalah template Nunjucks, *model* diakses lewat Prisma Client.

```mermaid
flowchart TB
    subgraph L1["Lapisan presentasi (View)"]
        V["Template Nunjucks, CSS tokens, JS kecil untuk keranjang dan tema"]
    end
    subgraph L2["Lapisan kontrol (Controller)"]
        C["Rute dan controller tipis, skema validasi zod, middleware sesi dan peran"]
    end
    subgraph L3["Lapisan bisnis (Service)"]
        S["StockService, SaleService, PurchaseService, ReportService, DocumentNumberService"]
    end
    subgraph L4["Lapisan data (Model)"]
        M["Prisma Client dan migrasi"]
    end
    DB[("PostgreSQL")]
    V --> C --> S --> M --> DB
    C -.->|"baca sederhana"| M
```

| Lapisan | Tugas | Tidak boleh |
|---|---|---|
| View | Menampilkan data, menangkap input | Berisi query atau aturan bisnis |
| Controller | Menerima request, memvalidasi, memanggil service, memilih view atau redirect | Menghitung stok, total, atau mengubah status |
| Service | **Seluruh aturan bisnis** (BR-xx), transaksi database | Mengetahui HTTP, session, atau HTML |
| Model (Prisma) | Skema, relasi, query | Memuat alur bisnis lintas tabel |

---

## 2. Aturan rancangan (Materi 7)

| Konsep | Penerapan di PartKu |
|---|---|
| Modularitas, *separation of concerns* | Satu modul satu folder dan satu service: Auth, Inventory, Purchasing, Sales, Reporting |
| *Information hiding* | Kolom `products.stok` hanya ditulis `StockService`; modul lain meminta lewat metodenya |
| *Cohesion* tinggi | Tiap service punya satu tujuan: `StockService` hanya urusan stok dan mutasi, `SaleService` hanya alur penjualan |
| *Coupling* rendah | `SaleService` dan `PurchaseService` bergantung pada `StockService` lewat antarmuka kecil (`tambahStok`, `kurangiStok`), bukan pada tabel mutasi |
| *Functional independence* | Report hanya membaca, tidak pernah menulis ke tabel transaksi |
| Pola desain | Service layer, skema validasi (zod), konstanta TypeScript untuk status, Prisma Client dipakai langsung di service (lapisan repository tambahan berlebihan untuk skala ini) |

---

## 3. Architectural Context Diagram (Materi 8)

```mermaid
flowchart TB
    SUP["Superordinate: tidak ada (sistem mandiri)"]
    subgraph TGT["Target system"]
        P["PartKu"]
    end
    SUB1[("Subordinate: basis data PostgreSQL (server), menyimpan dan mengambil data")]
    SUB2["Subordinate: fitur cetak browser, menghasilkan nota"]
    PEER["Peer-level: tidak ada di versi ini"]
    A1(["Aktor: Admin"])
    A2(["Aktor: Kasir"])
    SUP -.-> P
    P --> SUB1
    P --> SUB2
    P <-.-> PEER
    A1 <--> P
    A2 <--> P
```

| Jenis | Isi untuk PartKu |
|---|---|
| Superordinate | Tidak ada; PartKu tidak dipakai oleh sistem yang lebih tinggi |
| Subordinate | Basis data; fitur cetak browser |
| Peer-level | Tidak ada pada versi ini. Pengembangan lanjut: akuntansi, pembayaran digital |
| Aktor | Admin, Kasir |

---

## 4. Komponen dan ketergantungan

| Komponen | Tanggung jawab | Bergantung pada |
|---|---|---|
| Auth | Login, logout, sesi, middleware peran, kelola pengguna | Model User |
| Inventory | Kategori, barang, daftar dan pencarian, penyesuaian stok | StockService, Model Product, Category |
| StockService (bersama) | **Satu-satunya** penulis stok; mencatat mutasi | Model Product, StockMovement |
| Purchasing | Supplier, PO, penerimaan | StockService, DocumentNumberService |
| Sales | Pencarian kasir, checkout, void, nota, riwayat | StockService, DocumentNumberService |
| Reporting | Dashboard dan laporan (baca saja) | Model Sale, Product, PurchaseOrder |
| Theme (UI) | Penyimpan pilihan tema | Browser |

---

## 5. Diagram kelas

Draf untuk laporan; atribut mengikuti tabel §6.

```mermaid
classDiagram
    class User {
        +int id
        +string nama
        +string username
        +string role
        +bool aktif
        +isAdmin() bool
    }
    class Category {
        +int id
        +string nama
    }
    class Product {
        +int id
        +string sku
        +string nama
        +string merek
        +string spesifikasi
        +string lokasiRak
        +int garansiBulan
        +int hargaBeli
        +int hargaJual
        +int stok
        +int stokMinimum
        +bool aktif
        +string gambar
        +statusStok() string
    }
    class Supplier {
        +int id
        +string nama
        +string telepon
        +bool aktif
    }
    class PurchaseOrder {
        +int id
        +string nomor
        +string status
        +int total
        +canReceive() bool
        +canCancel() bool
    }
    class PurchaseOrderItem {
        +int qty
        +int hargaBeli
        +int subtotal
    }
    class Sale {
        +int id
        +string nomor
        +string status
        +int total
        +int bayar
        +int kembalian
    }
    class SaleItem {
        +string skuSnapshot
        +string namaSnapshot
        +int garansiBulanSnapshot
        +int qty
        +int hargaJual
        +int subtotal
    }
    class StockMovement {
        +string jenis
        +int perubahan
        +int stokSebelum
        +int stokSesudah
        +string refTipe
        +int refId
    }
    class StockService {
        +tambahStok(produk, qty, jenis, ref)
        +kurangiStok(produk, qty, jenis, ref)
        +sesuaikan(produk, stokBaru, alasan)
    }
    class SaleService {
        +checkout(keranjang, bayar, kasir)
        +void(penjualan, alasan, admin)
    }
    class PurchaseService {
        +buat(data, admin)
        +pesan(po)
        +terima(po, admin)
        +batalkan(po, alasan)
    }

    Category "1" --> "*" Product : mengelompokkan
    Supplier "1" --> "*" PurchaseOrder : memasok
    PurchaseOrder "1" *-- "1..*" PurchaseOrderItem : terdiri dari
    Sale "1" *-- "1..*" SaleItem : terdiri dari
    Product "1" --> "*" PurchaseOrderItem : dipesan
    Product "1" --> "*" SaleItem : dijual
    Product "1" --> "*" StockMovement : tercatat
    User "1" --> "*" Sale : mencatat
    User "1" --> "*" PurchaseOrder : membuat
    SaleService ..> StockService : memakai
    PurchaseService ..> StockService : memakai
    StockService ..> StockMovement : menulis
```

---

## 6. Basis data

### 6.1 ERD

```mermaid
erDiagram
    USERS ||--o{ SALES : mencatat
    USERS ||--o{ PURCHASE_ORDERS : membuat
    USERS ||--o{ STOCK_MOVEMENTS : melakukan
    CATEGORIES ||--o{ PRODUCTS : mengelompokkan
    SUPPLIERS ||--o{ PURCHASE_ORDERS : memasok
    PURCHASE_ORDERS ||--|{ PURCHASE_ORDER_ITEMS : berisi
    PRODUCTS ||--o{ PURCHASE_ORDER_ITEMS : dipesan
    SALES ||--|{ SALE_ITEMS : berisi
    PRODUCTS ||--o{ SALE_ITEMS : dijual
    PRODUCTS ||--o{ STOCK_MOVEMENTS : tercatat

    USERS {
        int id PK
        string nama
        string username UK
        string password_hash
        string role
        boolean aktif
    }
    CATEGORIES {
        int id PK
        string nama UK
    }
    PRODUCTS {
        int id PK
        string sku UK
        string nama
        int category_id FK
        string merek
        string spesifikasi
        string lokasi_rak
        int garansi_bulan
        int harga_beli
        int harga_jual
        int stok
        int stok_minimum
        boolean aktif
    }
    SUPPLIERS {
        int id PK
        string nama
        string telepon
        boolean aktif
    }
    PURCHASE_ORDERS {
        int id PK
        string nomor UK
        int supplier_id FK
        datetime tanggal
        string status
        int total
        int dibuat_oleh FK
        int diterima_oleh FK
        datetime diterima_pada
        int dibatalkan_oleh FK
        datetime dibatalkan_pada
    }
    PURCHASE_ORDER_ITEMS {
        int id PK
        int purchase_order_id FK
        int product_id FK
        int qty
        int harga_beli
        int subtotal
    }
    SALES {
        int id PK
        string nomor UK
        datetime tanggal
        int kasir_id FK
        int total
        int bayar
        int kembalian
        string status
        string alasan_void
    }
    SALE_ITEMS {
        int id PK
        int sale_id FK
        int product_id FK
        string sku_snapshot
        string nama_snapshot
        int garansi_bulan_snapshot
        int qty
        int harga_jual
        int subtotal
    }
    STOCK_MOVEMENTS {
        int id PK
        int product_id FK
        string jenis
        int perubahan
        int stok_sebelum
        int stok_sesudah
        string ref_tipe
        int ref_id
        int user_id FK
        datetime created_at
    }
```

Tabel pendukung di luar ERD: `document_counters (tanggal, jenis, terakhir)` untuk penomoran BR-08, kunci primer gabungan `(tanggal, jenis)`.

### 6.2 Kamus data (ringkas)

Isi dan aturan di bawah ini yang mengikat. **Penamaan model dan kolom di `schema.prisma` (misalnya `Product`, `hargaJual`) diputuskan Oky saat menulis skema**, dengan `@@map` ke nama tabel di sini bila perlu. Tipe memakai istilah Prisma (di PostgreSQL: `Int` menjadi `integer`, `String` menjadi `text`, `DateTime` menjadi `timestamp(3)`, `Boolean` menjadi `boolean`). Status disimpan sebagai `String` yang dibatasi oleh konstanta TypeScript dan validasi, bukan enum basis data, supaya menambah atau mengubah status tidak memerlukan migrasi tipe enum.

Semua tabel punya `createdAt` dan `updatedAt` kecuali `stock_movements` (hanya `createdAt`). Waktu disimpan sebagai UTC dan ditampilkan dalam WIB (`Asia/Jakarta`) dengan format Indonesia. Uang bertipe `Int` (Rupiah), lihat ADR-006.

**users**

| Kolom | Tipe | Aturan |
|---|---|---|
| id | Int PK | autoincrement |
| nama | String | wajib |
| username | String | unik, wajib |
| passwordHash | String | hash bcryptjs atau argon2 (NFR-SEC-01) |
| role | String | `admin` atau `kasir` |
| aktif | Boolean | default true |

**categories**: `id`, `nama String` unik.

**products**

| Kolom | Tipe | Aturan |
|---|---|---|
| sku | String | unik; **dinormalisasi ke huruf besar** sebelum disimpan, sehingga keunikan tidak membedakan huruf besar dan kecil (BR-06) |
| nama | String | wajib |
| categoryId | Int FK | wajib |
| merek | String | wajib |
| spesifikasi | String? | spesifikasi kunci, teks bebas (misalnya `Socket AM4, DDR4`), dapat dicari |
| lokasiRak | String? | boleh kosong |
| satuan | String | default `pcs` |
| garansiBulan | Int | ≥ 0, default 0 (BR-12) |
| hargaBeli, hargaJual | Int | ≥ 0 dan ≤ 2.000.000.000 (BR-12) |
| stok | Int | tidak boleh negatif (BR-01); hanya ditulis StockService; constraint `CHECK (stok >= 0)` ditambahkan di berkas migrasi SQL (buat migrasi dengan `prisma migrate dev --create-only`, tambahkan `ALTER TABLE ... ADD CONSTRAINT ... CHECK ("stok" >= 0)` di akhir berkas SQL-nya, lalu terapkan) sebagai pengaman kedua |
| stokMinimum | Int | ≥ 0, default 0 |
| aktif | Boolean | default true (BR-05) |
| gambar | String? | URL relatif berkas gambar, misalnya `/uploads/products/<uuid>.jpg`; kosong berarti tanpa gambar. Berkas fisik disimpan di `public/uploads/products/` (tidak ikut git), satu gambar per barang |

Indeks: `sku` (unik), `nama`, `merek`. Pencarian Kasir memakai `contains` dengan `mode: 'insensitive'` (menjadi `ILIKE`) pada `sku`, `nama`, `merek`, `spesifikasi`; cukup untuk 1.000 barang (NFR-PERF-02). Di PostgreSQL pencarian teks membedakan huruf besar dan kecil secara bawaan, jadi tanpa `mode: 'insensitive'` pencarian `am4` tidak menemukan `AM4` (diuji di TC-INV-07). Karakter `%` dan `_` harus di-escape sendiri karena Prisma tidak melakukannya; tanpa itu mengetik `_` atau `%` cocok dengan semua barang. Indeks `pg_trgm` hanya ditambahkan bila ukuran NFR-PERF-02 tidak tercapai. Pengurutan dan filter kategori memakai kolom berindeks.

**suppliers**: `id`, `nama`, `kontak?`, `telepon?`, `alamat?`, `aktif`.

**purchase_orders**

| Kolom | Tipe | Aturan |
|---|---|---|
| nomor | String | unik, format `PO-YYYYMMDD-NNNN` (BR-08) |
| supplierId | Int FK | wajib |
| tanggal | DateTime | tanggal PO |
| status | String | `draft`, `dipesan`, `diterima`, `dibatalkan` (BR-02) |
| total | Int | jumlah subtotal item |
| catatan, alasanBatal | String? | alasan wajib saat batal |
| dibuatOleh | Int FK users | |
| diterimaOleh, diterimaPada | Int? FK users, DateTime? | terisi saat diterima |
| dibatalkanOleh, dibatalkanPada | Int? FK users, DateTime? | terisi saat dibatalkan; P11 menampilkan siapa yang membatalkan |

**purchase_order_items**: `purchaseOrderId`, `productId`, `qty Int ≥ 1`, `hargaBeli`, `subtotal`; unik pada `(purchaseOrderId, productId)`.

**sales**

| Kolom | Tipe | Aturan |
|---|---|---|
| nomor | String | unik, format `TRX-YYYYMMDD-NNNN` |
| tanggal | DateTime | waktu simpan |
| kasirId | Int FK users | |
| total, bayar, kembalian | Int | `bayar ≥ total`, `kembalian = bayar − total` (BR-11) |
| status | String | `selesai` atau `void`, default `selesai` |
| alasanVoid, voidOleh, voidPada | String?, Int? FK, DateTime? | terisi saat void (BR-09) |

**sale_items**: `saleId`, `productId`, `skuSnapshot`, `namaSnapshot`, `garansiBulanSnapshot`, `qty`, `hargaJual`, `subtotal`. Kolom snapshot menjamin BR-04.

**stock_movements** (*append-only*, tidak ada UPDATE atau DELETE)

| Kolom | Tipe | Aturan |
|---|---|---|
| productId | Int FK | |
| jenis | String | `stok_awal`, `pembelian`, `penjualan`, `void`, `penyesuaian` |
| perubahan | Int | plus atau minus |
| stokSebelum, stokSesudah | Int | `stokSesudah = stokSebelum + perubahan` |
| refTipe, refId | String?, Int? | dokumen asal (PO, penjualan) |
| catatan | String? | alasan untuk penyesuaian dan void |
| userId | Int FK | pelaku |

Indeks `(productId, createdAt)` untuk riwayat per barang.

**document_counters**: `tanggal String (YYYYMMDD)`, `jenis String (TRX atau PO)`, `terakhir Int`; kunci primer gabungan `(tanggal, jenis)`. Nomor berikutnya diambil dengan menambah `terakhir` di dalam transaksi yang sama dengan pembuatan dokumen, dalam **satu perintah atomik** (`upsert` Prisma dengan `increment` pada baris `(tanggal, jenis)`; bila perlu `$queryRaw` dengan template tag `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING terakhir`, dengan `updatedAt` diisi sendiri). Jangan memakai pola baca `terakhir`, tambah satu di kode, lalu tulis kembali: di PostgreSQL dua kasir bisa membaca nilai yang sama dan menghasilkan nomor kembar. Baris penghitung terkunci sampai transaksi selesai, jadi dua penyimpanan bersamaan mengambil nomor bergantian; cukup untuk satu toko. Bila transaksi dibatalkan, nomornya ikut batal. Diuji di TC-SAL-10 dan TC-NFR-13.

---

## 7. Rute

Form HTML hanya mendukung GET dan POST, jadi aksi ubah dan hapus memakai POST ke rute khusus.

| Method | URL | Peran | Halaman / aksi | FR |
|---|---|---|---|---|
| GET | `/login` | tamu | P01 | FR-AUTH-01 |
| POST | `/login` | tamu | proses login | FR-AUTH-01, 02 |
| POST | `/logout` | semua | keluar | FR-AUTH-04 |
| GET | `/dashboard` | Admin | P02 | FR-REP-01 |
| GET | `/barang` | Admin, Kasir | P03 daftar | FR-INV-06, 07 |
| GET | `/barang/tambah` | Admin | P04 form tambah | FR-INV-02 |
| POST | `/barang` | Admin | simpan barang baru (multipart, kolom `gambar` opsional) | FR-INV-02, 03 |
| GET | `/barang/:id` | Admin, Kasir | P05 detail dan mutasi | FR-INV-08 |
| GET | `/barang/:id/ubah` | Admin | P04 form ubah | FR-INV-04 |
| POST | `/barang/:id/ubah` | Admin | perbarui barang, ganti/hapus gambar (multipart) | FR-INV-04 |
| POST | `/barang/:id/status` | Admin | aktifkan atau nonaktifkan | FR-INV-05 |
| POST | `/barang/:id/penyesuaian` | Admin | P07 sesuaikan stok | FR-INV-09 |
| GET | `/kategori` | Admin | P06 | FR-INV-01 |
| POST | `/kategori`, `/kategori/:id/ubah`, `/kategori/:id/hapus` | Admin | tambah, ubah, hapus kategori | FR-INV-01 |
| GET | `/supplier` | Admin | P08 | FR-PUR-01 |
| POST | `/supplier`, `/supplier/:id/ubah`, `/supplier/:id/status` | Admin | tambah, ubah, nonaktifkan | FR-PUR-01 |
| GET | `/pembelian` | Admin | P09 daftar | FR-PUR-08 |
| GET | `/pembelian/buat` | Admin | P10 form buat | FR-PUR-02 |
| POST | `/pembelian` | Admin | simpan draft | FR-PUR-02, 03 |
| GET | `/pembelian/:id` | Admin | P11 detail | FR-PUR-08 |
| GET, POST | `/pembelian/:id/ubah` | Admin | P10 ubah draft | FR-PUR-04 |
| POST | `/pembelian/:id/pesan` | Admin | Draft → Dipesan | FR-PUR-04 |
| POST | `/pembelian/:id/terima` | Admin | Dipesan → Diterima | FR-PUR-05, 06 |
| POST | `/pembelian/:id/batal` | Admin | batalkan PO | FR-PUR-07 |
| GET | `/kasir` | Admin, Kasir | P12 | FR-SAL-01 |
| GET | `/kasir/cari?q=` | Admin, Kasir | hasil pencarian (JSON) | FR-SAL-01 |
| POST | `/kasir` | Admin, Kasir | checkout | FR-SAL-06, 07 |
| GET | `/penjualan` | Admin, Kasir | P13 riwayat | FR-SAL-09 |
| GET | `/penjualan/:id` | Admin, Kasir (milik sendiri) | P14 detail dan nota | FR-SAL-08, 09 |
| POST | `/penjualan/:id/void` | Admin | void | FR-SAL-10 |
| GET | `/laporan` | Admin | P15 | FR-REP-02..04 |
| GET | `/laporan/penjualan.csv` | Admin | ekspor | FR-REP-05 |
| GET | `/pengguna` | Admin | P16 | FR-AUTH-05 |
| POST | `/pengguna`, `/pengguna/:id/ubah`, `/pengguna/:id/reset-password`, `/pengguna/:id/status` | Admin | kelola pengguna | FR-AUTH-05 |

Aturan: semua rute selain `/login` memerlukan login; setiap rute dilindungi middleware peran (NFR-SEC-02). Rute yang mengubah data memakai POST dengan token CSRF.

---

## 8. Alur transaksi yang kritis (pseudo-code)

Tujuan: memenuhi BR-01, BR-04, BR-10 dan NFR-QUAL-03 walau dua kasir bekerja bersamaan.

API Prisma tidak punya kunci baris bawaan (seperti `SELECT ... FOR UPDATE`). Sebagai gantinya dipakai **update bersyarat yang atomik**: kondisi (stok cukup, status masih sesuai) dan perubahan dijalankan database dalam satu perintah, lalu jumlah baris yang berubah diperiksa. Pola ini aman di PostgreSQL pada isolasi bawaan (READ COMMITTED): bila dua transaksi mengubah baris yang sama, yang kedua menunggu yang pertama selesai lalu mengevaluasi ulang syaratnya, sehingga stok yang sudah habis menghasilkan `count = 0`, bukan stok negatif.

```text
SaleService.checkout(keranjang, bayar, kasirId):
  prisma.$transaction (interaktif):
    urutkan item berdasarkan productId
    total = 0
    untuk setiap item:
      p = baca Product (id, aktif, nama, sku, hargaJual, garansiBulan)
      jika p tidak aktif       -> batalkan, galat BarangNonaktif(p)
      subtotal = item.qty * p.hargaJual
      total += subtotal
    jika total > 2.000.000.000 atau bayar < total -> batalkan, galat
    nomor = DocumentNumberService.berikutnya('TRX', hari ini)
    sale  = buat Sale(nomor, kasirId, total, bayar, bayar - total, 'selesai')
    untuk setiap item:
      StockService.kurangiStok(tx, p.id, item.qty, 'penjualan', ref = sale, userId = kasirId)
      buat SaleItem(sale, snapshot sku, nama, hargaJual, garansiBulan, qty, subtotal)
  # galat di dalam blok membatalkan seluruh transaksi (rollback)
  kembalikan sale
```

```text
StockService.kurangiStok(tx, produkId, qty, jenis, ref, userId):
  hasil = tx.product.updateMany(
            where: { id: produkId, stok: { gte: qty } },
            data:  { stok: { decrement: qty } })
  jika hasil.count == 0 -> galat StokTidakCukup
  sesudah = baca stok produk (di transaksi yang sama)
  buat StockMovement(produkId, jenis, perubahan = -qty,
                     stokSebelum = sesudah + qty, stokSesudah = sesudah, ref, userId)
```

```text
PurchaseService.terima(poId, adminId):
  prisma.$transaction:
    hasil = tx.purchaseOrder.updateMany(
              where: { id: poId, status: 'dipesan' },
              data:  { status: 'diterima', diterimaOleh: adminId, diterimaPada: sekarang })
    jika hasil.count == 0 -> galat StatusTidakValid       # sudah diterima atau dibatalkan
    untuk setiap item PO:
      StockService.tambahStok(tx, item.productId, item.qty, 'pembelian', ref = po, userId = adminId)
```

Void memakai pola yang sama: `updateMany where status = 'selesai'` ke `void`, lalu `tambahStok` untuk tiap item.

Stok awal: barang dibuat dengan stok 0, lalu `StockService.tambahStok` dengan jenis `stok_awal` mencatat mutasinya dalam transaksi yang sama (UC-04, BR-10); dengan begitu `products.stok` tetap hanya ditulis StockService.

```text
StockService.sesuaikanStok(tx, produkId, stokSistem, stokBaru, alasan, userId):
  tolak bila stokBaru == stokSistem                       # SelisihNol
  hasil = tx.product.updateMany(
            where: { id: produkId, stok: stokSistem },    # stok yang dilihat Admin
            data:  { stok: stokBaru })
  jika hasil.count == 0 -> galat StokBerubah(stokSekarang) # ada penjualan atau pembelian di tengah
  buat StockMovement('penyesuaian', stokBaru - stokSistem, stokSistem, stokBaru, catatan = alasan)
```

**PostgreSQL dan konkurensi:** PostgreSQL mengunci per baris, jadi dua kasir yang menjual barang berbeda tidak saling menunggu, sedangkan dua kasir yang menjual barang yang sama diurutkan oleh kunci baris itu (yang kedua mendapat `count = 0` bila stok habis). Dua hal perlu diatur. (1) **Urutan kunci:** item keranjang diurutkan menurut `productId` sebelum diproses (sudah ada di pseudo-code) supaya dua transaksi tidak saling menunggu dalam lingkaran (*deadlock*). Bila tetap terjadi, PostgreSQL membatalkan salah satu transaksi dan Prisma mengembalikan galat `P2034`; ulangi satu kali. (2) **Batas waktu transaksi:** transaksi interaktif Prisma punya batas waktu bawaan; atur `maxWait` dan `timeout` secukupnya dan ubah galat kehabisan waktu menjadi pesan "Sistem sibuk, coba lagi". Perilaku ini diuji di TC-NFR-08 dan TC-NFR-13.

**Pencegahan kirim ganda:** form Kasir membawa token sekali pakai (32 karakter heksadesimal, dibuat setiap halaman dibuka). `POST /kasir` menjalankan checkout satu kali per `(pengguna, token)` (`modules/sales/kirim-sekali.ts`); kiriman kedua dengan token yang sama, baik bersamaan (klik dua kali) maupun sesudahnya (muat ulang), dialihkan ke nota transaksi pertama dan tidak membuat transaksi baru. Kiriman yang gagal tidak menghabiskan token, jadi Kasir bisa memperbaiki keranjang lalu mengirim ulang. Peta token disimpan di memori proses, bukan di sesi: dua kiriman bersamaan dari satu sesi sama-sama membaca sesi sebelum salah satunya sempat menyimpan (lihat ADR-012). Sisi klien juga mengunci tombol Simpan setelah klik pertama (TC-SAL-16).

**Catatan implementasi checkout** (`modules/sales/sales.service.ts`): (1) baris barang yang sama digabung dan diurutkan menurut `productId`; (2) stok dan status aktif dibaca lebih dulu supaya semua barang yang kurang dilaporkan sekaligus, sedangkan yang menentukan tetap update bersyarat di `StockService`; bila update itu gagal (kasir lain menjual lebih dulu), transaksi dibatalkan seluruhnya dan galatnya dilaporkan per barang; (3) nomor dokumen diambil setelah semua pemeriksaan lolos, dengan `INSERT ... ON CONFLICT ... RETURNING`; (4) urutan kunci selalu penghitung nomor lebih dulu, lalu baris barang menurut `productId`, sehingga dua checkout tidak saling menunggu dalam lingkaran; (5) nama, harga, dan masa garansi disalin ke `sale_items` (BR-04).

---

## 9. Keamanan (NFR-SEC)

| Ancaman | Penanggulangan |
|---|---|
| Password bocor | Hash `bcryptjs` atau `argon2`; password tidak pernah dicatat di log |
| Akses di luar peran | Middleware peran di setiap rute; pemeriksaan kepemilikan (Kasir hanya transaksi miliknya) |
| CSRF | Token sinkron yang disimpan di sesi (`src/middleware/csrf.ts`), dikirim lewat kolom `_csrf` di semua form POST; permintaan tanpa token yang cocok ditolak 403 (ADR-011). Form barang memakai `multipart/form-data`, sehingga parser unggahan dijalankan sebelum pemeriksaan CSRF agar `_csrf` terbaca (ADR-013) |
| Unggahan gambar | `multer` dengan `memoryStorage`, batas 2 MB dan satu berkas; tipe ditentukan dari magic bytes (JPG/PNG/WebP), nama berkas acak UUID, disimpan di `public/uploads/products/`, dan hanya path relatif yang masuk basis data; berkas baru dihapus bila penyimpanan gagal (ADR-013) |
| XSS | *Autoescape* Nunjucks tetap aktif; filter `safe` tidak dipakai untuk input pengguna |
| SQL injection | Prisma memakai query berparameter; `$queryRawUnsafe` dilarang, `$queryRaw` hanya dengan *template tag* |
| Sesi dicuri | Cookie `HttpOnly` dan `SameSite=Lax` (`Secure` bila HTTPS); sesi berakhir 120 menit idle (`rolling`, diatur `SESSION_TIMEOUT_MENIT`); ID sesi diganti saat login; pengguna dibaca dari basis data di tiap permintaan sehingga akun yang dinonaktifkan langsung kehilangan akses |
| Brute force login | `express-rate-limit` pada `/login`: 5 percobaan gagal per menit per IP (login yang berhasil tidak dihitung, karena pengguna toko bisa berbagi satu IP) |
| Header berbahaya | `helmet` |

Catatan batasan untuk laporan: penyimpanan sesi di memori hilang saat server dimulai ulang dan tidak cocok untuk produksi; cukup untuk demo. Karena PostgreSQL sudah tersedia, sesi dapat dipindah ke tabel di basis data (misalnya paket `connect-pg-simple`) bila waktu ada; ini opsional dan bukan Must.

---

## 10. Struktur repo (usulan, Node.js + TypeScript)

```text
partku/
├─ prisma/
│  ├─ schema.prisma           # ditulis Oky dari §6
│  ├─ migrations/
│  └─ seed.ts                 # data seed dari 01-project-brief.md §3 (ditulis Oky)
├─ prisma.config.ts           # konfigurasi CLI Prisma 7: URL PostgreSQL dan perintah seed
├─ src/
│  ├─ server.ts               # menjalankan aplikasi
│  ├─ app.ts                  # Express: middleware, sesi, rute
│  ├─ config/                 # env, konstanta (status, batas uang)
│  ├─ lib/                    # prisma client, format Rupiah dan tanggal, CSRF
│  ├─ middleware/             # auth (wajibLogin, wajibPeran), session, csrf, shell, errors
│  ├─ modules/                # satu modul satu folder (NFR-QUAL-02)
│  │  ├─ auth/                # routes, controller, schema (zod)
│  │  ├─ inventory/
│  │  ├─ purchasing/
│  │  ├─ sales/
│  │  ├─ reports/
│  │  ├─ users/
│  │  └─ shared/              # StockService, DocumentNumberService
│  ├─ generated/prisma/       # hasil generate Prisma (jangan di-commit)
│  └─ views/                  # template Nunjucks
│     ├─ layouts/             # shell: menu samping dan top bar
│     ├─ components/          # macro: button, badge, field, table, modal, empty-state
│     └─ auth/ products/ purchasing/ sales/ reports/ users/
├─ public/
│  ├─ css/tokens.css          # satu-satunya tempat warna dan ukuran
│  ├─ css/app.css             # gaya komponen, hanya memakai var(--...)
│  ├─ js/                     # keranjang, pencarian langsung, tema
│  └─ fonts/                  # font lokal supaya demo jalan tanpa internet
├─ tests/
│  ├─ unit/                   # stock, sale, purchase, numbering
│  └─ integration/            # alur per use case lewat Supertest
├─ docs/                      # paket dokumen ini
├─ docker-compose.yml         # PostgreSQL untuk pengembangan, uji, dan demo (usulan)
├─ .env.example               # DATABASE_URL, SESSION_SECRET, nama dan alamat toko
└─ package.json               # "type": "module"; skrip db:reset dan db:seed
```

### Pemetaan ke stack lain
Bila stack berubah, pertahankan **lapisan dan aturan §1–2**: controller tipis, service memegang aturan bisnis, satu penulis stok, update bersyarat untuk perubahan stok dan status. Nama folder boleh berbeda.

---

## 11. Catatan keputusan arsitektur (ADR)

| ID | Keputusan | Alasan | Konsekuensi |
|---|---|---|---|
| ADR-001 | Berlapis dengan MVC, aturan bisnis di service | Aturan stok ketat dan harus teruji di satu tempat | Sedikit lebih banyak file; pengujian unit mudah |
| ADR-002 | Stok disimpan sebagai kolom `products.stok` **dan** buku mutasi `stock_movements` | Kolom cepat dibaca di Kasir; mutasi memberi jejak audit | Keduanya harus diubah bersamaan, hanya lewat StockService, dalam satu transaksi |
| ADR-003 | Snapshot nama dan harga di detail transaksi | Riwayat tidak berubah saat harga barang diubah (BR-04) | Kolom tambahan di `sale_items` |
| ADR-004 | Nonaktifkan, bukan hapus, untuk data yang punya riwayat | Integritas riwayat dan laporan (BR-05, BR-13) | Daftar perlu filter status |
| ADR-005 | Monolit *server-rendered*, bukan SPA plus API | Waktu 2 minggu; tidak perlu klien lain | JavaScript hanya untuk keranjang, pencarian langsung, dan tema |
| ADR-006 | Uang disimpan sebagai bilangan bulat Rupiah (`Int` Prisma) | Rupiah tidak memakai desimal; menghindari galat pembulatan *float* | `Int` 32-bit dibatasi 2.000.000.000 per nilai (BR-12); bila butuh lebih, pakai `BigInt`. Format `Rp 1.250.000` dibuat di tampilan |
| ADR-007 | Penerimaan PO hanya penuh | Menjaga ruang lingkup (BR-03) | Selisih diselesaikan lewat penyesuaian stok |
| ADR-008 | PostgreSQL sebagai basis data (menggantikan usulan awal SQLite, 20 Des) | Keputusan Ketua; penulis bersamaan ditangani per baris, dan transaksi interaktif Prisma berjalan pada server basis data sungguhan | Setiap mesin (pengembang, penguji, demo) membutuhkan server PostgreSQL: pakai Docker Compose atau pemasangan lokal, siapkan basis data `partku` dan `partku_test`, perbarui mitigasi RSK-06; seed dijalankan terpisah dari `migrate reset` (Prisma 7) |
| ADR-009 | Update bersyarat atomik, bukan kunci baris, untuk stok dan perpindahan status | API Prisma tidak punya `SELECT ... FOR UPDATE`; pola ini aman di PostgreSQL pada isolasi bawaan (READ COMMITTED) | Setiap perubahan stok dan status memeriksa jumlah baris yang berubah (§8) |
| ADR-010 | Express 5 dengan template Nunjucks sebagai server | Versi aktif dan default di npm, ekosistem terbesar, performa lebih dari cukup untuk skala toko kecil | Validasi, CSRF, dan sesi dirangkai dari paket terpisah |
| ADR-011 | CSRF memakai token sinkron di sesi, bukan paket double-submit | Sesi sudah ada; paket double-submit (misalnya `csrf-csrf`) memakai cookie berawalan `__Host-` yang hanya jalan lewat HTTPS, sedangkan toko membuka aplikasi lewat http di jaringan lokal | Sekitar 30 baris kode sendiri di `src/middleware/csrf.ts`, diuji di auth.test.ts (TC-NFR-05b); bila nanti dipindah ke HTTPS, paket `csrf-csrf` dapat menggantikannya |
| ADR-012 | Token kirim ganda disimpan di memori proses, bukan di sesi (menyimpang dari draf awal 05 §8) | Dua kiriman bersamaan dari satu sesi sama-sama membaca sesi sebelum salah satunya menyimpan, sehingga keduanya lolos; peta di memori proses menutup celah itu | Hanya benar untuk satu proses Node (cukup untuk satu toko, dan penyimpanan sesi juga di memori); bila aplikasi dijalankan lebih dari satu proses, kunci ini harus pindah ke basis data (kolom unik pada transaksi) |
| ADR-013 | Gambar barang diunggah sebagai berkas lokal (`public/uploads/products/`) dengan `multer`, bukan base64 di basis data atau object storage | Satu toko, satu proses, dan kebutuhan sederhana; basis data tetap ringan dan berkas mudah dicadangkan bersama data | Backup harus menyertakan folder `public/uploads/`; tidak cocok untuk banyak instance tanpa penyimpanan bersama; dibatasi 2 MB dan divalidasi dari isi berkas untuk mengurangi risiko unggahan berbahaya |
