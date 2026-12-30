import { test, expect, masuk, keluar, isiLogin } from "./bantu.js";
import { sql } from "./db.js";

const SALAH = "Username atau password salah.";

test("TC-AUTH-01 admin masuk ke Dashboard", async ({ page }) => {
  await masuk(page, "admin");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("TC-AUTH-02 pesan gagal sama dan password dikosongkan", async ({ page }) => {
  for (const [u, p] of [["admin", "salah"], ["tidakada", "admin123"]] as const) {
    await isiLogin(page, u, p);
    await expect(page.getByRole("alert")).toHaveText(SALAH);
    await expect(page.locator("#password")).toHaveValue("");
  }
});

test("TC-AUTH-03 Kasir ditolak dari alamat Admin, juga huruf besar", async ({ page }) => {
  await masuk(page);
  for (const url of ["/pengguna", "/pembelian", "/Pengguna"]) {
    const res = await page.goto(url);
    expect(res!.status(), url).toBe(403);
    await expect(page.getByRole("heading", { name: "Tidak punya akses" })).toBeVisible();
  }
});

test("TC-AUTH-04 tamu diarahkan ke login", async ({ page }) => {
  await page.goto("/barang");
  await expect(page).toHaveURL(/\/login$/);
});

test("TC-AUTH-05 tombol Kembali setelah Keluar tidak membuka halaman", async ({ page }) => {
  await masuk(page, "admin");
  await keluar(page);
  await expect(page).toHaveURL(/\/login$/);
  await page.goBack();
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
});

test("TC-AUTH-06 tambah, reset password, nonaktifkan pengguna", async ({ page }) => {
  await masuk(page, "admin");
  await page.goto("/pengguna");
  await page.getByRole("button", { name: "Tambah pengguna" }).click();
  const d = page.locator("#dialog-tambah");
  await d.locator('[name="nama"]').fill("Kasir Uji");
  await d.locator('[name="username"]').fill("kasiruji");
  await d.locator('[name="role"]').selectOption("kasir");
  await d.locator('[name="password"]').fill("rahasia123");
  await d.getByRole("button", { name: "Simpan pengguna" }).click();
  await expect(page.getByRole("cell", { name: "kasiruji" })).toBeVisible();

  await page.getByRole("button", { name: "Reset password Kasir Uji" }).click();
  await page.locator("#reset-password").fill("sandibaru123");
  await page.getByRole("button", { name: "Ganti password" }).click();
  await expect(page.getByText("Password diganti.")).toBeVisible();

  await page.getByRole("button", { name: "Nonaktifkan Kasir Uji" }).click();
  await page.locator("#dialog-nonaktif").getByRole("button", { name: "Nonaktifkan" }).click();
  await expect(page.getByText("Pengguna dinonaktifkan.")).toBeVisible();

  await keluar(page);
  await isiLogin(page, "kasiruji", "sandibaru123");
  await expect(page.getByRole("alert")).toHaveText(SALAH);
});

test("TC-AUTH-07 percobaan ke-6 ditolak", async ({ page }) => {
  for (let i = 0; i < 5; i++) {
    await isiLogin(page, "admin", "salah");
    await expect(page.getByRole("alert")).toHaveText(SALAH);
  }
  await isiLogin(page, "admin", "salah");
  await expect(page.getByRole("alert")).toHaveText("Terlalu banyak percobaan. Coba lagi dalam 1 menit.");
});

test("TC-AUTH-08 akun dinonaktifkan langsung kehilangan akses", async ({ page }) => {
  await masuk(page);
  await sql("UPDATE users SET aktif=false WHERE username='kasir1'");
  await page.goto("/penjualan");
  await expect(page).toHaveURL(/\/login$/);
});
