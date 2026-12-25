import { describe, expect, it } from "vitest";
import { buatMenu, halamanUtama } from "../../src/config/menu.js";

// 02-user-flow.md §1: akses menu per peran.
describe("menu per peran", () => {
  it("Kasir hanya melihat Barang, Kasir, dan Penjualan", () => {
    expect(buatMenu("kasir", "/kasir").map((m) => m.label)).toEqual(["Barang", "Kasir", "Penjualan"]);
  });

  it("Admin melihat semua menu", () => {
    expect(buatMenu("admin", "/dashboard").map((m) => m.label)).toEqual([
      "Dashboard", "Barang", "Pembelian", "Kasir", "Penjualan", "Laporan", "Pengguna",
    ]);
  });

  it("menu aktif mengikuti alamat, termasuk halaman turunannya", () => {
    const aktif = buatMenu("admin", "/barang/12").filter((m) => m.aktif).map((m) => m.label);
    expect(aktif).toEqual(["Barang"]);
  });

  it("halaman utama: Dashboard untuk Admin, Kasir untuk Kasir", () => {
    expect(halamanUtama("admin")).toBe("/dashboard");
    expect(halamanUtama("kasir")).toBe("/kasir");
  });
});
