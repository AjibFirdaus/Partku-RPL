import { afterAll, expect, test } from "vitest";
import { prisma } from "../../src/lib/prisma.js";
import { skemaSupplier } from "../../src/modules/purchasing/supplier.schema.js";
import { buatSupplier, ubahStatusSupplier, ubahSupplier } from "../../src/modules/purchasing/supplier.service.js";

const dibuat: number[] = [];

afterAll(async () => {
  await prisma.supplier.deleteMany({ where: { id: { in: dibuat } } });
  await prisma.$disconnect();
});

test("tambah, ubah, dan nonaktifkan supplier", async () => {
  const id = await buatSupplier(skemaSupplier.parse({ nama: "  CV Uji  " }));
  dibuat.push(id);
  expect(await prisma.supplier.findUnique({ where: { id } })).toMatchObject({ nama: "CV Uji", kontak: null, aktif: true });

  expect(await ubahSupplier(id, skemaSupplier.parse({ nama: "CV Uji Baru", telepon: "022-1" }))).toBe(true);
  expect(await ubahStatusSupplier(id, false)).toBe(true);
  expect(await prisma.supplier.findUnique({ where: { id } })).toMatchObject({ nama: "CV Uji Baru", telepon: "022-1", aktif: false });
});

test("nama kosong ditolak", () => {
  expect(skemaSupplier.safeParse({ nama: "   " }).success).toBe(false);
});
