import { test, expect, masuk, keluar, jual } from "./bantu.js";
import { sql } from "./db.js";
import type { Page } from "@playwright/test";

const nomorDariPath = async (path: string) => {
  const id = Number(path.split("/").pop());
  return (await sql<{ nomor: string }>("SELECT nomor FROM sales WHERE id=$1", [id]))[0]!.nomor;
};

/** Admin membatalkan (void) transaksi pada halaman notanya. */
async function voidTransaksi(page: Page, path: string) {
  await page.goto(path);
  await page.getByRole("button", { name: "Batalkan transaksi" }).first().click();
  await page.locator("#dialog-void").getByLabel("Alasan").fill("salah input");
  await page.locator("#dialog-void").getByRole("button", { name: "Batalkan transaksi" }).click();
  await expect(page.locator(".nota-peringatan")).toContainText("dibatalkan");
}

test("TC-REP-02 laporan penjualan tidak memuat transaksi Void; rentang kosong menampilkan keadaan kosong", async ({ page }) => {
  await masuk(page);
  const selesai = await jual(page, "FAN-12-008", 40000);
  const batal = await jual(page, "MSE-OP-009", 35000);
  const nomorSelesai = await nomorDariPath(selesai);
  const nomorVoid = await nomorDariPath(batal);

  await keluar(page);
  await masuk(page, "admin");
  await voidTransaksi(page, batal);

  await page.goto("/laporan");
  await expect(page.locator("main")).toContainText("Total Rp 40.000 dari 1 transaksi.");
  await expect(page.locator("main")).toContainText(nomorSelesai);
  await expect(page.locator("main")).not.toContainText(nomorVoid);

  await page.goto("/laporan?tab=penjualan&dari=2090-01-01&sampai=2090-01-01");
  await expect(page.locator(".empty-state")).toContainText("Tidak ada transaksi pada rentang tanggal ini.");
});

test("TC-REP-03 barang terlaris urut menurun menurut jumlah terjual", async ({ page }) => {
  await masuk(page);
  await jual(page, "FAN-12-008", 120000, 3);
  await jual(page, "MSE-OP-009", 35000);
  await jual(page, "FAN-12-008", 40000);

  await keluar(page);
  await masuk(page, "admin");
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  await page.goto(`/laporan?tab=terlaris&dari=${hariIni}&sampai=${hariIni}`);
  const baris = page.locator("tbody tr");
  await expect(baris).toHaveCount(2);
  await expect(baris.first()).toContainText("FAN-12-008");
  await expect(baris.first().locator("td").nth(2)).toHaveText("4");
  await expect(baris.nth(1)).toContainText("MSE-OP-009");
  await expect(baris.nth(1).locator("td").nth(2)).toHaveText("1");
});

test("TC-REP-04 laporan stok menipis hanya memuat barang Habis dan Menipis", async ({ page }) => {
  await masuk(page, "admin");
  await page.goto("/laporan?tab=menipis");
  const tabel = page.locator("main");
  await expect(tabel).toContainText("TPS-4G-007");
  await expect(page.locator("tr", { hasText: "CLR-TW-006" })).toContainText("Habis");
  await expect(page.locator("tr", { hasText: "TPS-4G-007" })).toContainText("Menipis");
  await expect(tabel).not.toContainText("FAN-12-008");
  await expect(tabel).not.toContainText("MSE-OP-009");
  await expect(tabel).not.toContainText("CPU-R5-001");
});

test("TC-REP-05 ekspor CSV penjualan cocok dengan layar dan hanya untuk Admin", async ({ page }) => {
  await masuk(page);
  const path = await jual(page, "FAN-12-008", 40000);
  const nomor = await nomorDariPath(path);

  // Kasir tidak boleh mengekspor.
  expect((await page.request.get("/laporan/penjualan.csv")).status()).toBe(403);

  await keluar(page);
  await masuk(page, "admin");
  await page.goto("/laporan");
  await expect(page.locator("main")).toContainText("Total Rp 40.000 dari 1 transaksi.");

  const res = await page.request.get("/laporan/penjualan.csv");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("text/csv");
  expect(res.headers()["content-disposition"]).toContain("attachment");
  const badan = await res.text();
  const baris = badan.replace(/^\uFEFF/, "").split("\r\n");
  expect(baris[0]).toBe("Nomor;Waktu;Kasir;Jumlah item;Total");
  expect(baris.length).toBeGreaterThanOrEqual(2);
  expect(baris.some((b) => b.includes(`"${nomor}"`))).toBe(true);
  expect(baris.some((b) => b.endsWith('"40000"'))).toBe(true);
});
