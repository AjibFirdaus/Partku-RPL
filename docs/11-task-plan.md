# 11 — Rencana Tugas (Oky dan Ketua)

**Versi:** 0.2 (20 Des 2026, PostgreSQL) · **Pemilik:** Ketua · Isi dokumen ini sama dengan kartu di board Trello "Tubes RPL - PartKu". Kalau berbeda, dokumen inilah yang diperbarui dulu, lalu kartu.

**Catatan untuk Oky.** Dokumen `01`–`10` adalah **draf** yang belum divalidasi toko nyata dan belum diperiksa manusia. Tugas Oky bukan menyalinnya, tetapi **memeriksa, membetulkan, menggambar ulang dengan notasi resmi, menulis dengan kata-kata sendiri, dan menjaga agar sinkron dengan website yang dibangun**. Saat presentasi, Oky yang menjelaskan semua diagram dan requirement ini.

**Format kartu:** judul berawalan ID (`OKY-xx`, `KTA-xx`), deskripsi berisi tugas, hasil, kriteria selesai, dan rujukan dokumen. Batas waktu kartu pukul 20.00 WIB. Label peran (`Oky`, `Ketua`, `Alzeta`, `Jasmine`) sudah dibuat di board tetapi belum dipasang di kartu; sementara itu awalan judul kartu menjadi penanda pemilik.

---

## A. Tugas Oky (System Analyst dan Software Architect)

| ID | Tugas | Hasil dan kriteria selesai | Batas | Rujukan |
|---|---|---|---|---|
| OKY-01 | Tinjau seluruh paket dokumen dan catat temuan | Daftar minimal 10 temuan (salah, ambigu, kurang, bertentangan) dengan saran perbaikan, dibahas dengan Ketua | 20 Des | `01`–`10`, `03` §9 |
| OKY-05 | Tulis `schema.prisma` dan `seed.ts` | Skema sesuai kamus data `05` §6.2 (penamaan diputuskan Oky; `provider = "postgresql"`, URL koneksi di `prisma.config.ts`), seed berisi 12 barang, 2 supplier, 2 pengguna dari `01` §3, `npm run db:reset` (reset lalu seed) berjalan bersih di PostgreSQL, ditinjau Ketua | 20 Des | `05` §6, `01` §3 |
| OKY-02 | Wawancara toko komputer dan perbarui requirement | Catatan wawancara (pertanyaan `10` §9), daftar asumsi yang berubah, `03` diperbarui dan dicatat di change log | 21 Des | `10` §9, `01` §1 |
| OKY-03 | Validasi requirement dan finalkan prioritas M/S/C | Checklist `03` §9 terisi, prioritas disepakati tim | 21 Des | `03` §9 |
| OKY-04 | Gambar diagram konteks dan use case (17 UC) dengan notasi UML | File `.drawio` atau StarUML + PNG; aktor, oval, garis asosiasi, `include`, batas sistem benar | 23 Des | `04` §1, §2, §6 |
| OKY-06 | ERD final di alat gambar | ERD cocok dengan `schema.prisma`, PK/FK dan kardinalitas benar, ekspor PNG | 23 Des | `05` §6 |
| OKY-07 | Activity diagram dengan swimlane × 4 (penjualan, pembelian dan terima, penyesuaian stok, void) | 4 diagram, lajur Aktor dan Sistem, decision dan jalur gagal ada, cocok dengan alur di `02` | 24 Des | `02` Alur C–F |
| OKY-08 | Sequence diagram × 4 (login, simpan transaksi, terima PO, void) | 4 diagram, nama objek sama dengan kode (controller, service), pola update bersyarat tergambar | 25 Des | `04` §4, `05` §8 |
| OKY-12 | Review 2–3 pull request dari sisi aturan bisnis | Komentar PR yang menunjuk BR/FR yang dilanggar atau terpenuhi | 21–30 Des | `03` §6 |
| OKY-09 | Tulis SRS formal (bab 2 laporan) dengan kata-kata sendiri | Dokumen Word atau Docs: UR, FR, NFR, BR, matriks keterlacakan; konsisten dengan `03` yang sudah divalidasi | 28 Des | `03`, Materi 5 |
| OKY-10 | Audit keterlacakan: cocokkan FR Must dengan kode dan TC | Tabel selisih (FR, file kode, TC, status), temuan masuk change log | 28 Des | `03` §8, `09` §7 |
| OKY-11 | Class diagram dari model yang benar-benar ada, state diagram × 2, deployment diagram | 3 jenis diagram sesuai kode akhir, deployment menunjukkan browser, proses Node, server PostgreSQL | 29 Des | `05` §5, `04` §5 |
| OKY-13 | Tulis bab 3 laporan bersama Alzeta dan slide bagian requirement dan perancangan | Bab 3 lengkap, slide siap | 31 Des | `10` §10 |
| OKY-14 | Latihan tanya jawab: jelaskan semua diagram ke tim | Sesi 30 menit, 12 pertanyaan latihan di `10` §12 terjawab | 1 Jan | `10` §12 |

---

## B. Tugas Ketua (Project Manager dan Lead Developer)

### Sprint 0 (19–20 Des)

| ID | Tugas | Kriteria selesai | Batas |
|---|---|---|---|
| KTA-01 | Konfirmasi stack dan catat di decision log | Stack disetujui: Express + Nunjucks + PostgreSQL (SQLite diganti 20 Des); `01` §7 dan §11 diperbarui, entri di decision log `10` §2.2 | 20 Des |
| KTA-02 | Inisialisasi repo: Node.js LTS, TypeScript, Express 5, Prisma 7 dengan adapter PostgreSQL (`@prisma/adapter-pg`, `pg`), `dotenv`, `tsx`, `docker-compose.yml` untuk PostgreSQL | Struktur folder `05` §10, cabang `main` dan `dev`, `docs/` ter-commit, halaman awal tampil, `.gitignore` (`node_modules`, `.env`, `src/generated`), repository GitHub dibuat (privat) dan Oky, Alzeta, Jasmine diundang, `npm run db:reset` berjalan | 20 Des |
| KTA-03 | Pasang `tokens.css`, layout shell Nunjucks, tombol dan skrip tema | Menu samping dan top bar sesuai `08` §0, tema terang dan gelap berganti dan tersimpan (`06` §9) | 20 Des |

### Sprint 1 (21–25 Des): modul inti

| ID | Tugas | Kriteria selesai | Batas |
|---|---|---|---|
| KTA-04 | Autentikasi: login, logout, sesi, `requireRole`, pembatas login | FR-AUTH-01..04, TC-AUTH-01..05 lulus | 21 Des |
| KTA-05 | Kategori dan barang: CRUD, nonaktif, daftar, pencarian, status stok, gambar barang opsional | FR-INV-01..07, SKU dinormalisasi huruf besar, TC-INV-01..08, 11, dan 15 lulus | 23 Des |
| KTA-06 | `StockService` dengan unit test, detail barang dan mutasi, penyesuaian stok | FR-INV-08, 09, update bersyarat atomik, unit test `StockService` lulus | 24 Des |
| KTA-07 | `SaleService`: checkout atomik, snapshot (nama, harga, garansi), nomor dokumen, token kirim ganda | FR-SAL-02, 04..07, unit test `SaleService` lulus, TC-SAL-01..10, 16, 17 | 25 Des |
| KTA-08 | Halaman Kasir (pencarian langsung, keranjang, bayar) dan nota cetak | FR-SAL-01, 03, 08, sesuai `08` P12 dan P14, TC-SAL-11 | 25 Des |
| KTA-09 | Riwayat penjualan dan cakupan data per peran | FR-SAL-09, BR-15, TC-SAL-12 | 25 Des |
| KTA-10 | Review sprint 1, tag `v0.1`, sinkron dokumen | Demo internal berjalan, change log diperbarui | 25 Des |

### Sprint 2 (26–30 Des)

| ID | Tugas | Kriteria selesai | Batas |
|---|---|---|---|
| KTA-11 | Supplier dan PO: buat, ubah draft, pesan, terima, batal (`PurchaseService`) | FR-PUR-01..08, unit test transisi status, TC-PUR-01..09 | 28 Des |
| KTA-12 | Dashboard, laporan, void transaksi | FR-REP-01..04, FR-SAL-10, TC-REP-01..04, TC-SAL-13, 14 | 29 Des |
| KTA-13 | Pengguna, dialog konfirmasi, keadaan memuat/kosong/galat, tema gelap di semua halaman | FR-AUTH-05, FR-UI-02, 03, checklist `07` §10 | 30 Des |
| KTA-14 | Pembekuan fitur 30 Des pukul 20.00, tag `v0.2` | Tidak ada fitur baru setelahnya | 30 Des |

### Stabilisasi (31 Des–1 Jan)

| ID | Tugas | Kriteria selesai | Batas |
|---|---|---|---|
| KTA-15 | Perbaiki cacat S1 dan S2 dari Jasmine | Tidak ada S1/S2 terbuka | 1 Jan |
| KTA-16 | README, `.env.example`, uji instal dari nol, zip, kirim ke Edlink | Checklist `10` §11 lengkap, bukti kirim | 1 Jan |
| KTA-17 | Latihan demo tiga kali dan sesi walkthrough tim | Skenario `01` §9 mulus tiga kali berturut-turut | 1 Jan |

### Berjalan

| ID | Tugas | Catatan |
|---|---|---|
| KTA-18 | Daily check, kelola board, change log, decision log | Setiap hari; `10` §2 dan §7 |
| KTA-19 | Revisi token tema Gelap dan gambar barang (di luar rencana awal) | Selesai 24 Des: palet gelap tim, token badge, unggah gambar lokal 2 MB, tampil di P03/P04/P05/P12, TC-INV-15 lulus, dokumentasi `03`–`10` dan README diperbarui |

---

## C. Belum dibuat kartunya

- **Alzeta:** Figma variables dari `tokens.css`; mockup Kasir, Daftar barang, Nota; komponen CSS; setelah website jalan: review UI memakai `07`, uji tema gelap dan responsif, tangkapan layar laporan, desain slide. Diberikan Ketua nanti (lihat `08` untuk urutan kerja).
- **Jasmine:** papan tugas dan templat, TC Must, eksekusi, UAT, laporan cacat, penyusunan laporan (lihat `09` dan `10`).

## D. Struktur board Trello

Board: **Tubes RPL - PartKu** (privat). Kartu yang sudah dibuat: semua tugas Oky (OKY-01 sampai OKY-14) dan Ketua (KTA-01 sampai KTA-18), ditambah satu kartu "Mulai di sini" di list Info. Batas kartu KTA-01 masih 19 Des dan perlu diganti ke 20 Des.

Daftar (list): **Info**, **Sprint 0 (19–20 Des)**, **Sprint 1 (21–25 Des)**, **Sprint 2 (26–30 Des)**, **Stabilisasi (31 Des–1 Jan)**, **Selesai**. Kartu dipindah ke Selesai hanya bila kriteria selesai terpenuhi dan dokumen terdampak sudah diperbarui (Definition of Done, `10` §5).
