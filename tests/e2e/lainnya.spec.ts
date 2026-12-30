import { test, expect, masuk, keluar, jual, csrfDari } from "./bantu.js";
import { sql, stok } from "./db.js";
import type { Page } from "@playwright/test";

async function buatPO(page: Page) {
  await page.goto("/pembelian/buat");
  await page.getByLabel("Supplier").selectOption({ label: "CV Rakit Mandiri" });
  for (const [sku, nama, qty] of [["TPS-4G-007", "Thermal paste 4 g", "20"], ["CLR-TW-006", "CPU cooler tower", "4"]]) {
    await page.locator("#po-cari").fill(sku!);
    await page.locator("#po-cari").press("Enter");
    await page.getByLabel(`Jumlah ${nama}`).fill(qty!);
  }
  await expect(page.locator("#po-total")).toHaveText(/1\.140\.000/);
  await page.getByRole("button", { name: "Simpan draft" }).click();
  await expect(page).toHaveURL(/\/pembelian\/\d+$/);
  return new URL(page.url()).pathname;
}

test("TC-PUR-01 TC-PUR-02 TC-PUR-04 TC-PUR-05 buat, pesan, terima sekali", async ({ page }) => {
  await masuk(page, "admin");
  const po = await buatPO(page);
  await expect(page.locator(".judul-detail")).toContainText(/PO-\d{8}-0001/);
  await expect(page.locator(".judul-detail")).toContainText("Draft");
  await page.getByRole("button", { name: "Pesan ke supplier" }).click();
  await page.getByRole("button", { name: "Terima barang" }).click();
  await page.locator("#dialog-terima").getByRole("button", { name: "Terima barang" }).click();
  await expect(page.getByText("PO diterima. Stok 2 barang diperbarui.")).toBeVisible();
  expect(await stok("TPS-4G-007")).toBe(23);
  expect(await stok("CLR-TW-006")).toBe(4);
  // Kirim ulang langsung: harus ditolak.
  const csrf = await csrfDari(page);
  await page.request.post(`${po}/terima`, { form: { _csrf: csrf } });
  expect(await stok("TPS-4G-007")).toBe(23);
});

test("TC-PUR-06 [sebagian] batalkan PO tidak mengubah stok", async ({ page }) => {
  await masuk(page, "admin");
  await buatPO(page);
  await page.getByRole("button", { name: "Batalkan PO" }).click();
  const d = page.locator("#dialog-batal");
  await d.getByLabel("Alasan").fill("salah supplier");
  await d.getByRole("button", { name: "Batalkan PO" }).click();
  await expect(page.locator(".judul-detail")).toContainText("Dibatalkan");
  expect(await stok("TPS-4G-007")).toBe(3);
});

test("TC-REP-01 [sebagian] Dashboard menghitung transaksi hari ini", async ({ page }) => {
  await masuk(page, "admin");
  await jual(page, "FAN-12-008", 40000);
  await jual(page, "MSE-OP-009", 35000);
  await page.goto("/dashboard");
  await expect(page.locator("main")).toContainText("2 transaksi");
  await expect(page.locator("main")).toContainText(/75\.000/);
  await expect(page.locator("main")).toContainText("Thermal paste 4 g");
  await expect(page.locator("main")).toContainText("CPU cooler tower");
});

test("TC-UI-01 tema Gelap bertahan setelah muat ulang dan login ulang", async ({ page }) => {
  await masuk(page, "admin");
  await page.locator("#theme-toggle").click();
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await keluar(page);
  await expect(html).toHaveAttribute("data-theme", "dark");
});

test("TC-UI-02 tema mengikuti perangkat", async ({ page }) => {
  for (const [skema, warna] of [["dark", "rgb(0, 0, 0)"], ["light", "rgb(255, 255, 255)"]] as const) {
    await page.emulateMedia({ colorScheme: skema });
    await page.goto("/login");
    await expect(page.locator("body")).toHaveCSS("background-color", warna);
  }
});

const HALAMAN = [
  "/dashboard", "/barang", "/barang/tambah", "/barang/1", "/kategori", "/supplier", "/pembelian",
  "/pembelian/buat", "/kasir", "/penjualan", "/penjualan/1", "/laporan", "/pengguna",
];

test("TC-NFR-03 [sebagian] tidak ada gulir ke samping di 4 lebar", async ({ page }) => {
  test.setTimeout(120_000);
  await masuk(page, "admin");
  await jual(page, "FAN-12-008", 40000);
  for (const lebar of [360, 768, 1366, 1920]) {
    await page.setViewportSize({ width: lebar, height: 800 });
    for (const url of process.env.E2E_HALAMAN?.split(",") ?? HALAMAN) {
      const res = await page.goto(url);
      expect.soft(res!.status(), url).toBeLessThan(400);
      const lebih = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect.soft(lebih, `${url} di ${lebar}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("TC-NFR-05 hash password, CSRF, XSS, injeksi, dan peran", async ({ page }) => {
  const [u] = await sql(`SELECT "passwordHash" h FROM users WHERE username='admin'`);
  expect(u.h).toMatch(/^\$2[aby]\$/);
  await masuk(page);
  expect((await page.request.post("/kasir", { form: {} })).status()).toBe(403);

  await sql("UPDATE products SET nama=$1 WHERE sku='FAN-12-008'", ["<script>alert(1)</script>"]);
  let dialog = false;
  page.on("dialog", (d) => { dialog = true; void d.dismiss(); });
  await page.goto("/kasir");
  await page.locator("#kasir-cari").fill("FAN-12-008");
  await expect(page.locator("#kasir-hasil")).toContainText("<script>alert(1)</script>");
  expect(dialog).toBe(false);
  const inj = await page.request.get("/kasir/cari?q=" + encodeURIComponent("' OR 1=1 --"));
  expect((await inj.json()).hasil).toEqual([]);

  const res = await page.request.post("/pengguna", { form: { _csrf: await csrfDari(page) } });
  expect(res.status()).toBe(403);
});
