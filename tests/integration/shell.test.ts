import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { masukSebagai } from "../helpers/app.js";
import { buatPengguna, kosongkanPengguna } from "../helpers/db.js";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  app = createApp();
  await kosongkanPengguna();
  await buatPengguna({ username: "admin", password: "admin123", role: "admin", nama: "Admin Toko" });
  await buatPengguna({ username: "kasir1", password: "kasir123", role: "kasir", nama: "Kasir 1" });
});

afterAll(async () => {
  await kosongkanPengguna();
  await prisma.$disconnect();
});

describe("shell dan halaman dasar", () => {
  it("dashboard menampilkan menu Admin, tombol tema, dan nama pengguna", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "admin", "admin123");
    const res = await agen.get("/dashboard");
    expect(res.status).toBe(200);
    expect(res.text).toContain('lang="id"');
    for (const menu of ["Dashboard", "Barang", "Pembelian", "Kasir", "Penjualan", "Laporan", "Pengguna"]) {
      expect(res.text).toContain(`>${menu}</a>`);
    }
    expect(res.text).toContain('id="theme-toggle"');
    expect(res.text).toContain("Admin Toko");
  });

  it("halaman komponen memuat semua status badge dan format uang", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "admin", "admin123");
    const res = await agen.get("/dev/komponen");
    expect(res.status).toBe(200);
    for (const label of ["Aman", "Menipis", "Habis", "Draft", "Dipesan", "Diterima", "Dibatalkan", "Selesai", "Void", "Nonaktif"]) {
      expect(res.text).toContain(label);
    }
    expect(res.text).toContain("Rp\u00A01.550.000");
    // R-01: tidak ada gaya inline atau warna mentah di tampilan.
    expect(res.text).not.toMatch(/style="/);
    expect(res.text).not.toMatch(/#[0-9A-Fa-f]{6}\b/);
  });

  it("halaman komponen hanya untuk Admin dan hanya untuk yang sudah masuk", async () => {
    expect((await request(app).get("/dev/komponen")).status).toBe(302);
    const kasir = request.agent(app);
    await masukSebagai(kasir, "kasir1", "kasir123");
    expect((await kasir.get("/dev/komponen")).status).toBe(403);
  });

  it("alamat yang tidak ada memakai halaman 404 dengan teks P17 (setelah masuk)", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "admin", "admin123");
    const res = await agen.get("/tidak-ada");
    expect(res.status).toBe(404);
    expect(res.text).toContain("Halaman tidak ditemukan");
    expect(res.text).toContain("Kembali ke halaman utama");
  });

  it("CSP memakai nonce yang sama dengan skrip tema dan tidak memaksa https", async () => {
    const res = await request(app).get("/login");
    const csp = String(res.headers["content-security-policy"]);
    const nonce = /nonce-([A-Za-z0-9+/=]+)/.exec(csp)?.[1];
    expect(nonce).toBeTruthy();
    expect(res.text).toContain(`<script nonce="${nonce}">`);
    expect(csp).not.toContain("upgrade-insecure-requests");
  });

  it("/health terbuka tanpa login dan tanpa cookie", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", db: "terhubung" });
    expect(res.headers["set-cookie"]).toBeUndefined();
  });
});
