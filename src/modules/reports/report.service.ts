import { STATUS_PENJUALAN, STATUS_PO } from "../../config/constants.js";
import { prisma } from "../../lib/prisma.js";
import { statusStok } from "../shared/stock-status.js";

// Laporan hanya membaca. Transaksi Void tidak dihitung (BR-09).

const selesai = (dari: Date, sampai: Date) => ({ status: STATUS_PENJUALAN.SELESAI, tanggal: { gte: dari, lt: sampai } });

export async function ringkasan(dari: Date, sampai: Date) {
  const h = await prisma.sale.aggregate({ where: selesai(dari, sampai), _sum: { total: true }, _count: true });
  return { total: h._sum.total ?? 0, jumlah: h._count };
}

/** Barang aktif Habis dan Menipis (BR-07), stok paling sedikit lebih dulu. */
export async function barangMenipis(batas?: number) {
  const where = { aktif: true, stok: { lte: prisma.product.fields.stokMinimum } };
  const items = await prisma.product.findMany({
    where,
    orderBy: [{ stok: "asc" }, { nama: "asc" }],
    take: batas,
    select: { id: true, sku: true, nama: true, stok: true, stokMinimum: true },
  });
  return items.map((b) => ({ ...b, status: statusStok(b.stok, b.stokMinimum) }));
}

export function poMenunggu() {
  return prisma.purchaseOrder.findMany({
    where: { status: STATUS_PO.DIPESAN },
    orderBy: { tanggal: "asc" },
    include: { supplier: { select: { nama: true } }, _count: { select: { items: true } } },
  });
}

const kolomTransaksi = {
  id: true,
  nomor: true,
  tanggal: true,
  total: true,
  status: true,
  kasir: { select: { nama: true } },
  _count: { select: { items: true } },
} as const;

export function transaksiTerbaru(dari: Date, sampai: Date) {
  return prisma.sale.findMany({
    where: { tanggal: { gte: dari, lt: sampai } },
    orderBy: [{ tanggal: "desc" }, { id: "desc" }],
    take: 5,
    select: kolomTransaksi,
  });
}

export function transaksiSelesai(dari: Date, sampai: Date) {
  return prisma.sale.findMany({ where: selesai(dari, sampai), orderBy: [{ tanggal: "desc" }, { id: "desc" }], select: kolomTransaksi });
}

export async function barangTerlaris(dari: Date, sampai: Date) {
  const hasil = await prisma.saleItem.groupBy({
    by: ["productId"],
    where: { sale: selesai(dari, sampai) },
    _sum: { qty: true, subtotal: true },
    orderBy: [{ _sum: { qty: "desc" } }, { productId: "asc" }],
    take: 10,
  });
  const barang = await prisma.product.findMany({
    where: { id: { in: hasil.map((h) => h.productId) } },
    select: { id: true, sku: true, nama: true },
  });
  const peta = new Map(barang.map((b) => [b.id, b]));
  return hasil.map((h) => ({
    ...peta.get(h.productId)!,
    jumlah: h._sum.qty ?? 0,
    pendapatan: h._sum.subtotal ?? 0,
  }));
}
