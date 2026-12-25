import { afterAll, expect, test } from "vitest";
import { prisma } from "../../src/lib/prisma.js";
import { checkout } from "../../src/modules/sales/sales.service.js";
import { voidPenjualan } from "../../src/modules/sales/void.service.js";

const tanda = `UJIVOID-${Date.now()}`;
let userId = 0;
let categoryId = 0;

afterAll(async () => {
  await prisma.stockMovement.deleteMany({ where: { userId } });
  await prisma.sale.deleteMany({ where: { kasirId: userId } });
  await prisma.product.deleteMany({ where: { categoryId } });
  await prisma.category.delete({ where: { id: categoryId } });
  await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
});

test("void mengembalikan stok tepat satu kali", async () => {
  userId = (await prisma.user.create({ data: { nama: "Uji", username: tanda.toLowerCase(), passwordHash: "x", role: "admin" } })).id;
  categoryId = (await prisma.category.create({ data: { nama: tanda } })).id;
  const barang = await prisma.product.create({
    data: { sku: tanda, nama: "Barang uji", merek: "Uji", categoryId, hargaBeli: 1, hargaJual: 1000, stok: 5 },
  });
  const stok = async () => (await prisma.product.findUniqueOrThrow({ where: { id: barang.id } })).stok;

  const sale = await checkout({ items: [{ productId: barang.id, qty: 2 }], bayar: 2000, kasirId: userId });
  expect(await stok()).toBe(3);
  await expect(voidPenjualan(sale.id, "  ", userId)).rejects.toThrow();

  const hasil = await Promise.allSettled([voidPenjualan(sale.id, "salah input", userId), voidPenjualan(sale.id, "salah input", userId)]);
  expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);
  expect(await stok()).toBe(5);
  expect((await prisma.sale.findUniqueOrThrow({ where: { id: sale.id } })).status).toBe("void");
});
