import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { test, expect, masuk, tambah } from "./bantu.js";
import { sql } from "./db.js";

/** Menyisipkan 1.000 barang uji langsung ke basis data e2e (di luar seed). */
async function seedSeribuBarang() {
  const kategoriId = (await sql<{ id: number }>("SELECT id FROM categories WHERE nama='Pendingin'"))[0]!.id;
  await sql(
    `INSERT INTO products (sku, nama, merek, spesifikasi, "lokasiRak", "garansiBulan", "hargaBeli", "hargaJual", stok, "stokMinimum", "categoryId", "createdAt", "updatedAt")
     SELECT 'PERF-' || lpad(g::text, 4, '0'), 'Barang Uji ' || g, 'Uji', 'Uji', 'Z-01', 0, 1000, 10000, 10, 5, $1, now(), now()
     FROM generate_series(1, 1000) g`,
    [kategoriId],
  );
}

test("TC-NFR-01 daftar barang dengan 1.000 barang termuat median tidak lebih dari 2 detik (5 kali)", async ({ page }) => {
  test.setTimeout(120_000);
  await seedSeribuBarang();
  await masuk(page, "admin");
  await page.goto("/barang"); // pemanasan

  const waktu: number[] = [];
  for (let i = 0; i < 5; i++) {
    const t0 = Date.now();
    await page.goto("/barang");
    waktu.push(Date.now() - t0);
  }
  const median = [...waktu].sort((a, b) => a - b)[2]!;
  expect(median, `waktu muat (/barang x5): ${waktu.join(", ")} ms`).toBeLessThanOrEqual(2000);
});

test("TC-NFR-02 cari di Kasir dengan 1.000 barang <= 1 detik; simpan 10 item <= 2 detik", async ({ page }) => {
  test.setTimeout(120_000);
  await seedSeribuBarang();
  await masuk(page);
  await page.goto("/kasir");

  const t0 = Date.now();
  await page.locator("#kasir-cari").fill("Barang Uji 0500");
  await page.locator("#kasir-cari").press("Enter");
  await expect(page.locator("#kasir-item")).toContainText("PERF-0500");
  expect(Date.now() - t0, "waktu cari di Kasir").toBeLessThanOrEqual(1000);

  for (let i = 1; i <= 9; i++) {
    await tambah(page, `PERF-${String(i).padStart(4, "0")}`);
  }
  await page.locator("#kasir-bayar").fill("100000");
  const t1 = Date.now();
  await page.locator("#kasir-simpan").click();
  await expect(page).toHaveURL(/\/penjualan\/\d+/);
  expect(Date.now() - t1, "waktu simpan transaksi 10 item").toBeLessThanOrEqual(2000);
});

test("TC-NFR-10 [sebagian] cookie sesi kedaluwarsa mengikuti SESSION_TIMEOUT_MENIT (rolling)", async ({ page }) => {
  await masuk(page, "admin");
  const kuki = (await page.context().cookies()).find((c) => c.name === "partku.sid");
  expect(kuki, "cookie partku.sid harus ada").toBeDefined();
  expect(kuki!.httpOnly).toBe(true);
  const sisaDetik = kuki!.expires - Date.now() / 1000;
  // .env menetapkan 120 menit; toleransi longgar karena waktu jalan dan pembulatan cookie.
  expect(sisaDetik).toBeGreaterThan(100 * 60);
  expect(sisaDetik).toBeLessThan(130 * 60);
});

test("TC-NFR-12 tidak ada decrement stok di luar StockService (grep sesuai skenario)", async () => {
  const akar = "src";
  const hits: string[] = [];
  const jalan = (dir: string) => {
    for (const nama of readdirSync(dir)) {
      const p = join(dir, nama);
      if (statSync(p).isDirectory()) {
        if (nama !== "generated") jalan(p);
      } else if (nama.endsWith(".ts") && !p.includes("stock.service")) {
        if (/\bdecrement\b/.test(readFileSync(p, "utf8"))) hits.push(relative(akar, p));
      }
    }
  };
  jalan(akar);
  expect(hits, hits.join("\n")).toEqual([]);
});
