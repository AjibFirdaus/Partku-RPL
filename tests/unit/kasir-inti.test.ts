import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// kasir-inti.js adalah skrip browser; dimuat di sini sebagai modul CommonJS tanpa DOM.
const sumber = fs.readFileSync(path.resolve(import.meta.dirname, "../../public/js/kasir-inti.js"), "utf8");
const modul: { exports: any } = { exports: {} };
new Function("module", sumber)(modul);
const inti = modul.exports;

const fan = { id: 1, sku: "FAN-12-008", nama: "Fan casing 12 cm", hargaJual: 40000, stok: 24, garansiBulan: 12 };
const tps = { id: 2, sku: "TPS-4G-007", nama: "Thermal paste 4 g", hargaJual: 32000, stok: 3, garansiBulan: 0 };
const cooler = { id: 3, sku: "CLR-TW-006", nama: "CPU cooler tower", hargaJual: 230000, stok: 0, garansiBulan: 12 };

describe("format uang (NFR-INT-04)", () => {
  it("titik ribuan dan spasi tak terputus setelah Rp", () => {
    expect(inti.rupiah(1250000)).toBe("Rp\u00A01.250.000");
    expect(inti.rupiah(0)).toBe("Rp\u00A00");
    expect(inti.rupiah(999)).toBe("Rp\u00A0999");
    expect(inti.rupiah(1000)).toBe("Rp\u00A01.000");
  });
});

describe("tambah ke keranjang (FR-SAL-01, 02)", () => {
  it("barang baru masuk dengan jumlah 1; barang yang sama menambah jumlah", () => {
    const a = inti.tambah([], fan);
    expect(a.pesan).toBe("");
    expect(a.items).toMatchObject([{ id: 1, qty: 1, hargaJual: 40000, stok: 24 }]);
    const b = inti.tambah(a.items, fan);
    expect(b.items).toMatchObject([{ id: 1, qty: 2 }]);
    expect(a.items[0].qty).toBe(1); // masukan tidak berubah
  });

  it("barang Habis tidak bisa ditambahkan", () => {
    const r = inti.tambah([], cooler);
    expect(r.items).toEqual([]);
    expect(r.pesan).toBe("CPU cooler tower habis.");
  });

  it("tidak bisa melebihi stok lewat penambahan berulang (nilai batas)", () => {
    let items: any[] = [];
    for (let i = 0; i < 3; i++) items = inti.tambah(items, tps).items;
    expect(items[0].qty).toBe(3);
    const r = inti.tambah(items, tps);
    expect(r.items[0].qty).toBe(3);
    expect(r.pesan).toBe("Stok tersisa 3.");
  });
});

describe("ubah jumlah (FR-SAL-03, TC-SAL-04)", () => {
  const awal = inti.tambah([], tps).items;

  it("jumlah valid diterima, termasuk tepat sebesar stok", () => {
    expect(inti.ubahJumlah(awal, 2, 3).items[0].qty).toBe(3);
  });

  it("melebihi stok ditolak dengan sisa stok", () => {
    const r = inti.ubahJumlah(awal, 2, 4);
    expect(r.pesan).toBe("Stok tersisa 3.");
    expect(r.items[0].qty).toBe(1);
  });

  it.each([0, -1, 1.5, Number.NaN, Infinity])("jumlah %s ditolak", (qty) => {
    const r = inti.ubahJumlah(awal, 2, qty);
    expect(r.pesan).toBe("Jumlah harus berupa bilangan bulat, minimal 1.");
    expect(r.items[0].qty).toBe(1);
  });

  it("hapus mengeluarkan baris", () => {
    expect(inti.hapus(inti.tambah(awal, fan).items, 2)).toMatchObject([{ id: 1 }]);
  });
});

describe("ringkasan pembayaran (BR-11, FR-SAL-04, 05)", () => {
  const keranjang = inti.ubahJumlah(inti.tambah([], fan).items, 1, 2).items; // total 80.000

  it("total dari beberapa barang selalu benar (TC-SAL-07)", () => {
    let items = inti.tambah([], fan).items;
    items = inti.tambah(items, tps).items;
    items = inti.ubahJumlah(items, 1, 3).items;
    expect(inti.total(items)).toBe(3 * 40000 + 32000);
    items = inti.hapus(items, 2);
    expect(inti.total(items)).toBe(120000);
  });

  it("bayar kurang Rp 1: tidak bisa disimpan dan menyebut kekurangannya", () => {
    const r = inti.ringkasan(keranjang, "79999");
    expect(r).toMatchObject({ total: 80000, kurang: 1, kembalian: 0, bisaSimpan: false });
    expect(r.alasan).toBe("Uang kurang Rp\u00A01");
  });

  it("bayar pas: bisa disimpan, kembalian 0", () => {
    expect(inti.ringkasan(keranjang, "80000")).toMatchObject({ bisaSimpan: true, kembalian: 0, kurang: 0, alasan: "" });
  });

  it("kembalian dihitung langsung (total 108.000, bayar 120.000)", () => {
    let items = inti.ubahJumlah(inti.tambah([], { ...fan, id: 9, hargaJual: 35000 }).items, 9, 2).items;
    items = inti.tambah(items, { ...fan, id: 10, hargaJual: 38000 }).items;
    expect(inti.ringkasan(items, "120000")).toMatchObject({ total: 108000, kembalian: 12000, bisaSimpan: true });
  });

  it("alasan Simpan nonaktif: keranjang kosong, bayar kosong, barang bermasalah", () => {
    expect(inti.ringkasan([], "100000").alasan).toBe("Keranjang masih kosong.");
    expect(inti.ringkasan(keranjang, "").alasan).toBe("Isi jumlah bayar tunai.");
    const bermasalah = [{ ...keranjang[0], qty: 99 }];
    expect(inti.ringkasan(bermasalah, "9999999")).toMatchObject({ adaMasalah: true, bisaSimpan: false });
    const mati = [{ ...keranjang[0], tersedia: false }];
    expect(inti.masalahItem(mati[0])).toBe("Barang sudah dinonaktifkan. Hapus dari keranjang.");
    expect(inti.ringkasan(mati, "9999999").bisaSimpan).toBe(false);
  });

  it("teks bayar diambil angkanya saja dan dibatasi", () => {
    expect(inti.ringkasan(keranjang, "Rp 80.000").bayar).toBe(80000);
    expect(inti.ringkasan(keranjang, "123456789012").bisaSimpan).toBe(false);
    expect(inti.ringkasan(keranjang, "2000000001").alasan).toContain("paling besar");
  });

  it("total melebihi batas uang ditolak (BR-12)", () => {
    const besar = [{ ...fan, qty: 1, stok: 99999999, hargaJual: 1_500_000_000 }];
    const dua = [{ ...besar[0], qty: 2 }];
    expect(inti.ringkasan(besar, "1500000000").bisaSimpan).toBe(true);
    expect(inti.ringkasan(dua, "2000000000").alasan).toContain("Total melebihi");
  });
});
