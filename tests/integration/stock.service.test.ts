import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../src/lib/prisma.js";
import {
  BarangTidakDitemukanError,
  JumlahTidakValidError,
  SelisihNolError,
  StokBerubahError,
  StokTidakCukupError,
  kurangiStok,
  sesuaikanStok,
  tambahStok,
} from "../../src/modules/shared/stock.service.js";
import { buatBarang, buatKategori, buatPengguna, kosongkanBasisData } from "../helpers/db.js";

let userId: number;
let categoryId: number;

beforeEach(async () => {
  await kosongkanBasisData();
  userId = (await buatPengguna({ username: "admin", password: "admin123", role: "admin" })).id;
  categoryId = (await buatKategori("Pendingin")).id;
});

afterAll(async () => {
  await kosongkanBasisData();
  await prisma.$disconnect();
});

const stokDi = async (id: number) => (await prisma.product.findUniqueOrThrow({ where: { id } })).stok;
const mutasiDi = (productId: number) => prisma.stockMovement.findMany({ where: { productId }, orderBy: { id: "asc" } });

describe("kurangiStok (BR-01, BR-10)", () => {
  it("mengurangi stok dan mencatat mutasi dengan stok sebelum dan sesudah yang benar", async () => {
    const b = await buatBarang({ categoryId, sku: "FAN-12-008", stok: 24 });
    const sesudah = await prisma.$transaction((tx) =>
      kurangiStok(tx, { productId: b.id, qty: 2, jenis: "penjualan", userId, refTipe: "sale", refId: 7 }),
    );
    expect(sesudah).toBe(22);
    expect(await stokDi(b.id)).toBe(22);
    expect(await mutasiDi(b.id)).toMatchObject([
      { jenis: "penjualan", perubahan: -2, stokSebelum: 24, stokSesudah: 22, refTipe: "sale", refId: 7, userId },
    ]);
  });

  it("boleh menjual tepat sebanyak stok (nilai batas qty = stok), stok menjadi 0", async () => {
    const b = await buatBarang({ categoryId, sku: "TPS-4G-007", stok: 3 });
    await prisma.$transaction((tx) => kurangiStok(tx, { productId: b.id, qty: 3, jenis: "penjualan", userId }));
    expect(await stokDi(b.id)).toBe(0);
  });

  it("menolak jumlah melebihi stok tanpa mengubah apa pun", async () => {
    const b = await buatBarang({ categoryId, sku: "TPS-4G-007", stok: 3 });
    const hasil = prisma.$transaction((tx) => kurangiStok(tx, { productId: b.id, qty: 4, jenis: "penjualan", userId }));
    await expect(hasil).rejects.toThrow(StokTidakCukupError);
    await expect(hasil).rejects.toMatchObject({ sisa: 3, message: "Stok tersisa 3." });
    expect(await stokDi(b.id)).toBe(3);
    expect(await mutasiDi(b.id)).toHaveLength(0);
  });

  it("menolak jumlah 0, negatif, dan desimal", async () => {
    const b = await buatBarang({ categoryId, sku: "FAN-12-008", stok: 5 });
    for (const qty of [0, -1, 1.5, Number.NaN]) {
      await expect(
        prisma.$transaction((tx) => kurangiStok(tx, { productId: b.id, qty, jenis: "penjualan", userId })),
      ).rejects.toThrow(JumlahTidakValidError);
    }
    expect(await stokDi(b.id)).toBe(5);
  });

  it("barang yang tidak ada ditolak", async () => {
    await expect(
      prisma.$transaction((tx) => kurangiStok(tx, { productId: 999999, qty: 1, jenis: "penjualan", userId })),
    ).rejects.toThrow(BarangTidakDitemukanError);
  });
});

describe("tambahStok (BR-10)", () => {
  it("menambah stok dan mencatat mutasi pembelian", async () => {
    const b = await buatBarang({ categoryId, sku: "TPS-4G-007", stok: 3 });
    const sesudah = await prisma.$transaction((tx) =>
      tambahStok(tx, { productId: b.id, qty: 20, jenis: "pembelian", userId, refTipe: "purchase_order", refId: 1 }),
    );
    expect(sesudah).toBe(23);
    expect(await mutasiDi(b.id)).toMatchObject([{ jenis: "pembelian", perubahan: 20, stokSebelum: 3, stokSesudah: 23 }]);
  });

  it("barang yang tidak ada ditolak dan jumlah tidak valid ditolak", async () => {
    await expect(
      prisma.$transaction((tx) => tambahStok(tx, { productId: 999999, qty: 1, jenis: "pembelian", userId })),
    ).rejects.toThrow(BarangTidakDitemukanError);
    const b = await buatBarang({ categoryId, sku: "FAN-12-008", stok: 1 });
    await expect(
      prisma.$transaction((tx) => tambahStok(tx, { productId: b.id, qty: 0, jenis: "pembelian", userId })),
    ).rejects.toThrow(JumlahTidakValidError);
  });
});

describe("sesuaikanStok (FR-INV-09)", () => {
  it("mengubah stok ke hasil hitung dan mencatat selisih dengan alasan", async () => {
    const b = await buatBarang({ categoryId, sku: "FAN-12-008", stok: 24 });
    await prisma.$transaction((tx) => sesuaikanStok(tx, { productId: b.id, stokSistem: 24, stokBaru: 22, alasan: "Rusak saat bongkar", userId }));
    expect(await stokDi(b.id)).toBe(22);
    expect(await mutasiDi(b.id)).toMatchObject([
      { jenis: "penyesuaian", perubahan: -2, stokSebelum: 24, stokSesudah: 22, catatan: "Rusak saat bongkar", userId },
    ]);
  });

  it("menolak bila stok sudah berubah sejak pengguna melihatnya", async () => {
    const b = await buatBarang({ categoryId, sku: "FAN-12-008", stok: 20 });
    const hasil = prisma.$transaction((tx) => sesuaikanStok(tx, { productId: b.id, stokSistem: 24, stokBaru: 22, alasan: "x", userId }));
    await expect(hasil).rejects.toThrow(StokBerubahError);
    await expect(hasil).rejects.toMatchObject({ stokSekarang: 20 });
    expect(await stokDi(b.id)).toBe(20);
    expect(await mutasiDi(b.id)).toHaveLength(0);
  });

  it("menolak selisih nol dan stok negatif", async () => {
    const b = await buatBarang({ categoryId, sku: "FAN-12-008", stok: 24 });
    await expect(
      prisma.$transaction((tx) => sesuaikanStok(tx, { productId: b.id, stokSistem: 24, stokBaru: 24, alasan: "x", userId })),
    ).rejects.toThrow(SelisihNolError);
    await expect(
      prisma.$transaction((tx) => sesuaikanStok(tx, { productId: b.id, stokSistem: 24, stokBaru: -1, alasan: "x", userId })),
    ).rejects.toThrow(JumlahTidakValidError);
  });
});

describe("atomik dan konkurensi (NFR-QUAL-03, TC-NFR-08)", () => {
  it("kegagalan di item kedua membatalkan seluruh transaksi", async () => {
    const a = await buatBarang({ categoryId, sku: "AAA-001", stok: 10 });
    const b = await buatBarang({ categoryId, sku: "BBB-002", stok: 1 });
    await expect(
      prisma.$transaction(async (tx) => {
        await kurangiStok(tx, { productId: a.id, qty: 2, jenis: "penjualan", userId });
        await kurangiStok(tx, { productId: b.id, qty: 5, jenis: "penjualan", userId });
      }),
    ).rejects.toThrow(StokTidakCukupError);
    expect(await stokDi(a.id)).toBe(10);
    expect(await stokDi(b.id)).toBe(1);
    expect(await prisma.stockMovement.count()).toBe(0);
  });

  it("lima kasir menjual barang berstok 1 bersamaan: hanya satu berhasil, stok tidak negatif", async () => {
    const b = await buatBarang({ categoryId, sku: "FAN-12-008", stok: 1 });
    const hasil = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        prisma.$transaction((tx) => kurangiStok(tx, { productId: b.id, qty: 1, jenis: "penjualan", userId })),
      ),
    );
    expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);
    const ditolak = hasil.filter((h): h is PromiseRejectedResult => h.status === "rejected");
    expect(ditolak).toHaveLength(4);
    for (const h of ditolak) expect(h.reason).toBeInstanceOf(StokTidakCukupError);
    expect(await stokDi(b.id)).toBe(0);
    expect(await mutasiDi(b.id)).toHaveLength(1);
  });

  it("sepuluh penjualan bersamaan atas stok 10: semua berhasil dan jejak mutasi berurutan tanpa celah", async () => {
    const b = await buatBarang({ categoryId, sku: "FAN-12-008", stok: 10 });
    await Promise.all(
      Array.from({ length: 10 }, () =>
        prisma.$transaction((tx) => kurangiStok(tx, { productId: b.id, qty: 1, jenis: "penjualan", userId })),
      ),
    );
    expect(await stokDi(b.id)).toBe(0);
    const mutasi = await mutasiDi(b.id);
    expect(mutasi).toHaveLength(10);
    expect(mutasi.map((m) => m.stokSesudah).sort((x, y) => x - y)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const m of mutasi) expect(m.stokSesudah).toBe(m.stokSebelum + m.perubahan);
  });
});
