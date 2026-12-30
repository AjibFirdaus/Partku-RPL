import { test, expect, masuk, keluar, tambah, jual, csrfDari } from "./bantu.js";
import { sql, stok } from "./db.js";
import type { Page } from "@playwright/test";

const jumlahTransaksi = async () => Number((await sql("SELECT count(*) n FROM sales"))[0].n);
const kolomQty = (page: Page) => page.locator("#kasir-item [data-aksi='ketik']").first();
const tambahKasir2 = () =>
  sql(`INSERT INTO users (nama, username, "passwordHash", role, "updatedAt")
       SELECT 'Kasir 2', 'kasir2', "passwordHash", 'kasir', now() FROM users WHERE username='kasir1'`);

test("TC-SAL-01 jual dua fan, kembalian dan mutasi benar", async ({ page }) => {
  await masuk(page);
  await jual(page, "FAN-12-008", 100000, 2);
  await expect(page.locator(".nota")).toContainText("80.000");
  await expect(page.locator(".nota")).toContainText("20.000");
  expect(await stok("FAN-12-008")).toBe(22);
  const m = await sql("SELECT perubahan FROM stock_movements WHERE jenis='penjualan'");
  expect(m.map((x) => x.perubahan)).toEqual([-2]);
});

test("TC-SAL-02 jumlah sama dengan stok membuat barang Habis", async ({ page }) => {
  await masuk(page);
  await jual(page, "TPS-4G-007", 100000, 3);
  expect(await stok("TPS-4G-007")).toBe(0);
  await page.goto("/kasir");
  await page.locator("#kasir-cari").fill("TPS-4G-007");
  await expect(page.locator("#kasir-hasil")).toContainText("Habis");
});

test("TC-SAL-03 jumlah melebihi stok ditolak", async ({ page }) => {
  await masuk(page);
  await page.goto("/kasir");
  await tambah(page, "TPS-4G-007");
  await kolomQty(page).fill("4");
  await kolomQty(page).press("Tab");
  await expect(page.locator("#kasir-item")).toContainText("Stok tersisa 3.");
  await expect(kolomQty(page)).toHaveValue("1");
});

test("TC-SAL-04 jumlah tidak valid ditolak", async ({ page }) => {
  await masuk(page);
  await page.goto("/kasir");
  await tambah(page, "FAN-12-008");
  for (const nilai of ["0", "-1", "1,5", "abc"]) {
    await kolomQty(page).fill(nilai);
    await kolomQty(page).press("Tab");
    await expect(page.locator("#kasir-item")).toContainText("Jumlah harus berupa bilangan bulat, minimal 1.");
    await expect(kolomQty(page)).toHaveValue("1");
  }
});

test("TC-SAL-05 bayar kurang Rp 1 mengunci Simpan, uang pas berhasil", async ({ page }) => {
  await masuk(page);
  await page.goto("/kasir");
  await tambah(page, "FAN-12-008");
  await kolomQty(page).fill("2");
  await kolomQty(page).press("Tab");
  await page.locator("#kasir-bayar").fill("79999");
  await expect(page.locator("#kasir-alasan")).toHaveText(/Uang kurang Rp\s1$/);
  await expect(page.locator("#kasir-simpan")).toBeDisabled();
  await page.locator("#kasir-bayar").fill("80000");
  await expect(page.locator("#kasir-kembali")).toHaveText(/Rp\s0$/);
  await page.locator("#kasir-simpan").click();
  await expect(page).toHaveURL(/\/penjualan\/\d+/);
});

test("TC-SAL-06 dan TC-SAL-07 total dan kembalian mengikuti keranjang", async ({ page }) => {
  await masuk(page);
  await page.goto("/kasir");
  for (const sku of ["MSE-OP-009", "PAD-30-012", "FAN-12-008"]) await tambah(page, sku);
  await page.getByRole("button", { name: "Tambah jumlah Mouse optik USB" }).click();
  await expect(page.locator("#kasir-total")).toHaveText(/148\.000/);
  await page.getByRole("button", { name: /Hapus Fan casing/ }).click();
  await expect(page.locator("#kasir-total")).toHaveText(/108\.000/);
  await page.locator("#kasir-bayar").fill("120000");
  await expect(page.locator("#kasir-kembali")).toHaveText(/12\.000/);
});

test("TC-SAL-08 dan TC-SAL-17 nota lama memakai snapshot", async ({ page }) => {
  await masuk(page);
  const nota = await jual(page, "CPU-R5-001", 1550000);
  await expect(page.locator(".nota")).toContainText("Garansi 36 bulan");
  await sql(`UPDATE products SET "hargaJual"=999000, "garansiBulan"=24 WHERE sku='CPU-R5-001'`);
  await page.goto(nota);
  await expect(page.locator(".nota")).toContainText("Garansi 36 bulan");
  await expect(page.locator(".nota")).toContainText("1.550.000");
  await jual(page, "KBL-SA-011", 15000);
  await expect(page.locator(".nota")).not.toContainText("Garansi ");
});

test("TC-SAL-11 pratinjau cetak hanya berisi nota", async ({ page }) => {
  await masuk(page);
  await jual(page, "FAN-12-008", 40000);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".nota")).toBeVisible();
  for (const s of [".sidebar", ".topbar", ".page-header"]) await expect(page.locator(s)).toBeHidden();
});

test("TC-SAL-12 Kasir hanya melihat transaksinya sendiri", async ({ page }) => {
  await tambahKasir2();
  await masuk(page, "kasir2");
  const milik2 = await jual(page, "FAN-12-008", 40000);
  await keluar(page);
  await masuk(page);
  await jual(page, "MSE-OP-009", 35000);
  await page.goto("/penjualan");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  expect((await page.goto(milik2))!.status()).toBe(403);
  await keluar(page);
  await masuk(page, "admin");
  await page.goto("/penjualan");
  await expect(page.locator("tbody tr")).toHaveCount(2);
});

test("TC-SAL-13 void mengembalikan stok", async ({ page }) => {
  await masuk(page, "admin");
  await jual(page, "FAN-12-008", 100000, 2);
  await page.getByRole("button", { name: "Batalkan transaksi" }).click();
  const d = page.locator("#dialog-void");
  await d.getByLabel("Alasan").fill("salah input");
  await d.getByRole("button", { name: "Batalkan transaksi" }).click();
  await expect(page.getByText("Stok dikembalikan.")).toBeVisible();
  expect(await stok("FAN-12-008")).toBe(24);
  await page.goto("/dashboard");
  await expect(page.locator("main")).toContainText("0 transaksi");
});

test("TC-SAL-14 Kasir tidak bisa void", async ({ page }) => {
  await masuk(page);
  const nota = await jual(page, "FAN-12-008", 40000);
  await expect(page.getByRole("button", { name: "Batalkan transaksi" })).toHaveCount(0);
  const res = await page.request.post(`${nota}/void`, { form: { _csrf: await csrfDari(page), alasan: "coba" } });
  expect(res.status()).toBe(403);
  expect(await stok("FAN-12-008")).toBe(23);
});

test("TC-SAL-15 barang habis tidak bisa ditambah", async ({ page }) => {
  await masuk(page);
  await page.goto("/kasir");
  await page.locator("#kasir-cari").fill("CLR-TW-006");
  await expect(page.locator("#kasir-hasil")).toContainText("Habis");
  await expect(page.getByRole("button", { name: /Tambah CPU cooler tower/ })).toBeDisabled();
});

test("TC-SAL-16 klik ganda dan kirim ulang hanya membuat satu transaksi", async ({ page }) => {
  await masuk(page);
  await page.goto("/kasir");
  await tambah(page, "FAN-12-008");
  await page.locator("#kasir-bayar").fill("40000");
  const token = await page.locator('[name="tokenKirim"]').inputValue();
  const csrf = await csrfDari(page);
  const [{ id }] = await sql("SELECT id FROM products WHERE sku='FAN-12-008'");
  await page.locator("#kasir-simpan").dblclick();
  await expect(page).toHaveURL(/\/penjualan\/\d+/);
  await page.request.post("/kasir", {
    form: { _csrf: csrf, tokenKirim: token, productId: String(id), qty: "1", bayar: "40000" },
  });
  expect(await jumlahTransaksi()).toBe(1);
  expect(await stok("FAN-12-008")).toBe(23);
});

test("TC-SAL-18 [sebagian] stok berubah saat disimpan", async ({ page }) => {
  await masuk(page);
  await page.goto("/kasir");
  await tambah(page, "TPS-4G-007");
  await kolomQty(page).fill("3");
  await kolomQty(page).press("Tab");
  await page.locator("#kasir-bayar").fill("100000");
  await sql("UPDATE products SET stok=2 WHERE sku='TPS-4G-007'");
  await page.locator("#kasir-simpan").click();
  await expect(page.locator(".kasir-galat")).toContainText("Stok Thermal paste 4 g tinggal 2");
  await expect(page.locator("#kasir-bayar")).toHaveValue("100000");
  await expect(page.locator("#kasir-simpan")).toBeDisabled();
  expect(await jumlahTransaksi()).toBe(0);
});

test("TC-SAL-19 dan TC-NFR-07 [sebagian] transaksi hanya dengan keyboard", async ({ page }) => {
  await masuk(page);
  await page.goto("/kasir");
  await expect(page.locator("#kasir-cari")).toBeFocused();
  await page.keyboard.type("FAN-12-008");
  await page.keyboard.press("Enter");
  await expect(page.locator("#kasir-item")).toContainText("FAN-12-008");
  await expect(page.locator("#kasir-cari")).toBeFocused();
  await page.locator("#kasir-bayar").focus();
  await page.keyboard.type("1000");
  await page.keyboard.press("Control+Enter");
  await expect(page).toHaveURL(/\/kasir$/);
  await page.keyboard.press("Control+A");
  await page.keyboard.type("40000");
  await page.keyboard.press("Control+Enter");
  await expect(page).toHaveURL(/\/penjualan\/\d+/);
});

test("TC-SAL-20 JSON pencarian tanpa harga beli dan barang nonaktif", async ({ page }) => {
  await masuk(page);
  await sql("UPDATE products SET aktif=false WHERE sku='FAN-12-008'");
  const data = await (await page.request.get("/kasir/cari?q=deepcool")).json();
  expect(JSON.stringify(data)).not.toContain("hargaBeli");
  expect(data.hasil.map((b: { sku: string }) => b.sku)).toEqual(["CLR-TW-006"]);
  expect(data.hasil[0]).toHaveProperty("stok");
  expect(data.hasil[0]).toHaveProperty("status");
});

test("TC-NFR-08 dua kasir berebut stok terakhir", async ({ page, browser }) => {
  await tambahKasir2();
  await sql("UPDATE products SET stok=1 WHERE sku='FAN-12-008'");
  const lain = await (await browser.newContext()).newPage();
  await masuk(page);
  await masuk(lain, "kasir2");
  for (const p of [page, lain]) {
    await p.goto("/kasir");
    await tambah(p, "FAN-12-008");
    await p.locator("#kasir-bayar").fill("40000");
  }
  await Promise.all([page, lain].map((p) => p.locator("#kasir-simpan").click()));
  await expect.poll(async () => (await Promise.all([page, lain].map((p) => p.locator(".kasir-galat").count()))).reduce((a, b) => a + b)).toBe(1);
  expect(await jumlahTransaksi()).toBe(1);
  expect(await stok("FAN-12-008")).toBe(0);
  await lain.context().close();
});

test("TC-SAL-09 [sebagian] galat pada item kedua membatalkan seluruh transaksi (atomik)", async ({ page }) => {
  await masuk(page);
  await page.goto("/kasir");
  await tambah(page, "FAN-12-008");
  await tambah(page, "MSE-OP-009");
  await page.locator("#kasir-bayar").fill("75000");
  // Paksa galat pada item kedua: barang dinonaktifkan sesudah masuk keranjang, sebelum disimpan.
  await sql("UPDATE products SET aktif=false WHERE sku='MSE-OP-009'");
  await page.locator("#kasir-simpan").click();
  await expect(page.locator(".kasir-galat")).toBeVisible();
  expect(await jumlahTransaksi()).toBe(0);
  expect(await stok("FAN-12-008")).toBe(24);
  expect(await stok("MSE-OP-009")).toBe(18);
  expect(await sql("SELECT id FROM stock_movements WHERE jenis='penjualan'")).toHaveLength(0);
});

test("TC-SAL-10 [sebagian] tiga transaksi berurutan bernomor urut hari ini", async ({ page }) => {
  await masuk(page);
  for (let i = 0; i < 3; i++) {
    await jual(page, "FAN-12-008", 40000);
  }
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()).replaceAll("-", "");
  const nomor = (await sql<{ nomor: string }>("SELECT nomor FROM sales ORDER BY id")).map((x) => x.nomor);
  expect(nomor).toEqual([`TRX-${hariIni}-0001`, `TRX-${hariIni}-0002`, `TRX-${hariIni}-0003`]);
});
