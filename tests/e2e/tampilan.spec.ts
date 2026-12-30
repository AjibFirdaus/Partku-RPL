import { test, expect, masuk, keluar, jual } from "./bantu.js";
import { sql, stok } from "./db.js";

const idDari = async (sku: string) =>
  (await sql<{ id: number }>("SELECT id FROM products WHERE sku=$1", [sku]))[0]!.id;

test("TC-UI-03 dialog konfirmasi nonaktifkan barang dan batalkan PO: Batal tidak mengubah data", async ({ page }) => {
  await masuk(page, "admin");
  const id = await idDari("FAN-12-008");

  await page.goto(`/barang/${id}`);
  await page.getByRole("button", { name: "Nonaktifkan" }).first().click();
  await expect(page.locator("#dialog-nonaktif")).toBeVisible();
  await expect(page.locator("#dialog-nonaktif button").first()).toBeFocused();
  await page.locator("#dialog-nonaktif [data-dialog-tutup]").click();
  await expect(page.locator("#dialog-nonaktif")).toBeHidden();
  expect((await sql<{ aktif: boolean }>("SELECT aktif FROM products WHERE id=$1", [id]))[0]!.aktif).toBe(true);

  await page.goto("/pembelian/buat");
  await page.getByLabel("Supplier").selectOption({ label: "CV Rakit Mandiri" });
  await page.locator("#po-cari").fill("TPS-4G-007");
  await page.locator("#po-cari").press("Enter");
  await page.getByLabel("Jumlah Thermal paste 4 g").fill("1");
  await page.getByRole("button", { name: "Simpan draft" }).click();
  await expect(page).toHaveURL(/\/pembelian\/\d+$/);
  const poId = Number(page.url().split("/").pop());

  await page.getByRole("button", { name: "Batalkan PO" }).click();
  await expect(page.locator("#dialog-batal")).toBeVisible();
  await expect(page.locator("#dialog-batal button").first()).toBeFocused();
  await page.locator("#dialog-batal [data-dialog-tutup]").click();
  await expect(page.locator("#dialog-batal")).toBeHidden();
  expect((await sql<{ status: string }>("SELECT status FROM purchase_orders WHERE id=$1", [poId]))[0]!.status).toBe("draft");
});

test("TC-UI-03 dialog konfirmasi void dan penyesuaian stok: Batal tidak mengubah data", async ({ page }) => {
  await masuk(page);
  const nota = await jual(page, "FAN-12-008", 40000);
  const saleId = Number(nota.split("/").pop());

  await keluar(page);
  await masuk(page, "admin");
  await page.goto(nota);
  await page.getByRole("button", { name: "Batalkan transaksi" }).first().click();
  await expect(page.locator("#dialog-void")).toBeVisible();
  await expect(page.locator("#dialog-void button").first()).toBeFocused();
  await page.locator("#dialog-void [data-dialog-tutup]").click();
  await expect(page.locator("#dialog-void")).toBeHidden();
  expect((await sql<{ status: string }>("SELECT status FROM sales WHERE id=$1", [saleId]))[0]!.status).toBe("selesai");

  const id = await idDari("FAN-12-008");
  await page.goto(`/barang/${id}`);
  await page.getByRole("button", { name: "Sesuaikan stok" }).first().click();
  const d = page.locator("#dialog-sesuaikan");
  await expect(d).toBeVisible();
  await d.locator("#sesuai-stokBaru").fill("20");
  await d.locator("#sesuai-alasan").fill("cek fisik");
  await d.locator("[data-lanjut]").click();
  await expect(d.locator("[data-langkah='konfirmasi']")).toBeVisible();
  // Kembali dari konfirmasi ke isian, lalu Batal: stok tidak berubah.
  await d.locator("[data-kembali]").click();
  await expect(d.locator("[data-langkah='isi']")).toBeVisible();
  await d.locator("[data-dialog-tutup]").click();
  await expect(d).toBeHidden();
  expect(await stok("FAN-12-008")).toBe(23);
});

test("TC-UI-04 [sebagian] keadaan kosong dan galat tampil dengan teks langkah berikutnya", async ({ page }) => {
  await masuk(page, "admin");

  await page.goto("/barang?q=zzztdkunder99");
  await expect(page.locator(".empty-state")).toContainText("tidak ditemukan");

  await page.goto("/pembelian?supplier=999999");
  await expect(page.locator(".empty-state")).toContainText("Tidak ada PO yang cocok dengan filter ini.");

  await page.goto("/laporan?tab=penjualan&dari=2090-01-01&sampai=2090-01-01");
  await expect(page.locator(".empty-state")).toContainText("Tidak ada transaksi pada rentang tanggal ini.");

  await page.goto("/kasir");
  await page.locator("#kasir-cari").fill("zzztdkunder99");
  await page.locator("#kasir-cari").press("Enter");
  await expect(page.locator("main")).toContainText("tidak ditemukan");

  const tidakAda = await page.goto("/halaman-pasti-tidak-ada");
  expect(tidakAda!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();

  const barangHilang = await page.goto("/barang/99999");
  expect(barangHilang!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
});

test("TC-UI-05 tema Gelap memakai palet yang ditentukan di halaman komponen, P03, P04, P05, P12", async ({ page }) => {
  await masuk(page, "admin");
  await page.locator("#theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  for (const url of ["/dev/komponen", "/barang", "/barang/tambah", "/barang/1", "/kasir"]) {
    await page.goto(url);
    await expect(page.locator("body"), url).toHaveCSS("background-color", "rgb(0, 0, 0)");
    await expect(page.locator(".sidebar"), url).toHaveCSS("background-color", "rgb(10, 10, 10)");
  }

  await page.goto("/barang");
  await expect(page.locator("thead th").first()).toHaveCSS("background-color", "rgb(10, 10, 10)");
  await expect(page.locator(".table-wrap").first()).toHaveCSS("border-top-color", "rgb(26, 26, 26)");
  await expect(page.locator("#form-cari input[name='q']")).toHaveCSS("border-top-color", "rgb(38, 38, 38)");

  const tombolCari = page.getByRole("button", { name: "Cari", exact: true });
  await tombolCari.hover();
  await expect(tombolCari).toHaveCSS("background-color", "rgb(15, 15, 15)");

  const badge = page.locator(".badge").first();
  await expect(badge.locator("svg")).toHaveCount(1);
  await expect(badge).toContainText(/Aman|Menipis|Habis/);

  // Terang kembali seperti semula.
  await page.locator("#theme-toggle").click();
  await page.goto("/barang");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("TC-NFR-04 kontras teks di kedua tema minimal 4,5:1 dan status memakai ikon plus teks", async ({ page }) => {
  const rasio = () =>
    page.evaluate(() => {
      const g = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
      const lum = (hex: string) => {
        const c = [1, 3, 5]
          .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
          .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
        return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
      };
      const r = (a: string, b: string) => {
        const x = lum(a);
        const y = lum(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
      };
      return {
        teks: r(g("--text"), g("--bg-canvas")),
        muted: r(g("--text-muted"), g("--bg-canvas")),
        mutedHeader: r(g("--text-muted"), g("--bg-table-header")),
      };
    });

  await masuk(page, "admin");
  const terang = await rasio();
  expect(terang.teks, `kontras terang teks ${terang.teks}`).toBeGreaterThanOrEqual(4.5);
  expect(terang.muted, `kontras terang muted ${terang.muted}`).toBeGreaterThanOrEqual(4.5);
  expect(terang.mutedHeader, `kontras terang mutedHeader ${terang.mutedHeader}`).toBeGreaterThanOrEqual(4.5);

  await page.locator("#theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const gelap = await rasio();
  expect(gelap.teks, `kontras gelap teks ${gelap.teks}`).toBeGreaterThanOrEqual(4.5);
  expect(gelap.muted, `kontras gelap muted ${gelap.muted}`).toBeGreaterThanOrEqual(4.5);
  expect(gelap.mutedHeader, `kontras gelap mutedHeader ${gelap.mutedHeader}`).toBeGreaterThanOrEqual(4.5);

  await page.goto("/barang");
  const badge = page.locator(".badge").first();
  await expect(badge.locator("svg")).toHaveCount(1);
  await expect(badge).toContainText(/\S/);
});
