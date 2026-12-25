import { afterAll, expect, test } from "vitest";
import { prisma } from "../../src/lib/prisma.js";
import { barangTerlaris, ringkasan } from "../../src/modules/reports/report.service.js";

const tanda = `UJILAP-${Date.now()}`;
let userId = 0;
let categoryId = 0;

afterAll(async () => {
  await prisma.sale.deleteMany({ where: { kasirId: userId } });
  await prisma.product.deleteMany({ where: { categoryId } });
  await prisma.category.delete({ where: { id: categoryId } });
  await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
});

test("transaksi Void tidak dihitung", async () => {
  userId = (await prisma.user.create({ data: { nama: "Uji", username: tanda.toLowerCase(), passwordHash: "x", role: "admin" } })).id;
  categoryId = (await prisma.category.create({ data: { nama: tanda } })).id;
  const p = await prisma.product.create({ data: { sku: tanda, nama: "Uji", merek: "Uji", categoryId, hargaBeli: 1, hargaJual: 1000 } });
  // Tanggal jauh di depan supaya tidak bercampur dengan data uji lain.
  const buat = (status: string, qty: number) =>
    prisma.sale.create({
      data: {
        nomor: `${tanda}-${status}`,
        tanggal: new Date("2090-01-01T05:00:00Z"),
        kasirId: userId,
        total: qty * 1000,
        bayar: qty * 1000,
        kembalian: 0,
        status,
        items: { create: { productId: p.id, skuSnapshot: tanda, namaSnapshot: "Uji", qty, hargaJual: 1000, subtotal: qty * 1000 } },
      },
    });
  await buat("selesai", 2);
  await buat("void", 5);

  const dari = new Date("2090-01-01T00:00:00Z");
  const sampai = new Date("2090-01-02T00:00:00Z");
  expect(await ringkasan(dari, sampai)).toEqual({ total: 2000, jumlah: 1 });
  expect(await barangTerlaris(dari, sampai)).toMatchObject([{ sku: tanda, jumlah: 2, pendapatan: 2000 }]);
});
