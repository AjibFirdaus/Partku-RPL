import { test, expect, masuk, csrfDari } from "./bantu.js";
import { sql } from "./db.js";
import type { Page } from "@playwright/test";

/** Membuat draft PO satu barang; mengembalikan path detailnya. */
async function buatDraft(page: Page, supplier: string, sku: string, nama: string, qty: string) {
  await page.goto("/pembelian/buat");
  await page.getByLabel("Supplier").selectOption({ label: supplier });
  await page.locator("#po-cari").fill(sku);
  await page.locator("#po-cari").press("Enter");
  await page.getByLabel(`Jumlah ${nama}`).fill(qty);
  await page.getByRole("button", { name: "Simpan draft" }).click();
  await expect(page).toHaveURL(/\/pembelian\/\d+$/);
  return new URL(page.url()).pathname;
}

const idDariPath = (path: string) => Number(path.split("/").pop());
const statusPO = async (id: number) =>
  (await sql<{ status: string }>("SELECT status FROM purchase_orders WHERE id=$1", [id]))[0]!.status;
const totalPO = async (id: number) =>
  (await sql<{ total: number }>("SELECT total FROM purchase_orders WHERE id=$1", [id]))[0]!.total;

test("TC-PUR-03 ubah PO Draft berhasil, PO Dipesan ditolak", async ({ page }) => {
  await masuk(page, "admin");
  const path = await buatDraft(page, "CV Rakit Mandiri", "TPS-4G-007", "Thermal paste 4 g", "20");
  const id = idDariPath(path);
  expect(await totalPO(id)).toBe(440000);

  await page.goto(`${path}/ubah`);
  await expect(page.getByRole("heading", { name: "Ubah PO" })).toBeVisible();
  await page.getByLabel("Jumlah Thermal paste 4 g").fill("5");
  await page.getByRole("button", { name: "Simpan draft" }).click();
  await expect(page).toHaveURL(new RegExp(`/pembelian/${id}$`));
  await expect(page.locator(".total-riwayat")).toContainText("110.000");
  expect(await totalPO(id)).toBe(110000);

  await page.getByRole("button", { name: "Pesan ke supplier" }).click();
  await expect(page.locator(".judul-detail")).toContainText("Dipesan");
  await expect(page.getByRole("link", { name: "Ubah" })).toHaveCount(0);

  // Alamat langsung ke form ubah diarahkan kembali dengan flash galat.
  await page.goto(`${path}/ubah`);
  await expect(page).toHaveURL(new RegExp(`/pembelian/${id}$`));
  await expect(page.locator("[data-toast]")).toContainText("PO hanya bisa diubah selama masih Draft.");

  // Kirim langsung formulir ubah untuk PO Dipesan juga ditolak dan total tidak berubah.
  const supplierId = (await sql<{ id: number }>("SELECT id FROM suppliers WHERE nama='CV Rakit Mandiri'"))[0]!.id;
  const productId = (await sql<{ id: number }>("SELECT id FROM products WHERE sku='TPS-4G-007'"))[0]!.id;
  const tanggal = (await sql<{ t: string }>("SELECT to_char(tanggal, 'YYYY-MM-DD') t FROM purchase_orders WHERE id=$1", [id]))[0]!.t;
  await page.request.post(`${path}/ubah`, {
    form: { _csrf: await csrfDari(page), supplierId: String(supplierId), tanggal, catatan: "", productId: String(productId), qty: "9", hargaBeli: "22000" },
  });
  expect(await totalPO(id)).toBe(110000);
});

test("TC-PUR-07 PO Diterima tidak bisa dibatalkan; PO Dibatalkan tidak bisa diubah", async ({ page }) => {
  await masuk(page, "admin");
  const path = await buatDraft(page, "CV Rakit Mandiri", "FAN-12-008", "Fan casing 12 cm", "2");
  const id = idDariPath(path);
  await page.getByRole("button", { name: "Pesan ke supplier" }).click();
  await page.getByRole("button", { name: "Terima barang" }).click();
  await page.locator("#dialog-terima").getByRole("button", { name: "Terima barang" }).click();
  await expect(page.locator(".judul-detail")).toContainText("Diterima");

  await expect(page.getByRole("button", { name: "Batalkan PO" })).toHaveCount(0);
  await page.request.post(`${path}/batal`, { form: { _csrf: await csrfDari(page), alasan: "coba batalkan" } });
  expect(await statusPO(id)).toBe("diterima");

  const path2 = await buatDraft(page, "CV Rakit Mandiri", "TPS-4G-007", "Thermal paste 4 g", "1");
  const id2 = idDariPath(path2);
  await page.getByRole("button", { name: "Batalkan PO" }).click();
  await page.locator("#f-alasan").fill("salah supplier");
  await page.locator("#dialog-batal").getByRole("button", { name: "Batalkan PO" }).click();
  await expect(page.locator(".judul-detail")).toContainText("Dibatalkan");

  await page.goto(`${path2}/ubah`);
  await expect(page).toHaveURL(new RegExp(`/pembelian/${id2}$`));
  await expect(page.locator("[data-toast]")).toContainText("PO hanya bisa diubah selama masih Draft.");

  const total2 = await totalPO(id2);
  const supplierId = (await sql<{ id: number }>("SELECT id FROM suppliers WHERE nama='CV Rakit Mandiri'"))[0]!.id;
  const tanggal = (await sql<{ t: string }>("SELECT to_char(tanggal, 'YYYY-MM-DD') t FROM purchase_orders WHERE id=$1", [id2]))[0]!.t;
  await page.request.post(`${path2}/ubah`, {
    form: { _csrf: await csrfDari(page), supplierId: String(supplierId), tanggal, catatan: "", productId: "8", qty: "9", hargaBeli: "22000" },
  });
  expect(await totalPO(id2)).toBe(total2);
});

test("TC-PUR-08 hapus supplier tidak tersedia; nonaktifkan menghilangkan dari PO baru", async ({ page }) => {
  await masuk(page, "admin");
  await buatDraft(page, "CV Rakit Mandiri", "TPS-4G-007", "Thermal paste 4 g", "1");

  await page.goto("/supplier");
  await expect(page.getByRole("button", { name: /hapus/i })).toHaveCount(0);
  await page.getByRole("button", { name: "Nonaktifkan CV Rakit Mandiri" }).click();
  await page.locator("#dialog-nonaktif").getByRole("button", { name: "Nonaktifkan" }).click();
  await expect(page.locator("tr", { hasText: "CV Rakit Mandiri" })).toContainText("Nonaktif");

  await page.goto("/pembelian/buat");
  const labelSupplier = await page.getByLabel("Supplier").locator("option").allTextContents();
  expect(labelSupplier).not.toContain("CV Rakit Mandiri");
  expect(labelSupplier).toContain("UD Sentra Komponen");
});

test("TC-PUR-09 filter daftar PO berdasarkan status, supplier, dan tanggal", async ({ page }) => {
  await masuk(page, "admin");
  const path1 = await buatDraft(page, "CV Rakit Mandiri", "TPS-4G-007", "Thermal paste 4 g", "1");
  const nomor1 = (await page.locator(".judul-detail .kode").textContent())!.trim();
  const path2 = await buatDraft(page, "UD Sentra Komponen", "FAN-12-008", "Fan casing 12 cm", "2");
  const nomor2 = (await page.locator(".judul-detail .kode").textContent())!.trim();

  await page.goto("/pembelian");
  await expect(page.locator("main")).toContainText(nomor1);
  await expect(page.locator("main")).toContainText(nomor2);

  // Filter supplier lewat kontrolnya di halaman.
  await page.getByLabel("Supplier").selectOption({ label: "UD Sentra Komponen" });
  await page.getByRole("button", { name: "Cari" }).click();
  await expect(page.locator("main")).toContainText(nomor2);
  await expect(page.locator("main")).not.toContainText(nomor1);

  // Pesan PO1, lalu filter status Dipesan hanya menampilkan PO1.
  await page.goto(path1);
  await page.getByRole("button", { name: "Pesan ke supplier" }).click();
  await page.goto("/pembelian");
  await page.getByLabel("Status").selectOption({ label: "Dipesan" });
  await page.getByRole("button", { name: "Cari" }).click();
  await expect(page.locator("main")).toContainText(nomor1);
  await expect(page.locator("main")).not.toContainText(nomor2);

  // Rentang tanggal tanpa PO menampilkan keadaan kosong; rentang hari ini menampilkan keduanya.
  await page.goto("/pembelian?dari=2090-01-01&sampai=2090-01-01");
  await expect(page.locator(".empty-state")).toContainText("Tidak ada PO yang cocok dengan filter ini.");
  const hariIni = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  await page.goto(`/pembelian?dari=${hariIni}&sampai=${hariIni}`);
  await expect(page.locator("main")).toContainText(nomor1);
  await expect(page.locator("main")).toContainText(nomor2);
});
