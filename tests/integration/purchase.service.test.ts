import { afterAll, beforeAll, expect, test } from "vitest";
import { prisma } from "../../src/lib/prisma.js";
import { batalkanPO, buatPO, pesanPO, terimaPO, ubahDraft } from "../../src/modules/purchasing/purchase.service.js";

const tanda = `UJIPO-${Date.now()}`;
let userId: number, supplierId: number, categoryId: number, a: number, b: number;

beforeAll(async () => {
  userId = (await prisma.user.create({ data: { nama: "Uji PO", username: tanda.toLowerCase(), passwordHash: "x", role: "admin" } })).id;
  supplierId = (await prisma.supplier.create({ data: { nama: tanda } })).id;
  categoryId = (await prisma.category.create({ data: { nama: tanda } })).id;
  const barang = (sku: string, stok: number) =>
    prisma.product.create({ data: { sku: `${tanda}-${sku}`, nama: sku, merek: "Uji", categoryId, hargaBeli: 1, hargaJual: 2, stok } });
  a = (await barang("A", 3)).id;
  b = (await barang("B", 0)).id;
});

afterAll(async () => {
  await prisma.stockMovement.deleteMany({ where: { userId } });
  await prisma.purchaseOrder.deleteMany({ where: { supplierId } });
  await prisma.product.deleteMany({ where: { categoryId } });
  await prisma.category.delete({ where: { id: categoryId } });
  await prisma.supplier.delete({ where: { id: supplierId } });
  await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
});

const data = () => ({
  supplierId,
  items: [
    { productId: a, qty: 20, hargaBeli: 22000 },
    { productId: b, qty: 4, hargaBeli: 175000 },
  ],
});
const stok = async (id: number) => (await prisma.product.findUniqueOrThrow({ where: { id } })).stok;
const po = (id: number) => prisma.purchaseOrder.findUniqueOrThrow({ where: { id } });

test("buat, pesan, lalu terima tepat satu kali", async () => {
  const id = await buatPO(data(), userId);
  expect(await po(id)).toMatchObject({ status: "draft", total: 1140000 });
  expect((await po(id)).nomor).toMatch(/^PO-\d{8}-\d{4}$/);

  await expect(terimaPO(id, userId)).rejects.toThrow();
  await pesanPO(id);
  await expect(ubahDraft(id, data())).rejects.toThrow();

  const hasil = await Promise.allSettled([terimaPO(id, userId), terimaPO(id, userId)]);
  expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);
  expect(await stok(a)).toBe(23);
  expect(await stok(b)).toBe(4);
  expect(await prisma.stockMovement.count({ where: { refTipe: "purchase_order", refId: id } })).toBe(2);
  await expect(batalkanPO(id, "salah", userId)).rejects.toThrow();
});

test("draft bisa diubah dan dibatalkan tanpa mengubah stok", async () => {
  const sebelum = await stok(a);
  const id = await buatPO(data(), userId);
  await ubahDraft(id, { supplierId, items: [{ productId: a, qty: 2, hargaBeli: 1000 }] });
  expect((await po(id)).total).toBe(2000);
  await expect(batalkanPO(id, "  ", userId)).rejects.toThrow();
  await batalkanPO(id, "tidak jadi", userId);
  expect((await po(id)).status).toBe("dibatalkan");
  expect(await stok(a)).toBe(sebelum);
});

test("PO tanpa barang ditolak", () => {
  expect(() => buatPO({ supplierId, items: [] }, userId)).toThrow();
});
