import { describe, expect, it } from "vitest";
import { hanyaAdmin, normalisasiAlamat } from "../../src/config/akses.js";

// Pagar peran harus menyamakan alamat seperti Express (NFR-SEC-02, TC-AUTH-03).
describe("hanyaAdmin", () => {
  it("alamat khusus Admin dan turunannya", () => {
    for (const a of ["/dashboard", "/pembelian", "/pembelian/12", "/pengguna/3/ubah", "/laporan/penjualan.csv", "/dev/komponen"]) {
      expect(hanyaAdmin(a), a).toBe(true);
    }
  });

  it("tidak terkecoh huruf besar, garis miring ganda, atau garis miring akhir", () => {
    for (const a of ["/Pengguna", "/PEMBELIAN/", "//pengguna", "/Pembelian//12", "/%70engguna"]) {
      expect(hanyaAdmin(a), a).toBe(true);
    }
  });

  it("alamat Admin dan Kasir tidak dibatasi di sini", () => {
    for (const a of ["/barang", "/barang/5", "/kasir", "/penjualan/9", "/login"]) {
      expect(hanyaAdmin(a), a).toBe(false);
    }
  });

  it("awalan yang mirip tidak ikut terblokir", () => {
    expect(hanyaAdmin("/penggunaan")).toBe(false);
    expect(normalisasiAlamat("/")).toBe("/");
  });
});
