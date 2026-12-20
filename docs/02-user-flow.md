# 02 — Alur Pengguna (User Flow)

**Versi:** 0.1 · **Pemilik:** Ketua · **Dipakai oleh:** Oky (menurunkan ke activity diagram dan use case), Alzeta (menurunkan ke wireframe), Jasmine (menurunkan ke skenario uji)

Diagram memakai Mermaid. Render di GitHub, VS Code (ekstensi *Markdown Preview Mermaid Support*), atau <https://mermaid.live>. Ini draf alur dari sisi pengguna; gambar UML formal untuk laporan dibuat Oky di draw.io atau StarUML (lihat `04-analysis-models.md` §6).

Kode di kurung seperti `P12` adalah ID halaman (didefinisikan di `08-page-specs.md`). `FR-...` dan `BR-...` didefinisikan di `03-requirements.md`.

---

## 1. Peta situs (sitemap)

```mermaid
flowchart TD
    L["P01 Login"] --> R{"Peran"}
    R -->|Admin| DB["P02 Dashboard"]
    R -->|Kasir| K["P12 Kasir"]

    DB --> INV["Barang"]
    DB --> PUR["Pembelian"]
    DB --> SAL["Penjualan"]
    DB --> REP["P15 Laporan"]
    DB --> USR["P16 Pengguna"]

    INV --> P03["P03 Daftar barang"]
    P03 --> P04["P04 Form barang"]
    P03 --> P05["P05 Detail barang dan mutasi"]
    P05 --> P07["P07 Penyesuaian stok"]
    INV --> P06["P06 Kategori"]

    PUR --> P08["P08 Supplier"]
    PUR --> P09["P09 Daftar pembelian"]
    P09 --> P10["P10 Form PO"]
    P09 --> P11["P11 Detail PO"]

    SAL --> P12b["P12 Kasir"]
    SAL --> P13["P13 Riwayat penjualan"]
    P13 --> P14["P14 Detail transaksi dan nota"]
    K --> P13
    K --> P03
```

**Akses menu per peran**

| Menu | Admin | Kasir |
|---|---|---|
| Dashboard | Ya | Tidak (langsung ke Kasir) |
| Barang (lihat) | Ya | Ya, hanya lihat |
| Barang (tambah, ubah, penyesuaian) dan Kategori | Ya | Tidak |
| Pembelian dan Supplier | Ya | Tidak |
| Kasir | Ya | Ya |
| Riwayat penjualan | Semua transaksi | Hanya miliknya (BR-15) |
| Void transaksi | Ya | Tidak |
| Laporan dan Pengguna | Ya | Tidak |

---

## 2. Tiga pertanyaan navigasi (Materi 9, WebApp interface)

Setiap halaman harus menjawab tiga hal tanpa pengguna berpikir:

| Pertanyaan | Dijawab oleh |
|---|---|
| *Di mana saya?* | Menu samping dengan item aktif, judul halaman, breadcrumb di top bar |
| *Apa yang bisa saya lakukan sekarang?* | Satu tombol utama per halaman, tombol lain berwarna lebih tenang; tombol yang tidak boleh dipakai dinonaktifkan dan diberi alasan |
| *Dari mana saya datang, ke mana saya bisa pergi?* | Breadcrumb, tombol Kembali yang konsisten, tautan terkait (misalnya dari detail PO ke supplier) |

---

## 3. Alur A — Masuk dan akses (UC-01)

```mermaid
flowchart TD
    A(["Buka alamat website"]) --> B{"Sudah login?"}
    B -- Ya --> R{"Peran"}
    B -- Tidak --> L["Tampil form login"]
    L --> I["Isi username dan password"]
    I --> V{"Kredensial benar dan akun aktif?"}
    V -- Tidak --> E["Pesan: Username atau password salah. Isian password dikosongkan"]
    E --> L
    V -- Ya --> R
    R -- Admin --> D["Dashboard"]
    R -- Kasir --> K["Halaman Kasir"]
    D --> X{"Buka halaman di luar peran?"}
    K --> X
    X -- Ya --> F["Halaman 403: Anda tidak punya akses. Tombol kembali ke halaman utama"]
```

Aturan: pesan error login tidak menyebut mana yang salah (FR-AUTH-02).

---

## 4. Alur B — Setup awal oleh Admin (sekali di awal)

Urutan ini juga menjadi urutan pembuatan data seed dan urutan pengembangan.

1. Buat **kategori** (P06).
2. Buat **barang** dengan stok awal, harga, stok minimum (P04).
3. Buat **supplier** (P08), jika modul Pembelian dikerjakan.
4. Buat **akun kasir** (P16).

---

## 5. Alur C — Penjualan oleh Kasir (UC-11, UC-12)

Alur paling penting. Target: satu transaksi satu barang selesai dalam **6 interaksi atau kurang** (NFR-QUAL-04): fokus ke kolom cari, ketik, pilih barang, isi bayar, simpan, cetak.

```mermaid
flowchart TD
    A(["Kasir buka halaman Kasir"]) --> B["Kursor sudah di kolom cari. Ketik SKU, nama, merek, atau spesifikasi (misalnya AM4)"]
    B --> C{"Ada hasil?"}
    C -- Tidak --> C1["Tampil: Barang tidak ditemukan. Coba kata lain atau periksa ejaan"]
    C1 --> B
    C -- Ya --> D{"Stok barang lebih dari 0?"}
    D -- Tidak --> D1["Barang berstatus Habis, tombol Tambah nonaktif"]
    D1 --> B
    D -- Ya --> E["Tambah ke keranjang dengan jumlah 1"]
    E --> F{"Ubah jumlah?"}
    F -- Ya --> G{"Jumlah lebih dari stok?"}
    G -- Ya --> G1["Tolak. Tampil: Stok tersisa N"]
    G1 --> F
    G -- Tidak --> H["Perbarui jumlah dan total"]
    F -- Tidak --> H
    H --> I{"Tambah barang lain?"}
    I -- Ya --> B
    I -- Tidak --> J["Isi jumlah bayar tunai"]
    J --> K{"Bayar lebih dari atau sama dengan total?"}
    K -- Tidak --> K1["Tampil: Uang kurang Rp X. Tombol Simpan nonaktif"]
    K1 --> J
    K -- Ya --> L["Tampil kembalian"]
    L --> M["Klik Simpan dan cetak nota"]
    M --> N{"Stok masih cukup saat disimpan?"}
    N -- Tidak --> N1["Batal simpan. Tampil barang mana yang stoknya berubah. Keranjang tetap"]
    N1 --> F
    N -- Ya --> O["Simpan transaksi, kurangi stok, catat mutasi (satu transaksi database)"]
    O --> P["Tampil nota. Cetak lewat browser"]
    P --> Q(["Keranjang kosong, siap transaksi berikutnya"])
```

Catatan desain alur:

- Pengecekan stok terjadi **dua kali**: di layar (cepat, ramah) dan di server saat simpan (benar, menangani dua kasir menjual barang yang sama). Yang kedua yang menentukan (BR-01).
- Tombol Simpan tidak bisa ditekan dua kali (FR-SAL-06, TC-SAL-16).
- Kalau stok berubah di antara menambah dan menyimpan, keranjang **tidak dihapus**; kasir cukup menyesuaikan jumlah.

---

## 6. Alur D — Pembelian dan penerimaan barang (UC-08, UC-09, UC-10)

```mermaid
flowchart TD
    subgraph ADM["Admin"]
        A(["Buka Pembelian, klik Buat PO"]) --> B["Pilih supplier, tambah barang dan jumlah, harga beli terisi dari data barang"]
        B --> C["Simpan sebagai Draft"]
        C --> D{"Sudah yakin?"}
        D -- Belum --> B
        D -- Ya --> E["Klik Pesan ke supplier. Status Dipesan"]
        E --> F{"Barang datang?"}
        F -- Batal --> X["Klik Batalkan, isi alasan. Status Dibatalkan"]
        F -- Ya --> G["Buka detail PO, cocokkan dengan surat jalan, klik Terima barang"]
    end
    subgraph SYS["Sistem"]
        G --> H{"Status masih Dipesan?"}
        H -- Tidak --> H1["Tolak: PO sudah diterima atau dibatalkan"]
        H -- Ya --> I["Dalam satu transaksi database: tambah stok tiap item, catat mutasi, status Diterima, simpan tanggal dan penerima"]
        I --> J["Tampil: Barang diterima, stok diperbarui"]
    end
```

Catatan: penerimaan hanya penuh, tidak sebagian (BR-03). Kalau barang datang kurang, Admin menerima PO lalu menyesuaikan stok, atau membatalkan dan membuat PO baru. Ini disengaja untuk menjaga ruang lingkup.

---

## 7. Alur E — Penyesuaian stok (UC-06)

Dipakai saat hasil hitung fisik di rak berbeda dengan angka di sistem.

```mermaid
flowchart TD
    A(["Admin buka detail barang, klik Sesuaikan stok"]) --> B["Tampil stok sistem. Isi stok hasil hitung dan alasan"]
    B --> C{"Alasan terisi dan stok 0 atau lebih?"}
    C -- Tidak --> C1["Tampil pesan di bawah kolom yang salah"]
    C1 --> B
    C -- Ya --> D["Konfirmasi: Stok berubah dari X menjadi Y (selisih Z). Lanjutkan?"]
    D -- Batal --> B
    D -- Ya --> E["Perbarui stok, catat mutasi jenis penyesuaian dengan alasan"]
    E --> F(["Kembali ke detail barang. Mutasi baru tampil paling atas"])
```

---

## 8. Alur F — Void transaksi oleh Admin (UC-14)

```mermaid
flowchart TD
    A(["Admin buka detail transaksi berstatus Selesai"]) --> B["Klik Batalkan transaksi"]
    B --> C["Dialog: isi alasan. Peringatan: stok barang akan dikembalikan dan transaksi tidak dihitung di laporan"]
    C -- Batal --> A
    C -- Konfirmasi dengan alasan --> D["Dalam satu transaksi database: kembalikan stok tiap item, catat mutasi, status Void, simpan alasan dan pelaku"]
    D --> E(["Detail transaksi tampil dengan label Void. Tombol batalkan hilang"])
```

---

## 9. Alur G — Ganti tema (UC-17)

1. Pengguna klik tombol tema di top bar (Terang atau Gelap).
2. Seluruh halaman berganti **tanpa memuat ulang**.
3. Pilihan disimpan di browser. Kunjungan berikutnya memakai pilihan itu.
4. Kalau belum pernah memilih, ikuti pengaturan perangkat (`prefers-color-scheme`).

---

## 10. Alur data stok (satu pintu)

Semua perubahan stok lewat satu komponen, `StockService`, dan setiap perubahan meninggalkan jejak mutasi (BR-10).

```mermaid
flowchart LR
    A["Stok awal saat barang dibuat"] --> S["StockService"]
    B["Terima PO"] --> S
    C["Penjualan"] --> S
    D["Void transaksi"] --> S
    E["Penyesuaian stok"] --> S
    S --> P["products.stok"]
    S --> M["stock_movements (riwayat mutasi)"]
```

Bentuk aturannya: **tidak ada kode lain yang menulis `products.stok`**. Ini yang membuat BR-01 (stok tidak negatif) dan BR-10 (jejak lengkap) bisa dijamin di satu tempat dan diuji di satu tempat.

---

## 11. Analisis tugas Kasir (Materi 9, task analysis)

| Tugas | Frekuensi | Kekritisan | Implikasi UI |
|---|---|---|---|
| Cari dan tambah barang | Sangat sering | Tinggi | Kolom cari selalu fokus, hasil muncul saat mengetik, Enter menambah hasil pertama yang disorot |
| Ubah jumlah | Sering | Sedang | Tombol plus dan minus besar, jumlah bisa diketik |
| Bayar dan hitung kembalian | Setiap transaksi | Tinggi | Kembalian tampil besar dan langsung, tanpa klik tambahan |
| Cetak nota | Setiap transaksi | Sedang | Otomatis dari tombol Simpan |
| Lihat riwayat hari ini | Kadang | Rendah | Satu klik dari menu |
| Cek stok barang | Sering | Sedang | Stok tampil di hasil cari, tanpa pindah halaman |
