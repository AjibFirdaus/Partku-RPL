import { test, expect, masuk, keluar, jual, csrfDari } from "./bantu.js";
import { sql, stok } from "./db.js";
import type { Page } from "@playwright/test";

const idDari = async (sku: string) =>
  (await sql<{ id: number }>("SELECT id FROM products WHERE sku=$1", [sku]))[0]!.id;

interface IsiForm {
  sku: string;
  nama: string;
  kategori?: string;
  hargaBeli?: string;
  hargaJual?: string;
  stokAwal?: string;
  stokMinimum?: string;
  garansiBulan?: string;
}

async function isiFormBarang(page: Page, f: IsiForm) {
  await page.getByLabel("SKU", { exact: true }).fill(f.sku);
  await page.getByLabel("Nama barang", { exact: true }).fill(f.nama);
  await page.getByLabel("Kategori", { exact: true }).selectOption({ label: f.kategori ?? "Pendingin" });
  await page.getByLabel("Merek", { exact: true }).fill("Uji");
  await page.getByLabel("Harga beli (Rp)", { exact: true }).fill(f.hargaBeli ?? "10000");
  await page.getByLabel("Harga jual (Rp)", { exact: true }).fill(f.hargaJual ?? "15000");
  if (f.stokAwal !== undefined) await page.getByLabel("Stok awal", { exact: true }).fill(f.stokAwal);
  await page.getByLabel("Stok minimum", { exact: true }).fill(f.stokMinimum ?? "2");
  await page.getByLabel("Masa garansi (bulan)", { exact: true }).fill(f.garansiBulan ?? "0");
}

async function sesuaikanStok(page: Page, id: number, stokBaru: number | string, alasan: string) {
  await page.goto(`/barang/${id}`);
  await page.getByRole("button", { name: "Sesuaikan stok" }).first().click();
  const d = page.locator("#dialog-sesuaikan");
  await d.locator("#sesuai-stokBaru").fill(String(stokBaru));
  await d.locator("#sesuai-alasan").fill(alasan);
  await d.locator("[data-lanjut]").click();
  await d.getByRole("button", { name: "Lanjutkan" }).click();
  await expect(page).toHaveURL(new RegExp(`/barang/${id}$`));
}

async function badgeStok(page: Page) {
  return page.locator(".judul-detail .badge").first();
}

test("TC-INV-01 tambah barang valid stok awal 10", async ({ page }) => {
  await masuk(page, "admin");
  await page.goto("/barang/tambah");
  await isiFormBarang(page, { sku: "UJI-0001", nama: "Barang Uji Satu", stokAwal: "10" });
  await page.getByRole("button", { name: "Simpan barang" }).click();
  await expect(page).toHaveURL(/\/barang$/);
  await expect(page.locator("#hasil")).toContainText("UJI-0001");
  await page.getByRole("link", { name: "Lihat Barang Uji Satu" }).click();
  await expect(page.locator(".ringkasan")).toContainText("10 pcs");
  const m = await sql<{ perubahan: number }>(
    "SELECT perubahan FROM stock_movements WHERE jenis='stok_awal' AND \"productId\"=(SELECT id FROM products WHERE sku='UJI-0001')",
  );
  expect(m.map((x) => x.perubahan)).toEqual([10]);
});

test("TC-INV-02 SKU huruf kecil yang sudah ada ditolak, isian tidak hilang", async ({ page }) => {
  await masuk(page, "admin");
  await page.goto("/barang/tambah");
  await isiFormBarang(page, { sku: "fan-12-008", nama: "Barang Duplikat", stokAwal: "1" });
  await page.getByRole("button", { name: "Simpan barang" }).click();
  // Galat validasi me-render ulang formulir di URL POST /barang (tanpa redirect).
  await expect(page.getByRole("heading", { name: "Tambah barang" })).toBeVisible();
  await expect(page.locator("#e-f-sku")).not.toBeEmpty();
  await expect(page.getByLabel("Nama barang", { exact: true })).toHaveValue("Barang Duplikat");
  expect(await sql("SELECT id FROM products WHERE sku='FAN-12-008'")).toHaveLength(1);
});

test("TC-INV-03 harga dan angka tidak sah ditolak per kolom", async ({ page }) => {
  await masuk(page, "admin");
  await page.goto("/barang/tambah");
  await isiFormBarang(page, {
    sku: "UJI-0003", nama: "Barang Uji Tiga", hargaBeli: "-100", hargaJual: "", stokAwal: "5", stokMinimum: "2,5", garansiBulan: "-1",
  });
  await page.getByRole("button", { name: "Simpan barang" }).click();
  await expect(page.getByRole("heading", { name: "Tambah barang" })).toBeVisible();
  for (const id of ["#e-f-hargaJual", "#e-f-hargaBeli", "#e-f-stokMinimum", "#e-f-garansiBulan"]) {
    await expect(page.locator(id)).toBeVisible();
    expect(await page.locator(id).textContent()).toMatch(/\S/);
  }
  expect(await sql("SELECT id FROM products WHERE sku='UJI-0003'")).toHaveLength(0);
});

test("TC-INV-04 ubah nama dan harga tidak mengubah stok dan mutasi", async ({ page }) => {
  await masuk(page, "admin");
  const id = await idDari("FAN-12-008");
  const mutasiSebelum = (await sql("SELECT id FROM stock_movements WHERE \"productId\"=$1", [id])).length;
  await page.goto(`/barang/${id}/ubah`);
  await page.getByLabel("Nama barang", { exact: true }).fill("Fan casing 12 cm Revisi");
  await page.getByLabel("Harga jual (Rp)", { exact: true }).fill("45000");
  await page.getByRole("button", { name: "Simpan barang" }).click();
  await expect(page).toHaveURL(/\/barang$/);
  await expect(page.locator("#hasil")).toContainText("Fan casing 12 cm Revisi");
  await expect(page.locator("#hasil")).toContainText("45.000");
  expect(await stok("FAN-12-008")).toBe(24);
  expect(await sql("SELECT id FROM stock_movements WHERE \"productId\"=$1", [id])).toHaveLength(mutasiSebelum);
});

test("TC-INV-05 nonaktifkan barang: hilang dari Kasir dan form PO", async ({ page }) => {
  await masuk(page, "admin");
  const id = await idDari("MSE-OP-009");
  await page.goto(`/barang/${id}`);
  await page.getByRole("button", { name: "Nonaktifkan" }).first().click();
  await page.locator("#dialog-nonaktif").getByRole("button", { name: "Nonaktifkan" }).click();
  await expect(page.locator(".judul-detail")).toContainText("Nonaktif");

  await keluar(page);
  await masuk(page);
  await page.goto("/kasir");
  await page.locator("#kasir-cari").fill("MSE-OP-009");
  await page.locator("#kasir-cari").press("Enter");
  await expect(page.locator("main")).toContainText("Barang untuk 'MSE-OP-009' tidak ditemukan");

  await keluar(page);
  await masuk(page, "admin");
  await page.goto("/pembelian/buat");
  await page.locator("#po-cari").fill("MSE-OP-009");
  await page.locator("#po-cari").press("Enter");
  await expect(page.locator("#po-baris")).not.toContainText("MSE-OP-009");
});

test("TC-INV-06 barang tidak bisa dihapus (UI maupun permintaan langsung)", async ({ page }) => {
  await masuk(page, "admin");
  const id = await idDari("FAN-12-008");
  await page.goto(`/barang/${id}`);
  await expect(page.getByRole("button", { name: /hapus/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /hapus/i })).toHaveCount(0);
  // DELETE tanpa rute: ditolak (403 dari CSRF bila tanpa token, 404 bila dengan token); yang penting tidak terhapus.
  const hapusLangsung = await page.request.delete(`/barang/${id}`, { form: { _csrf: await csrfDari(page) } });
  expect(hapusLangsung.status()).toBeGreaterThanOrEqual(400);
  expect((await page.request.post(`/barang/${id}/hapus`, { form: { _csrf: await csrfDari(page) } })).status()).toBe(404);
  expect(await idDari("FAN-12-008")).toBe(id);
});

test("TC-INV-07 pencarian dan filter daftar barang", async ({ page }) => {
  await masuk(page, "admin");
  const cari = async (q: string) => {
    await page.goto(`/barang?q=${encodeURIComponent(q)}`);
    return page.locator("#hasil");
  };
  await expect(await cari("am4")).toContainText("CPU-R5-001");
  await expect(await cari("AM4")).toContainText("CPU-R5-001");
  await expect(await cari("kingston")).toContainText("RAM-D4-003");
  await expect(await cari("kingston")).not.toContainText("FAN-12-008");
  await expect(await cari("tps-4")).toContainText("TPS-4G-007");
  await expect(await cari("ssd")).toContainText("SSD-NV-004");
  const duaKata = await cari("ryzen am4");
  await expect(duaKata).toContainText("CPU-R5-001");
  await expect(duaKata).not.toContainText("MBD-B550-002");
  await expect(await cari("%")).toContainText("tidak ditemukan");
  await expect(await cari("_")).toContainText("tidak ditemukan");

  const pendingin = (await sql<{ id: number }>("SELECT id FROM categories WHERE nama='Pendingin'"))[0]!.id;
  await page.goto(`/barang?kategori=${pendingin}`);
  await expect(page.locator("#hasil")).toContainText("FAN-12-008");
  await expect(page.locator("#hasil")).not.toContainText("CPU-R5-001");

  await page.goto("/barang?status=menipis");
  await expect(page.locator("#hasil")).toContainText("TPS-4G-007");
  await expect(page.locator("#hasil")).not.toContainText("FAN-12-008");
  await expect(page.locator("#hasil")).not.toContainText("CLR-TW-006");
});

test("TC-INV-08 status stok pada batas: 9 aman, 8 menipis, 1 menipis, 0 habis (min 8)", async ({ page }) => {
  await masuk(page, "admin");
  const id = await idDari("FAN-12-008");
  await page.goto(`/barang/${id}/ubah`);
  await page.getByLabel("Stok minimum", { exact: true }).fill("8");
  await page.getByRole("button", { name: "Simpan barang" }).click();
  await expect(page).toHaveURL(/\/barang$/);

  for (const [stokBaru, label] of [[9, "Aman"], [8, "Menipis"], [1, "Menipis"], [0, "Habis"]] as const) {
    await sesuaikanStok(page, id, stokBaru, "uji batas stok");
    await expect(await badgeStok(page)).toHaveText(label);
  }
});

test("TC-INV-09 sesuaikan stok FAN 24 ke 22 dengan alasan", async ({ page }) => {
  await masuk(page, "admin");
  const id = await idDari("FAN-12-008");
  await sesuaikanStok(page, id, 22, "rusak saat bongkar");
  expect(await stok("FAN-12-008")).toBe(22);
  const m = await sql<{ perubahan: number; catatan: string }>(
    "SELECT perubahan, catatan FROM stock_movements WHERE jenis='penyesuaian' AND \"productId\"=$1",
    [id],
  );
  expect(m).toHaveLength(1);
  expect(m[0]!.perubahan).toBe(-2);
  expect(m[0]!.catatan).toContain("rusak");
});

test("TC-INV-10 penyesuaian tanpa alasan dan ke -1 ditolak", async ({ page }) => {
  await masuk(page, "admin");
  const id = await idDari("FAN-12-008");
  await page.goto(`/barang/${id}`);
  await page.getByRole("button", { name: "Sesuaikan stok" }).first().click();
  const d = page.locator("#dialog-sesuaikan");
  await d.locator("#sesuai-stokBaru").fill("20");
  await d.locator("[data-lanjut]").click();
  await expect(page.locator("#dialog-sesuaikan")).toBeVisible();
  await expect(page.locator("#e-sesuai-alasan")).toContainText("Alasan wajib diisi");

  await page.locator("#sesuai-alasan").fill("rusak");
  await page.locator("#sesuai-stokBaru").fill("-1");
  await page.locator("[data-lanjut]").click();
  await expect(page.locator("#e-sesuai-stokBaru")).toContainText("bilangan bulat");
  expect(await stok("FAN-12-008")).toBe(24);
});

test("TC-INV-11 kategori terpakai tidak bisa dihapus, kategori kosong bisa", async ({ page }) => {
  await masuk(page, "admin");
  await page.goto("/kategori");
  const barisPendingin = page.locator("tr", { hasText: "Pendingin" });
  await expect(page.getByRole("button", { name: "Hapus kategori Pendingin (tidak tersedia)" })).toBeDisabled();
  await expect(barisPendingin).toContainText("Dipakai 3 barang");

  await page.getByRole("button", { name: "Tambah kategori" }).first().click();
  await page.locator("#tambah-nama").fill("Uji Kosong");
  await page.locator("#dialog-tambah").getByRole("button", { name: "Simpan kategori" }).click();
  await expect(page.locator("tr", { hasText: "Uji Kosong" })).toBeVisible();

  await page.getByRole("button", { name: "Hapus kategori Uji Kosong" }).click();
  await page.locator("#dialog-hapus").getByRole("button", { name: "Hapus kategori" }).click();
  await expect(page.locator("tr", { hasText: "Uji Kosong" })).toHaveCount(0);
  await expect(page.locator("tr", { hasText: "Pendingin" })).toBeVisible();
});

test("TC-INV-12 riwayat mutasi setelah penjualan, penyesuaian, dan penerimaan PO", async ({ page }) => {
  await masuk(page);
  await jual(page, "FAN-12-008", 100000, 2);
  expect(await stok("FAN-12-008")).toBe(22);

  await keluar(page);
  await masuk(page, "admin");
  const id = await idDari("FAN-12-008");
  await sesuaikanStok(page, id, 20, "cek fisik");

  await page.goto("/pembelian/buat");
  await page.getByLabel("Supplier").selectOption({ label: "CV Rakit Mandiri" });
  await page.locator("#po-cari").fill("FAN-12-008");
  await page.locator("#po-cari").press("Enter");
  await page.getByLabel("Jumlah Fan casing 12 cm").fill("5");
  await page.getByRole("button", { name: "Simpan draft" }).click();
  await expect(page).toHaveURL(/\/pembelian\/\d+$/);
  await page.getByRole("button", { name: "Pesan ke supplier" }).click();
  await page.getByRole("button", { name: "Terima barang" }).first().click();
  await page.locator("#dialog-terima").getByRole("button", { name: "Terima barang" }).click();
  await expect(page.getByText("PO diterima.")).toBeVisible();
  expect(await stok("FAN-12-008")).toBe(25);

  await page.goto(`/barang/${id}`);
  const riwayat = page.locator("section", { hasText: "Riwayat mutasi stok" }).locator("tbody tr");
  await expect(riwayat.first()).toContainText("Pembelian");
  await expect(riwayat.first()).toContainText("25");
  await expect(page.locator("section", { hasText: "Riwayat mutasi stok" })).toContainText("Penjualan");
  await expect(page.locator("section", { hasText: "Riwayat mutasi stok" })).toContainText("Penyesuaian");
});

test("TC-INV-13 penyesuaian ditolak bila stok berubah sejak halaman dibuka", async ({ browser }) => {
  const konteks = await browser.newContext();
  const kasir = await konteks.newPage();
  try {
    const konteksAdmin = await browser.newContext();
    const admin = await konteksAdmin.newPage();
    await masuk(admin, "admin");
    const id = await idDari("FAN-12-008");
    await admin.goto(`/barang/${id}`);
    await admin.getByRole("button", { name: "Sesuaikan stok" }).first().click();

    await masuk(kasir);
    await jual(kasir, "FAN-12-008", 160000, 4);
    expect(await stok("FAN-12-008")).toBe(20);

    const d = admin.locator("#dialog-sesuaikan");
    await d.locator("#sesuai-stokBaru").fill("22");
    await d.locator("#sesuai-alasan").fill("hasil hitung");
    await d.locator("[data-lanjut]").click();
    await d.getByRole("button", { name: "Lanjutkan" }).click();
    await expect(admin.locator("#dialog-sesuaikan")).toContainText(
      "Stok barang berubah menjadi 20 sejak halaman dibuka",
    );
    expect(await stok("FAN-12-008")).toBe(20);
    expect(
      await sql("SELECT id FROM stock_movements WHERE jenis='penyesuaian' AND \"productId\"=$1", [id]),
    ).toHaveLength(0);
    await konteksAdmin.close();
  } finally {
    await konteks.close();
  }
});

test("TC-INV-14 kasir tidak melihat harga beli dan tidak bisa mengubah barang", async ({ page }) => {
  await sql("UPDATE products SET \"hargaBeli\"=123456 WHERE sku='FAN-12-008'");
  await masuk(page);
  const id = await idDari("FAN-12-008");

  await page.goto("/barang");
  await expect(page.locator("main")).not.toContainText("Harga beli");
  await expect(page.locator("main")).not.toContainText("123.456");

  await page.goto(`/barang/${id}`);
  await expect(page.locator("main")).not.toContainText("123.456");
  await expect(page.getByRole("link", { name: "Ubah" })).toHaveCount(0);

  for (const url of ["/barang/tambah", `/barang/${id}/ubah`, "/kategori"]) {
    const res = await page.goto(url);
    expect(res!.status(), url).toBe(403);
  }

  const kategoriId = (await sql<{ id: number }>("SELECT id FROM categories WHERE nama='Pendingin'"))[0]!.id;
  const res = await page.request.post("/barang", {
    form: {
      _csrf: await csrfDari(page), sku: "UJI-INV14", nama: "Coba Kasir", categoryId: String(kategoriId),
      merek: "Uji", hargaBeli: "1000", hargaJual: "2000", stokAwal: "1", stokMinimum: "0", garansiBulan: "0",
    },
  });
  expect(res.status()).toBe(403);
  expect(await sql("SELECT id FROM products WHERE sku='UJI-INV14'")).toHaveLength(0);
});

const PNG_TRANSPARAN = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  "base64",
);
const PNG_MERAH = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwA2KsARAAkCfQAAAABJRU5ErkJggg==",
  "base64",
);
const JPG_KECIL = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 7)]);

test("TC-INV-15 gambar barang: tambah, ganti, tanpa berkas, hapus, terlalu besar, tanpa CSRF", async ({ page }) => {
  await masuk(page, "admin");
  const gambarDari = async (sku: string) =>
    (await sql<{ gambar: string | null }>("SELECT gambar FROM products WHERE sku=$1", [sku]))[0]?.gambar ?? null;

  const kategoriId = (await sql<{ id: number }>("SELECT id FROM categories WHERE nama='Pendingin'"))[0]!.id;
  const formTanpaCsrf = (sku: string) => ({
    sku, nama: "Tanpa CSRF", categoryId: String(kategoriId), merek: "Uji",
    hargaBeli: "1000", hargaJual: "2000", stokAwal: "1", stokMinimum: "0", garansiBulan: "0",
  });

  // Tambah dengan JPG
  await page.goto("/barang/tambah");
  await isiFormBarang(page, { sku: "UJI-IMG1", nama: "Barang Bergambar", stokAwal: "5" });
  await page.locator("#f-gambar").setInputFiles({ name: "fan.jpg", mimeType: "image/jpeg", buffer: JPG_KECIL });
  await page.getByRole("button", { name: "Simpan barang" }).click();
  await expect(page).toHaveURL(/\/barang$/);
  const jpg = await gambarDari("UJI-IMG1");
  expect(jpg).toMatch(/^\/uploads\/products\/.+\.jpg$/);
  expect((await page.request.get(jpg!)).status()).toBe(200);
  const id = await idDari("UJI-IMG1");

  // Ganti dengan PNG: berkas lama terhapus
  await page.goto(`/barang/${id}/ubah`);
  await page.locator("#f-gambar").setInputFiles({ name: "baru.png", mimeType: "image/png", buffer: PNG_MERAH });
  await page.getByRole("button", { name: "Simpan barang" }).click();
  await expect(page).toHaveURL(/\/barang$/);
  const png = await gambarDari("UJI-IMG1");
  expect(png).toMatch(/^\/uploads\/products\/.+\.png$/);
  expect(png).not.toBe(jpg);
  expect((await page.request.get(jpg!)).status()).toBe(404);

  // Simpan tanpa berkas: gambar dipertahankan
  await page.goto(`/barang/${id}/ubah`);
  await page.getByLabel("Nama barang", { exact: true }).fill("Barang Bergambar Revisi");
  await page.getByRole("button", { name: "Simpan barang" }).click();
  await expect(page).toHaveURL(/\/barang$/);
  expect(await gambarDari("UJI-IMG1")).toBe(png);

  // Centang hapus
  await page.goto(`/barang/${id}/ubah`);
  await page.getByLabel("Hapus gambar saat menyimpan").check();
  await page.getByRole("button", { name: "Simpan barang" }).click();
  await expect(page).toHaveURL(/\/barang$/);
  expect(await gambarDari("UJI-IMG1")).toBeNull();

  // Berkas > 2 MB: JS klien memberi peringatan dan mengosongkan pilihan (tidak memblokir submit),
  // sedangkan penolakan keras 400 terjadi di server bila berkas tetap dikirim (jalur API di bawah).
  const besar = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2 * 1024 * 1024 + 1, 3)]);
  await page.goto("/barang/tambah");
  await isiFormBarang(page, { sku: "UJI-IMG2", nama: "Terlalu Besar", stokAwal: "1" });
  await page.locator("#f-gambar").setInputFiles({ name: "besar.jpg", mimeType: "image/jpeg", buffer: besar });
  await expect(page.locator("[data-gambar-info]")).toBeVisible();
  await expect(page.locator("[data-gambar-info]")).toContainText("Ukuran gambar maksimal 2 MB");

  const resBesar = await page.request.post("/barang", {
    multipart: {
      ...formTanpaCsrf("UJI-IMG2"), _csrf: await csrfDari(page),
      gambar: { name: "besar.jpg", mimeType: "image/jpeg", buffer: besar },
    },
  });
  expect(resBesar.status()).toBe(400);
  expect(await resBesar.text()).toContain("Ukuran gambar maksimal 2 MB");
  expect(await sql("SELECT id FROM products WHERE sku='UJI-IMG2'")).toHaveLength(0);

  // Multipart tanpa CSRF ditolak server
  const res = await page.request.post("/barang", {
    multipart: { ...formTanpaCsrf("UJI-IMG3"), gambar: { name: "x.jpg", mimeType: "image/jpeg", buffer: JPG_KECIL } },
  });
  expect(res.status()).toBe(403);
  expect(await sql("SELECT id FROM products WHERE sku='UJI-IMG3'")).toHaveLength(0);

  // Gambar tampil di Kasir dan daftar (pasang lagi lewat formulir ubah)
  await page.goto(`/barang/${id}/ubah`);
  await page.locator("#f-gambar").setInputFiles({ name: "lagi.png", mimeType: "image/png", buffer: PNG_MERAH });
  await page.getByRole("button", { name: "Simpan barang" }).click();
  await expect(page).toHaveURL(/\/barang$/);
  expect(await gambarDari("UJI-IMG1")).toMatch(/\.png$/);

  await keluar(page);
  await masuk(page);
  await page.goto("/kasir");
  await page.locator("#kasir-cari").fill("UJI-IMG1");
  // Tanpa Enter: hasil pencarian menampilkan thumbnail (Enter akan langsung memasukkan ke keranjang).
  await expect(page.locator("#kasir-hasil img")).toHaveCount(1);
  await page.goto("/barang");
  await expect(page.locator("#hasil img.thumb")).toHaveCount(1);
});
