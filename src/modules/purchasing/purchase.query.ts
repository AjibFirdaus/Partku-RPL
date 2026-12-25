import { hitungHalaman } from "../../lib/paginasi.js";
import { prisma } from "../../lib/prisma.js";

export interface FilterPO {
  status?: string;
  supplierId?: number;
  dari?: Date;
  sampai?: Date;
  halaman: number;
}

export async function daftarPO(f: FilterPO) {
  const where = {
    ...(f.status ? { status: f.status } : {}),
    ...(f.supplierId ? { supplierId: f.supplierId } : {}),
    ...(f.dari || f.sampai ? { tanggal: { gte: f.dari, lt: f.sampai } } : {}),
  };
  const info = hitungHalaman(await prisma.purchaseOrder.count({ where }), f.halaman);
  const items = await prisma.purchaseOrder.findMany({
    where,
    orderBy: [{ tanggal: "desc" }, { id: "desc" }],
    skip: info.lewati,
    take: 20,
    include: { supplier: { select: { nama: true } }, _count: { select: { items: true } } },
  });
  return { items, info };
}

export function ambilPO(id: number) {
  return prisma.purchaseOrder.findUnique({
    where: { id },
    include: {
      supplier: { select: { nama: true } },
      pembuat: { select: { nama: true } },
      penerima: { select: { nama: true } },
      pembatal: { select: { nama: true } },
      items: { orderBy: { id: "asc" }, include: { product: { select: { sku: true, nama: true } } } },
    },
  });
}

export function semuaSupplier() {
  return prisma.supplier.findMany({ orderBy: { nama: "asc" }, select: { id: true, nama: true, aktif: true } });
}

export function barangUntukPO() {
  return prisma.product.findMany({
    where: { aktif: true },
    orderBy: { nama: "asc" },
    select: { id: true, sku: true, nama: true, hargaBeli: true, stok: true, stokMinimum: true },
  });
}
