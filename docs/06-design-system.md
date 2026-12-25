# 06 — Design System

**Versi:** 0.1 · **Pemilik:** Alzeta (UI/UX Designer), implementasi oleh Ketua · **Berkas pendamping:** `tokens.css` (sumber nilai sebenarnya)

Dokumen ini menjelaskan *kenapa* dan *bagaimana* memakai token. Nilai yang berlaku selalu yang ada di `tokens.css`. Kalau dokumen dan berkas berbeda, berkas yang benar, lalu dokumen diperbaiki.

Alzeta: wireframe dan mockup di Figma memakai token yang sama (buat *variables* di Figma dengan nama persis seperti di `tokens.css`, mode Terang dan Gelap). Dengan begitu desain dan kode tidak berselisih.

---

## 1. Konsep visual: "nota dan label rak"

PartKu dipakai di toko part komputer. Dunia itu penuh daftar harga, nota, kotak komponen berlabel model dan serial, serta rak berlabel: garis tipis, kolom rapi, kode model yang harus tidak salah baca. Desain mengambil bahasa itu, bukan bahasa dashboard SaaS umum.

| Prinsip | Artinya dalam keputusan desain |
|---|---|
| **Tabel adalah antarmuka utama** | Layout dibangun dari tabel, garis tipis, dan panel berbatas, bukan kumpulan kartu bayangan |
| **Satu hal yang diingat: label SKU** | Setiap kode barang dan nomor dokumen tampil di kotak tipis bergaya label rak (`.kode`, huruf mono). Tidak ada hiasan lain yang bersaing |
| **Tenang di semua tempat, tegas di tempat yang perlu tindakan** | Warna aksen dan status hanya muncul untuk tombol utama dan kondisi stok. Selebihnya netral |
| **Kerapatan mengikuti peran** | Layar Kasir: sedikit elemen, besar, cepat. Layar Admin: rapat, informatif |
| **Dua tema, satu sistem** | Mode gelap adalah "tinta malam": warna dasarnya berasal dari hue yang sama dengan teks mode terang, bukan abu-abu generik |

---

## 2. Warna

Dasar: putih. Satu warna aksen, skala netral, tiga warna status. Total sedikit, sesuai arahan tema.

| Token | Terang | Gelap | Dipakai untuk |
|---|---|---|---|
| `--bg-canvas` (alias `--bg`) | `#FFFFFF` | `#000000` | Latar halaman |
| `--bg-table-header` (alias `--surface`) | `#F4F5F7` | `#0A0A0A` | Menu samping, header tabel, panel |
| `--bg-row-hover` (alias `--surface-2`) | `#EBEEF2` | `#0F0F0F` | Hover baris |
| `--border-row` (alias `--border`) | `#D8DDE4` | `#1A1A1A` | Garis pemisah baris/tabel |
| `--border-strong` | `#6B7684` | `#262626` | Batas kolom isian dan tombol |
| `--text` | `#18212B` | `#E8EDF4` | Teks utama |
| `--text-muted` | `#505B68` | `#A3AFBF` | Teks pendukung |
| `--accent` | `#1E4FA8` | `#8DB4F5` | Tombol utama, tautan, fokus |
| `--accent-hover` | `#173F86` | `#A9C6F8` | Hover aksen |
| `--on-accent` | `#FFFFFF` | `#0B1424` | Teks di atas aksen |
| `--success` / `--success-bg` | `#17703A` / `#E4F3E9` | `#4ADE80` / `#071A0E` | Aman, Diterima, Selesai |
| `--warning` / `--warning-bg` | `#8A5200` / `#FCEFD6` | `#FBBF24` / `#1C1202` | Menipis |
| `--danger` / `--danger-bg` | `#B42318` / `#FCE6E3` | `#F87171` / `#1C0808` | Habis, Void, galat, tombol hapus |

**Token badge mode Gelap** (border 1px; mode Terang memakai border transparan dan warna lama):

| Jenis | `--badge-*-bg` | `--badge-*-border` | `--badge-*-fg` |
|---|---|---|---|
| Success | `#071A0E` | `#0F3D20` | `#4ADE80` |
| Warning | `#1C1202` | `#422B04` | `#FBBF24` |
| Danger | `#1C0808` | `#421414` | `#F87171` |
| Draft | `#1F1F1F` | `#474747` | `#E5E5E5` |
| Ordered | `#141414` | `#2E2E2E` | `#6EA8FE` |
| Canceled | `#141414` | `#292929` | `#9E9E9E` |
| Inactive | `#0D0D0D` | `#242424` | `#858585` |

Token semantic (`--success`, `--success-bg`, `--success-border`, dan seterusnya) tetap menjadi alias agar komponen tidak perlu tahu nama badge.

**Rasio kontras yang sudah dihitung** (WCAG, minimal 4,5:1 untuk teks, 3:1 untuk batas dan fokus):

| Pasangan | Terang | Gelap |
|---|---|---|
| `--text` di `--bg-canvas` | 16,3:1 | 17,9:1 |
| `--text-muted` di `--bg-row-hover` (terburuk) | 5,9:1 | 8,6:1 |
| `--accent` di `--bg-canvas` (tautan) | 7,7:1 | 10,0:1 |
| `--on-accent` di `--accent` (tombol utama) | 7,7:1 | 8,8:1 |
| Status di latar tint-nya (terburuk) | 5,4:1 | 5,3:1 |
| `--border-strong` di `--bg-canvas` | 4,6:1 | 1,4:1 (revisi tim; cincin fokus memakai `--focus`) |

Aturan: **tidak ada heksadesimal di luar `tokens.css`**. Butuh warna baru? Tambah token di sana untuk kedua tema, hitung kontrasnya, baru pakai.

Revisi 24 Des 2026: tema **Gelap** memakai kanvas hitam netral dan token badge berborder dari tim. Tema **Terang** dipertahankan; nilainya hanya diberi nama kanonik dan alias, bukan diubah desainnya. Kedua blok gelap (`@media (prefers-color-scheme: dark)` dan `:root[data-theme="dark"]`) harus selalu sama.

---

## 3. Tipografi

| Peran | Font | Alasan |
|---|---|---|
| Seluruh antarmuka | **Atkinson Hyperlegible Next** | Dirancang Braille Institute untuk keterbacaan: huruf yang mirip (`0` dan `O`, `1`, `l`, `I`) dibuat berbeda. Penting untuk SKU, kode model (misalnya `B550M`), dan angka harga. Bukan font bawaan yang dipakai di mana-mana |
| Hanya kode barang, nomor dokumen (`.kode`), dan isi nota cetak | **Atkinson Hyperlegible Mono** | Lebar karakter sama, mudah dicocokkan dengan label rak. Satu keluarga dengan font utama |

Font mono **tidak dipakai** untuk label, keterangan, atau hiasan. Hanya untuk data yang memang berupa kode, dan untuk nota cetak karena kolom angkanya harus sejajar.

**Memuat font**

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;600;700&family=Atkinson+Hyperlegible+Mono:wght@400;600&display=swap" rel="stylesheet">
```

**Penting untuk demo:** unduh kedua font dari Google Fonts, simpan berkas `woff2` di `public/fonts/`, dan deklarasikan dengan `@font-face` (`font-display: swap`). Jadi demo tetap benar kalau internet di ruang presentasi mati. Tumpukan font cadangan di `tokens.css` menjaga tampilan tetap rapi bila font gagal dimuat.

**Skala**

| Token | Ukuran | Dipakai |
|---|---|---|
| `--text-xs` | 12 px | Keterangan sangat kecil (jarang) |
| `--text-sm` | 14 px | Isi tabel, label, badge |
| `--text-base` | 16 px | Isi halaman, kolom isian |
| `--text-lg` | 18 px | Sub-judul |
| `--text-xl` | 22 px | Judul bagian |
| `--text-2xl` | 28 px | Judul halaman |

Aturan:

- Berat huruf: 400 isi, 600 label dan tombol, 700 judul. Tidak ada berat lain.
- Tinggi baris 1,5 untuk isi, 1,25 untuk judul.
- Kalimat panjang dibatasi 70 karakter per baris (`max-width: 70ch`).
- **Huruf kecil biasa (sentence case)**. Tidak ada label HURUF KAPITAL, tidak ada tulisan kecil di atas judul sebagai "eyebrow".
- Satu kata di judul tidak diberi warna atau huruf berbeda sebagai hiasan.
- Angka di kolom uang dan stok: `.num` (rata kanan, `tabular-nums`).

---

## 4. Spasi, bentuk, kedalaman, gerak

**Spasi** (kelipatan 4 px): `--space-1` 4, `-2` 8, `-3` 12, `-4` 16, `-5` 24, `-6` 32, `-7` 48. Tidak ada nilai spasi lain.

**Radius menurut peran**, bukan satu nilai untuk semuanya:

| Elemen | Radius |
|---|---|
| Tombol, kolom isian | 4 px (`--r-control`) |
| Label SKU | 2 px |
| Dialog, dropdown | 8 px (`--r-panel`) |
| Badge | penuh (`--r-pill`) |
| Tabel | 0 |

**Kedalaman:** halaman bersifat datar. Pemisah memakai garis 1 px, bukan bayangan. Bayangan **hanya** untuk elemen yang melayang di atas halaman (dialog, dropdown): `--shadow-overlay`.

**Gerak:** hanya sebagai tanggapan atas tindakan pengguna: hover tombol, buka dan tutup dialog, ganti tema. Durasi `--dur` (120 ms). Tidak ada animasi muncul-saat-gulir, tidak ada kartu yang naik saat disorot. `prefers-reduced-motion` dihormati.

---

## 5. Ikon

Satu set: **Lucide**, ukuran 20 px (16 px di dalam badge), tebal garis 1,75. Ikon selalu menyertai teks atau punya label aksesibilitas. **Tidak ada emoji sebagai ikon.** Tidak ada ikon di lingkaran berwarna sebagai hiasan.

---

## 6. Layout

```
Breakpoint:  360   768    1024   1366   1920
             ^ HP   ^ tablet ^ laptop kecil ^ laptop ^ monitor
```

| Area | Aturan |
|---|---|
| Shell | Menu samping 232 px (`--sidebar-w`) + top bar 56 px (`--topbar-h`) + konten rata kiri, lebar maksimal 1200 px |
| ≤ 768 px | Menu samping menjadi *drawer* yang dibuka dari tombol di top bar; tabel lebar bergulir di dalam `.table-wrap` |
| Halaman Kasir | Dua kolom (pencarian dan hasil di kiri, keranjang dan pembayaran di kanan); di ≤ 768 px menjadi satu kolom dengan ringkasan total menempel di bawah |
| Susunan elemen | Dari kiri atas ke kanan bawah. Judul, aksi utama, lalu isi. Navigasi, isi, dan fungsi dikelompokkan di satu tempat per halaman (Materi 9) |
| Ruang putih | Jangan takut ruang kosong, tapi jangan menambah elemen untuk mengisinya |
| Rata teks | Rata kiri. Tidak memusatkan blok teks panjang |

---

## 7. Komponen

Gaya dasar sudah ada di `tokens.css`. Spesifikasi di bawah dipakai Alzeta untuk membuat komponen Figma dan Ketua untuk membuat makro Nunjucks.

| Komponen | Isi dan aturan | Keadaan yang harus ada |
|---|---|---|
| **Menu samping** | Logo teks "PartKu" dengan nama toko di bawahnya, daftar menu sesuai peran dengan ikon Lucide dan teks, item aktif berteks `--accent`, tebal, berbingkai `--border` | normal, hover, aktif, fokus |
| **Top bar** | Kiri: breadcrumb, hanya bila lebih dari satu tingkat (satu tingkat sama dengan judul halaman); di HP "PartKu". Kanan: tombol tema, menu pengguna | normal, drawer terbuka (mobile) |
| **Tombol** | Satu tombol utama per layar (`.btn-primary`). Sekunder (`.btn-secondary`), bahaya (`.btn-danger`, hanya untuk aksi merusak), teks (`.btn-ghost`). Label berupa kata kerja: "Simpan barang", "Terima barang" | normal, hover, fokus, nonaktif (dengan alasan), memproses |
| **Kolom isian** | Label di atas, pesan bantuan di bawah, galat di bawah kolom dengan teks yang menjelaskan cara memperbaiki | normal, fokus, galat, nonaktif |
| **Label SKU** (`.kode`) | Dipakai pada SKU di tabel, detail, hasil pencarian Kasir; nomor PO dan transaksi | normal |
| **Tabel** | Header menempel saat digulir, kolom angka rata kanan, baris di-hover, aksi per baris di kolom paling kanan, maksimal dua aksi terlihat | memuat, kosong, galat, ada data |
| **Badge status** | Ikon + teks + warna (tabel §8). Tidak pernah hanya warna | per status |
| **Pencarian** | Ikon cari, kolom isian, tombol hapus teks. Di Kasir: hasil muncul saat mengetik dengan jeda 200 ms, baris pertama tersorot, Enter menambahkan | kosong, mengetik, ada hasil, tak ada hasil |
| **Pengatur jumlah** | Tombol minus dan plus (area sentuh ≥ 44 px) dengan angka yang bisa diketik | normal, batas stok tercapai |
| **Tampilan uang** | `Rp 1.250.000`, spasi tak terputus setelah "Rp", rata kanan di tabel | |
| **Dialog konfirmasi** | Judul berupa pertanyaan, satu kalimat dampak, tombol bahaya dan batal. Fokus awal di tombol **Batal** | terbuka, memproses |
| **Pesan inline** (`.alert`) | Ikon + teks pada latar tint, tanpa garis warna di sisi | ok, peringatan, galat |
| **Toast** | Hanya untuk konfirmasi singkat setelah aksi ("Barang disimpan"), tertutup sendiri 4 detik, tidak untuk galat penting | |
| **Keadaan kosong** | Satu kalimat yang menjelaskan *kenapa kosong* dan satu tombol langkah berikutnya | |
| **Memuat** | Kerangka baris tabel (*skeleton*), bukan roda putar untuk tabel; roda kecil di tombol saat memproses | |
| **Paginasi** | 20 baris per halaman, tombol Sebelumnya dan Berikutnya, "Menampilkan 21–40 dari 132" | |
| **Tombol tema** | Satu tombol ikon di top bar (bulan atau matahari). Label aksi "Mode gelap" atau "Mode terang" tetap ada untuk pembaca layar | |

---

## 8. Pemetaan status ke badge

| Konteks | Status | Label | Kelas | Ikon Lucide |
|---|---|---|---|---|
| Stok | Aman | Aman | `badge-ok` | `check` |
| Stok | Menipis | Menipis | `badge-warn` | `triangle-alert` |
| Stok | Habis | Habis | `badge-bad` | `circle-x` |
| PO | Draft | Draft | `badge-draft` | `pencil` |
| PO | Dipesan | Dipesan | `badge-ordered` | `clock` |
| PO | Diterima | Diterima | `badge-ok` | `package-check` |
| PO | Dibatalkan | Dibatalkan | `badge-canceled` | `ban` |
| Transaksi | Selesai | Selesai | `badge-ok` | `check` |
| Transaksi | Void | Void | `badge-bad` | `ban` |
| Barang / supplier | Nonaktif | Nonaktif | `badge-inactive` | `eye-off` |

Peta ini sama dengan aturan bisnis BR-02 dan BR-07 dan dengan `src/lib/badges.ts`. Mengubah salah satunya berarti mengubah keduanya. Semua badge memakai border 1px; token border gelap di atas, sedangkan terang transparan.

---

## 9. Tema Terang dan Gelap

**Perilaku (FR-UI-01):** default mengikuti pengaturan perangkat; pilihan manual disimpan di `localStorage` dengan kunci `partku-theme` dan menang atas pengaturan perangkat.

**Skrip awal di `<head>`** (sebelum CSS dimuat, supaya tidak berkedip):

```html
<script>
  (function () {
    try {
      var t = localStorage.getItem('partku-theme');
      if (t === 'light' || t === 'dark') {
        document.documentElement.setAttribute('data-theme', t);
      }
    } catch (e) {}
  })();
</script>
```

**Tombol tema:**

```js
document.getElementById('theme-toggle').addEventListener('click', function () {
  var root = document.documentElement;
  var now = root.getAttribute('data-theme') ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  var next = now === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('partku-theme', next); } catch (e) {}
  // perbarui label dan ikon tombol sesuai tema berikutnya
});
```

**Aturan mode gelap**

- Jangan membalik warna otomatis. Setiap token punya nilai gelap yang dipilih dan dihitung kontrasnya.
- Warna status di mode gelap lebih terang agar terbaca di latar gelap; badge memakai pasangan bg/border/fg di atas.
- Tema Terang adalah acuan yang sudah aman; revisi 24 Des hanya mengubah token tema Gelap.
- Gambar barang adalah konten produk (bukan hiasan): tampil dengan rasio 1:1, `object-fit: cover` di thumbnail dan `contain` di detail; tanpa gambar memakai ikon `image-off`, bukan ilustrasi.
- Logo dan nota cetak tidak ikut gelap: nota selalu putih di atas kertas (`@media print`).
- Uji **setiap halaman** di kedua tema sebelum dianggap selesai (checklist `07` §10).

---

## 10. Aksesibilitas (NFR-INT-03, NFR-INT-05)

- Kontras sesuai tabel §2; tidak membedakan status hanya dengan warna.
- Semua elemen interaktif bisa dijangkau dan dioperasikan dengan keyboard; cincin fokus 2 px selalu terlihat.
- Area sentuh minimal 44 × 44 px untuk tombol di halaman Kasir.
- Setiap kolom isian punya `<label>` yang terhubung; galat dihubungkan ke kolomnya (`aria-describedby`).
- Tabel memakai `<th scope>`; ikon dekoratif diberi `aria-hidden="true"`.
- Pesan yang muncul dinamis (hasil pencarian, galat simpan) memakai `aria-live="polite"`.

---

## 11. Cara memakai `tokens.css`

1. Salin ke `public/css/tokens.css`, muat paling awal di semua layout.
2. CSS halaman memakai `var(--...)`, tidak ada nilai warna, ukuran huruf, atau spasi mentah.
3. Perlu gaya komponen baru? Tambah di berkas komponen yang memakai token, bukan di `tokens.css` (berkas itu hanya memuat nilai dan gaya dasar).
4. Memakai Bootstrap atau Tailwind? Boleh untuk grid dan utilitas, tetapi warna, huruf, dan radius tetap dari token. Jangan mengandalkan tampilan bawaan framework.
