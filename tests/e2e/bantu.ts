import { test as dasar, expect, type Page } from "@playwright/test";
import { resetData } from "./db.js";

export const test = dasar.extend<{ siap: void }>({
  // Tiap tes punya "IP" sendiri supaya pembatas login tidak saling mengganggu (app memercayai proxy loopback).
  // IP diturunkan dari testId, bukan counter modul: counter reset di tiap proses worker/file,
  // sehingga IP bisa menabrak tes lain (mis. TC-AUTH-07 yang sengaja gagal login 6x).
  extraHTTPHeaders: async ({}, use, testInfo) => {
    let h = 2166136261;
    for (const c of testInfo.testId) {
      h ^= c.codePointAt(0)!;
      h = Math.imul(h, 16777619);
    }
    const ip = `10.${(h >>> 24) & 255}.${(h >>> 16) & 255}.${((h >>> 8) % 254) + 1}`;
    await use({ "X-Forwarded-For": ip });
  },
  // Data seed dikembalikan sebelum tiap tes; galat JavaScript di halaman membuat tes gagal.
  siap: [
    async ({ page }, use) => {
      await resetData();
      const galat: string[] = [];
      page.on("pageerror", (e) => galat.push(e.message));
      await use();
      expect(galat, "galat JavaScript di halaman").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export async function isiLogin(page: Page, username: string, password: string) {
  await page.goto("/login");
  await page.locator("#username").fill(username);
  await page.locator("#password").fill(password);
  await page.locator("#tombol-masuk").click();
}

export async function masuk(page: Page, siapa: "admin" | "kasir1" | "kasir2" = "kasir1") {
  await isiLogin(page, siapa, siapa === "admin" ? "admin123" : "kasir123");
  await expect(page).not.toHaveURL(/login/);
}

export async function keluar(page: Page) {
  await page.locator(".user-menu > summary").click();
  await page.getByRole("button", { name: "Keluar" }).click();
}

/** Menambah barang ke keranjang lewat kolom cari (halaman Kasir harus sudah terbuka). */
export async function tambah(page: Page, sku: string) {
  await page.locator("#kasir-cari").fill(sku);
  await page.locator("#kasir-cari").press("Enter");
  await expect(page.locator("#kasir-item")).toContainText(sku);
}

export async function jual(page: Page, sku: string, bayar: number, qty = 1) {
  await page.goto("/kasir");
  await tambah(page, sku);
  if (qty > 1) {
    const kolom = page.locator("#kasir-item li", { hasText: sku }).locator('[data-aksi="ketik"]');
    await kolom.fill(String(qty));
    await kolom.press("Tab");
  }
  await page.locator("#kasir-bayar").fill(String(bayar));
  await page.locator("#kasir-simpan").click();
  await expect(page).toHaveURL(/\/penjualan\/\d+/);
  return new URL(page.url()).pathname;
}

export const csrfDari = (page: Page) => page.locator('input[name="_csrf"]').first().inputValue();
