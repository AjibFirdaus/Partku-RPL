# 10 — Alur Kerja Tim

**Versi:** 0.3 (20 Des 2026, PostgreSQL) · **Pemilik:** Ketua (Project Manager) · **Acuan:** Materi 2 (aktivitas payung: pelacakan proyek, manajemen risiko), Materi 4 (Agile dan Scrum), spesifikasi tubes

---

## 1. Peran dan tanggung jawab

| Peran | Orang | Tanggung jawab inti | Artefak tubes |
|---|---|---|---|
| **Project Manager dan Lead Developer** | Ketua | Backlog dan prioritas, jadwal, daily check, keputusan lingkup, pengelolaan risiko, integrasi; arsitektur implementasi, coding, review pull request, README | c (koding), e (tools) |
| **System Analyst dan Software Architect** | Oky | Elisitasi dan validasi requirement, SRS, model UML, ERD, dokumen arsitektur, memeriksa kesesuaian dokumen dan website yang berjalan | a (requirement), b (perancangan) |
| **UI/UX Designer** (dan front-end CSS) | Alzeta | Wireframe, mockup, design system di Figma, komponen CSS dan template Nunjucks dari token, review UI dengan checklist `07` | b (perancangan antarmuka) |
| **QA Engineer dan Technical Writer** | Jasmine | Test plan, test case, eksekusi dan laporan cacat, UAT, menyusun dan menjaga konsistensi laporan, checklist pengumpulan | d (pengujian), f (peran), penyusunan laporan |

Rincian tugas per orang (Oky dan Ketua) ada di `11-task-plan.md` dan sebagai kartu di Trello (board "Tubes RPL - PartKu").

**Pembagian kode (mengurangi beban Ketua):**

| Bagian | Penulis utama | Pembantu |
|---|---|---|
| `schema.prisma`, migrasi, `seed.ts` | Oky (dari `05` §6 dan `01` §3, ditinjau Ketua) | Ketua |
| Service, controller, rute, middleware | Ketua | |
| Template Nunjucks dan CSS komponen | Alzeta (dari `06` dan `08`) | Ketua menyambungkan data |
| Unit dan integration test (Vitest, Supertest) | Ketua (unit), Jasmine (skenario integrasi dari TC) | |

Ini tetap sejalan dengan peran di laporan: Oky dan Alzeta menulis kode *dari rancangan yang mereka buat sendiri*, jadi rancangan dan kode tidak berpisah.

**Siapa memutuskan apa (RACI ringkas)** · R = mengerjakan, A = penanggung jawab akhir, C = diajak berkonsultasi, I = diberi tahu

| Dokumen atau hasil | Ketua | Oky | Alzeta | Jasmine |
|---|---|---|---|---|
| Brief dan lingkup (`01`) | A | C | C | C |
| Alur (`02`) | A, R | C | C | I |
| Requirement (`03`) | A | R | C | C |
| Model analisis (`04`) | C | A, R | I | C |
| Arsitektur dan data (`05`) | A, R | R | I | C |
| Design system dan halaman (`06`, `07`, `08`) | C | I | A, R | C |
| Test plan (`09`) | C | C | C | A, R |
| Kode | A, R | R (migrasi, seeder) | R (tampilan) | I |
| Laporan akhir | A | R (bab 2, 3) | R (bab 3 antarmuka) | R (penyusun) |

---

## 2. Aturan: dokumen mengikuti website yang dibangun

Ketua membangun website, dan website itu adalah kebenaran produk. Dokumen analisis, arsitektur, dan UI/UX **menggambarkan website itu**, bukan versi sendiri yang berbeda.

1. **Sumber utama:** paket dokumen ini (`01`–`09`) dan website yang berjalan. Dokumen formal di laporan diturunkan darinya.
2. **Perubahan kecil** (teks, tata letak, urutan kolom): Ketua atau Alzeta mengubahnya, mencatat satu baris di *change log* (§2.1) pada hari yang sama.
3. **Perubahan yang menyentuh requirement, alur, atau data:** diusulkan di grup, disetujui Ketua, lalu **dokumen diperbarui lebih dulu** (`03`, lalu `02`, `04`, `05`, `08`, `09` yang terdampak), baru kode diubah. Bila terlanjur mengubah kode dulu, dokumen diperbarui paling lambat 24 jam kemudian.
4. **Sinkronisasi di akhir sprint:** Oky dan Alzeta membandingkan website yang berjalan dengan dokumen (30 menit, layar dibagikan), mencatat selisih, lalu memperbaiki dokumen. Jasmine memastikan TC masih sesuai.

**Perubahan → dokumen yang harus ikut diubah**

| Jenis perubahan | Dokumen terdampak |
|---|---|
| Layar atau komponen | `08`, Figma, `06` bila komponen baru, TC terkait |
| Alur pengguna | `02`, `04` (use case, sequence), TC |
| Data (tabel, kolom) | `05` (ERD, kamus data, kelas), migrasi, seeder, `01` §3 bila data seed berubah |
| Aturan bisnis | `03` (BR dan FR), `05`, unit test, TC |
| Stack atau struktur kode | `01` §7, `05` §10 |

### 2.1 Change log

| Tanggal | Perubahan | Alasan | Dokumen terdampak | Diubah oleh | Dokumen sudah diperbarui? |
|---|---|---|---|---|---|
| 19 Des 2026 | Versi awal paket dokumen | | semua | Ketua | ✔ |
| 20 Des 2026 | Basis data diganti dari SQLite ke PostgreSQL; seed dipisah dari `migrate reset` (Prisma 7), jadi pemulihan data memakai `npm run db:reset` | Keputusan Ketua | `01` §7, §8, §11; `03` NFR-SAFE-02, §7; `05` §3, §6.2, §8, §9, §10, ADR-008, ADR-009; `09` §5, TC-INV-07, TC-NFR-09, TC-NFR-13; `10` §6, RSK-06, §11; `11` OKY-05, OKY-11, KTA-01, KTA-02 | Ketua | ✔ |
| 20 Des 2026 | Kerangka repo dibuat; PO mendapat kolom `dibatalkanOleh` dan `dibatalkanPada` (P11 menampilkan siapa yang membatalkan); versi Prisma dipin 7.10.1 | Temuan saat menulis draf `schema.prisma` | `01` §7; `05` §6.1, §6.2 | Ketua | ✔ |
| 20 Des 2026 | Login selesai (KTA-04): CSRF memakai token di sesi (bukan paket), `SESSION_SECRET` dan `SESSION_TIMEOUT_MENIT` ditambahkan ke konfigurasi, pagar peran per alamat, TC-AUTH-07 dan 08 ditambahkan, TC-NFR-05 (b) diubah dari 419 ke 403 | Keputusan saat implementasi login; 419 bukan kode HTTP standar | `01` §7; `03` §8; `05` §9, ADR-011; `09` TC-AUTH-03, 07, 08, TC-NFR-05 | Ketua | ✔ |
| 21 Des 2026 | Modul Inventory selesai (KTA-05 dan KTA-06 dikerjakan bersama karena stok awal barang harus lewat `StockService`): P03, P04, P05, P06, P07. Keputusan: kolom Harga beli di daftar hanya untuk Admin; pencarian multi-kata dan `%` `_` sebagai karakter biasa; penyesuaian stok mendeteksi stok yang berubah; spesifikasi maksimal 255 karakter; 20 baris per halaman; TC-INV-13 dan 14 ditambahkan | Temuan saat implementasi dan uji (wildcard LIKE tidak di-escape Prisma) | `08` P03, P04, P07; `09` TC-INV-07, 13, 14; `03` §8 | Ketua | ✔ |
| 22 Des 2026 | Modul Sales selesai (KTA-07, 08, 09): `SaleService`, `DocumentNumberService`, halaman Kasir (P12), nota (P14), riwayat (P13); token kirim ganda disimpan di memori proses (ADR-012); nota dicetak otomatis sekali setelah simpan; TC-SAL-18 sampai 20 ditambahkan | Implementasi Sales; keputusan cetak otomatis dari catatan KTA-08 | `03` §8; `05` §8, ADR-012; `08` P12, P13, P14; `09` TC-SAL-18..20 | Ketua | ✔ |
| 24 Des 2026 | Revisi token tema Gelap dari tim (kanvas `#000000`, header `#0A0A0A`, hover `#0F0F0F`, border `#1A1A1A`, border kuat `#262626`, token badge bg/border/fg); tema Terang dipertahankan. Gambar barang: unggah satu berkas lokal JPG/PNG/WebP maks 2 MB ke `public/uploads/products/`, kolom `products.gambar`, migrasi `20261224120000_add_product_image`, tampil di P03/P04/P05/P12, fallback ikon. TC-INV-15 dan TC-UI-05 ditambahkan; `vitest.config.ts` memuat `.env` agar `TEST_DATABASE_URL` terpakai | Permintaan revisi tim; kebutuhan identifikasi barang di daftar, detail, dan Kasir | `03` FR-INV-02..04, §9; `04` UC-04; `05` §5, §6.2, §8, §9, ADR-013; `06` §2, §8, §9; `07` R-21; `08` P03, P04, P05, P12; `09` TC-INV-15, TC-UI-05; `11` KTA-05, KTA-19; `README` | Ketua | ✔ |
| 25 Des 2026 | Modul Purchasing (supplier, PO, terima, batal), void transaksi, Dashboard, Laporan dengan ekspor CSV, dan kelola Pengguna selesai dibuat. Tautan nomor PO di riwayat mutasi. Aturan baru: Admin tidak dapat menonaktifkan atau mengubah peran akunnya sendiri. Perbaikan: tanggal dan ID tidak valid tidak lagi menghasilkan galat 500; folder `tests` ikut di Git | Implementasi KTA-11 sampai KTA-13 | `03` FR-AUTH-05; `08` P10, P16; `10` §6; `README` | Ketua | ✔ |
| 25 Des 2026 | Rombak tampilan: ikon di menu samping, nama toko di bawah logo, tombol tema hanya ikon, breadcrumb satu tingkat tidak ditampilkan, tabel ditumpuk per baris di layar ≤ 600 px, tata letak keranjang, nota di tengah, tombol tampilkan password berupa ikon, filter satu tinggi | Masukan pemakaian di layar HP | `06` §7; `07` §9; `08` §0, P01, P12, P14 | Ketua | ✔ |

### 2.2 Decision log

| Tanggal | Keputusan | Alternatif | Alasan | Pemutus |
|---|---|---|---|---|
| 20 Des 2026 | Basis data PostgreSQL | SQLite (usulan awal) | Keputusan Ketua | Ketua |
| 20 Des 2026 | CSRF dengan token sinkron di sesi (ADR-011) | Paket `csrf-csrf` (double-submit) | Cookie `__Host-` memerlukan HTTPS, toko memakai http lokal | Ketua |
| 24 Des 2026 | Revisi token khusus tema Gelap; tema Terang tetap | Ubah kedua tema sekaligus | Revisi dari tim; tema Terang sudah aman | Tim |
| 24 Des 2026 | Gambar barang disimpan sebagai berkas lokal di `public/uploads/products/`, path relatif di `Product.gambar`, validasi isi berkas dan batas 2 MB (ADR-013) | Base64 di basis data; object storage | Satu toko dan satu proses; sederhana, basis data tetap ringan, backup cukup menyertakan folder unggahan | Ketua |
| 25 Des 2026 | Commit dan push langsung ke `main`, tanpa cabang `dev` dan pull request | Cabang `dev` + pull request | Kode ditulis satu orang | Ketua |
| 25 Des 2026 | Di HP, baris tabel ditumpuk dan diberi label kolom | Geser tabel ke samping | Semua isi terbaca tanpa geser; tetap elemen tabel (R-09) | Ketua |

---

## 3. Proses dan jadwal

**Model proses:** Agile versi ringan (Materi 4), selaras NFR-ORG-01.

| Konsep Scrum | Di tim ini |
|---|---|
| Product owner | Ketua (dibantu Oky untuk isi requirement) |
| Scrum master | Ketua |
| Tim pengembang | Oky, Alzeta, Jasmine, Ketua |
| Product backlog | Daftar FR di `03` beserta prioritas M/S/C |
| Sprint backlog | Tabel §4, dipindahkan ke papan tugas |
| Sprint | Sekitar 5 hari |
| Daily meeting | Daily check 15 menit lewat WhatsApp atau panggilan |
| Sprint review | Demo internal di akhir sprint, 30 menit |
| Retrospektif | 15 menit setelah review |

**Jadwal** (hari kerja bisa disesuaikan dengan libur anggota)

| Fase | Tanggal | Tujuan | Keluaran |
|---|---|---|---|
| Sprint 0 | 19–20 Des | Sepakat domain dan stack, siapkan fondasi | Repo berjalan, shell dan token terpasang, Figma variables, board, kerangka SRS |
| Sprint 1 | 21–25 Des | Modul inti: AUTH, INV, SAL | Alur jual dari awal sampai nota berjalan (rilis internal v0.1) |
| Sprint 2 | 26–30 Des | PUR, REP, void, tema gelap di semua halaman | Fitur lengkap; **pembekuan fitur 30 Des pukul 20.00** (v0.2) |
| Stabilisasi | 31 Des–1 Jan | Perbaikan cacat, laporan final, zip, latihan presentasi | Paket kumpul siap (v1.0) |
| Cadangan | 2 Jan | Batas akhir. **Target kumpul: 1 Jan** | Jangan dipakai untuk kerja baru |

Aturan: telat berarti tidak boleh presentasi (spesifikasi tubes). Karena itu 2 Januari adalah cadangan, bukan target.

---

## 4. Backlog per sprint

### Sprint 0 (19–20 Des)

| Tugas | Penanggung jawab | Hasil |
|---|---|---|
| Putuskan jenis toko, nama, stack (`01` §11) | Ketua + tim | Keputusan di decision log |
| Buat repo, inisialisasi Node.js + TypeScript + Express + Prisma 7 (PostgreSQL, `docker-compose.yml`), cabang `main` dan `dev`, salin `docs/` | Ketua | Halaman awal tampil |
| Pasang `tokens.css`, layout shell (menu samping, top bar), tombol tema | Ketua + Alzeta | Shell dua tema |
| Buat Figma variables dari token, komponen dasar | Alzeta | File Figma |
| Wawancara toko komputer (§9, boleh sampai 21 Des), tinjau requirement (`03` §9) | Oky | Catatan wawancara, perbaikan `03` |
| Papan tugas dan label issue, templat PR dan bug | Jasmine | Board siap |
| Tulis `schema.prisma` dan `seed.ts` dari `05` §6 dan `01` §3 | Oky | Skema dan data seed |

### Sprint 1 (21–25 Des) — modul inti

| Tugas | PJ | Req |
|---|---|---|
| Login, logout, middleware peran | Ketua | FR-AUTH-01..04 |
| Kategori, barang (CRUD, nonaktif), daftar dan pencarian, status stok | Ketua + Alzeta | FR-INV-01..07 |
| Detail barang dan mutasi, penyesuaian stok, `StockService` + unit test | Ketua | FR-INV-08, 09 |
| Halaman Kasir, `SaleService`, nomor transaksi, nota, riwayat | Ketua + Alzeta | FR-SAL-01..09 |
| Wireframe dan mockup P01, P03, P04, P05, P12, P14, P17 (serah terima 22 Des) | Alzeta | `08` |
| Use case, activity, sequence UC-11, ERD final, SRS bab 1–4 | Oky | `04`, `05` |
| TC Must ditulis, eksekusi pertama TC AUTH, INV, SAL di akhir sprint | Jasmine | `09` |
| Review sprint dan sinkronisasi dokumen (25 Des) | Semua | change log |

### Sprint 2 (26–30 Des)

| Tugas | PJ | Req |
|---|---|---|
| Supplier, PO, terima barang, batal | Ketua + Alzeta | FR-PUR-01..08 |
| Dashboard, laporan, void | Ketua | FR-REP-01..04, FR-SAL-10 |
| Pengguna, state memuat dan kosong, dialog konfirmasi | Alzeta + Ketua | FR-AUTH-05, FR-UI-02, 03 |
| Mockup halaman sisa, pemeriksaan UI memakai `07` §10 dan §11 | Alzeta | `08` |
| Diagram sisa, class diagram, dokumen perancangan | Oky | `04`, `05` |
| TC PUR, REP, NFR; UAT dengan 3 penguji; regresi | Jasmine | `09` |
| Opsional (Could): ekspor CSV, grafik, pencarian dengan barcode | Bila waktu ada | FR-REP-03, 05 |

### Stabilisasi (31 Des–1 Jan)

Perbaikan cacat S1 dan S2, penulisan laporan final (§10), README, migrasi dan seed, zip, uji instal dari nol di mesin bersih, latihan presentasi dua kali.

---

## 5. Definition of Ready dan Done

**Siap dikerjakan** (item sprint):

- Requirement (FR) jelas dan punya TC.
- Spesifikasi halaman di `08` ada, mockup ada untuk halaman Sprint 1.
- Tidak ada pertanyaan terbuka yang memblokir.

**Selesai** (sebuah fitur):

- [ ] Kode di-commit ke `main` setelah typecheck dan test lulus.
- [ ] Unit test untuk aturan bisnis terkait lulus.
- [ ] TC terkait dijalankan Jasmine dan lulus (atau cacat tercatat).
- [ ] UI sesuai `08`, lolos checklist `07` §10, dilihat di dua tema.
- [ ] Dokumen terdampak diperbarui (§2).
- [ ] Tidak ada galat di log.

---

## 6. Git

| Aspek | Aturan |
|---|---|
| Cabang | `main` (selalu bisa dijalankan). Kode ditulis satu orang, jadi commit dan push langsung ke `main` setelah `npm run typecheck && npm test` lulus |
| Commit | Pola `jenis(modul): deskripsi singkat`. Jenis: `feat`, `fix`, `docs`, `test`, `style`, `chore`. Contoh: `feat(sales): tolak jumlah melebihi stok` |
| Pull request | Tidak dipakai. Perubahan UI tetap diperiksa dengan checklist `07` §10 di tema terang dan gelap |
| Rilis | Tag `v0.1` (akhir Sprint 1), `v0.2` (akhir Sprint 2), `v1.0` (kumpul) |
| Dilarang di repo | `.env`, `node_modules/`, `src/generated/`, berkas cadangan basis data (`*.dump`, `*.backup`) |
| Wajib ada | `.env.example`, `docker-compose.yml`, migrasi, `seed.ts`, `README.md` cara menjalankan dari nol |

**Templat PR**

```markdown
## Apa yang berubah
## Requirement terkait (FR / BR)
## Cara menguji
## Tangkapan layar (terang dan gelap, bila ada perubahan UI)
## Checklist
- [ ] Unit test terkait lulus
- [ ] Dokumen terdampak diperbarui
- [ ] Checklist UI 07 §10 (bila UI)
```

---

## 7. Komunikasi

**Daily check** (kirim sebelum pukul 09.00, dibaca semua):

```text
Kemarin: 
Hari ini: 
Kendala (siapa yang saya butuhkan): 
```

**Sprint review** (30 menit): Ketua mendemokan hasil, Jasmine melaporkan hasil uji, Oky dan Alzeta melaporkan selisih dokumen dan desain.

**Retrospektif** (15 menit): apa yang berjalan baik, apa yang menghambat, satu perubahan untuk sprint berikutnya. Dicatat di decision log.

**Aturan:** kendala yang menghambat lebih dari setengah hari dibawa ke grup, bukan ditunggu sendiri. Keputusan dicatat tertulis; keputusan lisan yang tidak tercatat dianggap belum diputuskan.

---

## 8. Risiko dan mitigasi (manajemen risiko, Materi 2)

| ID | Risiko | Kemungkinan | Dampak | Mitigasi | Pemilik |
|---|---|---|---|---|---|
| RSK-01 | Waktu mepet (sekitar 2 minggu, ada libur) | Tinggi | Tinggi | Sprint pendek, Must dulu, pembekuan fitur 30 Des, PUR boleh dipotong | Ketua |
| RSK-02 | Ketua menjadi hambatan (PM dan programmer utama) | Sedang | Tinggi | Pembagian kode (§1), PR kecil, keputusan tertulis cepat | Ketua |
| RSK-03 | Dokumen dan website tidak sinkron | Tinggi | Sedang | Aturan §2, sinkronisasi akhir sprint, change log | Oky |
| RSK-04 | Lingkup membengkak (fitur Could masuk dulu) | Sedang | Tinggi | Prioritas M/S/C, Could hanya setelah semua Must lulus | Ketua |
| RSK-05 | Bug stok atau transaksi saat demo | Sedang | Tinggi | Unit test `StockService` dan `SaleService`, TC-NFR-08, demo dilatih tiga kali | Jasmine |
| RSK-06 | Demo gagal karena lingkungan (internet, database, font) | Sedang | Tinggi | Font lokal, PostgreSQL lewat Docker Compose yang sudah diuji di laptop presentasi, migrasi dan seed (`npm run db:reset`), uji instal di mesin bersih, video cadangan demo | Ketua |
| RSK-07 | Tampilan tampak generik atau tidak konsisten | Sedang | Sedang | `06`, `07`, checklist PR | Alzeta |
| RSK-08 | Anggota tidak responsif atau tertinggal | Sedang | Tinggi | Daily check, tugas kecil dan jelas, eskalasi di hari ke-2 | Ketua |
| RSK-09 | Tugas sama dengan kelompok lain (nilai 0); toko komputer adalah tema yang umum | Sedang | Sangat tinggi | Fitur khas (spesifikasi kunci yang dapat dicari, masa garansi di nota), data seed dan identitas visual sendiri (`06`), tanyakan teman sekelas tema yang dipilih | Ketua |
| RSK-10 | Terlambat mengumpulkan (tidak boleh presentasi) | Rendah | Sangat tinggi | Target kumpul 1 Jan, 2 Jan hanya cadangan | Jasmine |

---

## 9. Elisitasi: wawancara toko (Materi 5)

Lakukan satu wawancara 10–15 menit dengan pemilik atau karyawan toko komputer (atau konter, toko elektronik, atau warnet bila sulit). Pilih teknik **wawancara** dan **observasi**; catat hasilnya sebagai bukti di laporan bab 2.

**Pertanyaan**

1. Bagaimana sekarang mencatat stok dan penjualan?
2. Apa kesulitan terbesar saat mencari barang untuk pelanggan?
3. Bagaimana tahu sebuah barang hampir habis? Siapa yang memutuskan memesan lagi?
4. Bagaimana proses saat barang dari supplier datang?
5. Kesalahan apa yang sering terjadi di stok atau nota?
6. Siapa saja yang memakai catatan toko? Siapa yang boleh mengubah harga?
7. Pernah ada pembatalan transaksi? Bagaimana ditangani?
8. Laporan apa yang dibutuhkan, dan seberapa sering?
9. Alat apa yang ada di toko (komputer, tablet, printer)?
10. Kalau ada sistem baru, apa satu hal yang paling membantu, dan apa satu hal yang akan membuatnya tidak dipakai?
11. Bagaimana masa garansi barang dicatat dan dibuktikan ke pelanggan? Bagaimana memastikan part yang dijual saling cocok (socket, tipe RAM)?

**Setelah wawancara:** Oky memperbarui `01` §1 dan §5 serta requirement `03` (tandai mana yang berubah dari asumsi awal), mencatatnya di change log.

---

## 10. Struktur laporan

Laporan dan program dikumpulkan bersama (spesifikasi tubes). Berikut peta bab ke artefak.

| Bab | Isi | Artefak | Sumber | Penulis |
|---|---|---|---|---|
| Sampul | Judul, kelompok, kelas B, nama dan NIM anggota | | | Jasmine |
| Daftar isi, gambar, tabel | | | | Jasmine |
| 1 Pendahuluan | Latar belakang, tujuan, ruang lingkup, model proses | | `01`, `10` §3 | Jasmine + Ketua |
| 2 Requirement | Elisitasi, UR dan FR, NFR, aturan bisnis, model konteks, use case, activity, validasi | **a** | `03`, `04`, `02` | Oky |
| 3 Perancangan | Arsitektur, ACD, class diagram, ERD, sequence, state, rancangan antarmuka (design system, wireframe, mockup) | **b** | `05`, `04`, `06`, `07`, `08` | Oky + Alzeta |
| 4 Implementasi | Struktur kode, potongan kode penting (StockService, SaleService), tangkapan layar tiap halaman | **c** | Repo, website | Ketua |
| 5 Pengujian | Strategi, TC dan hasil, UAT, cacat | **d** | `09` | Jasmine |
| 6 Tools | Daftar alat dan fungsinya | **e** | `01` §8 | Ketua |
| 7 Peran kerja | Peran, tugas, kontribusi tiap anggota | **f** | §1 | Jasmine, disahkan Ketua |
| 8 Penutup | Kesimpulan, kendala, pengembangan lanjut | | | Ketua |
| Lampiran | Cara menjalankan, migrasi dan seed, log sprint, change log, catatan wawancara | | | Jasmine |

Catatan: NIM di file daftar anggota harus dicek lagi (salah satu tertulis 8 digit, yang lain 9 digit) sebelum masuk sampul.

---

## 11. Checklist pengumpulan

Batas akhir 2 Januari 2027, target 1 Januari. Format kompres (zip atau rar), dikirim ke Edlink.

- [ ] Laporan (PDF, dan sumber Word atau Google Docs) mencakup artefak a–f
- [ ] Kode sumber lengkap tanpa `node_modules/`, `.env`, `src/generated/`
- [ ] `.env.example`, `docker-compose.yml`, migrasi, `seed.ts`, skrip `db:reset` (dan cadangan `pg_dump` data demo bila disertakan)
- [ ] `README.md`: kebutuhan, cara instal dari nol, akun demo, cara reset data
- [ ] Font lokal ikut di `public/fonts/`
- [ ] Hasil uji: laporan ringkasan pengujian dan hasil UAT
- [ ] Folder `docs/` (paket dokumen ini, yang sudah diperbarui)
- [ ] Uji instal dari zip di mesin bersih: skenario demo berjalan
- [ ] Nama berkas jelas, misalnya `RPL-B-Kelompok-<nama>-TubesPartKu.zip`
- [ ] Dikirim, bukti kirim di Edlink diperiksa (tangkapan layar)
- [ ] Setiap anggota sudah membaca laporan akhir

---

## 12. Persiapan presentasi

Setiap anggota harus bisa menjelaskan **seluruh** sistem, bukan hanya bagiannya (Materi 1: mampu menjelaskan teori dan tugas yang dikerjakan). Lakukan sesi *walkthrough* 30 menit di mana tiap orang menjelaskan bagian orang lain.

**Alur 10 menit:** masalah dan lingkup (1) → requirement dan model (2) → perancangan (2) → demo langsung (3) → pengujian (1) → peran dan penutup (1).

**Pertanyaan latihan** (kaitkan dengan materi)

1. Mengapa memilih proses Agile, bukan Waterfall? Apa konsekuensinya untuk dokumentasi?
2. Apa beda user requirement dan system requirement? Tunjukkan contoh dari proyek.
3. Mana requirement fungsional dan mana nonfungsional? Beri tiga contoh nonfungsional yang terukur.
4. Gambarkan alur use case penjualan. Apa yang terjadi bila dua kasir menjual barang yang sama?
5. Mengapa memilih arsitektur berlapis dengan MVC? Di mana aturan bisnis diletakkan, dan kenapa?
6. Jelaskan *cohesion* dan *coupling* dengan contoh dari kode kalian.
7. Mengapa stok ditulis hanya oleh satu service? Apa itu *information hiding*?
8. Apa beda verifikasi dan validasi di proyek ini?
9. Kenapa Jasmine, bukan programmer, yang menguji? Apa yang kalian lakukan bila tes menemukan cacat S1?
10. Apa yang membuat tampilan ini tidak generik? Jelaskan keputusan warna, font, dan label SKU.
11. Apa yang tidak sempat dikerjakan, dan bagaimana kalian memutuskannya (prioritas MoSCoW)?
12. Apa yang akan kalian ubah bila mengulang proyek ini?
