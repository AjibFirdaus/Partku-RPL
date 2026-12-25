import { prisma } from "../../lib/prisma.js";
import type { DataSupplier } from "./supplier.schema.js";

// Supplier tidak pernah dihapus, hanya dinonaktifkan (BR-13).

const data = (d: DataSupplier) => ({
  nama: d.nama,
  kontak: d.kontak || null,
  telepon: d.telepon || null,
  alamat: d.alamat || null,
});

export function daftarSupplier() {
  return prisma.supplier.findMany({ orderBy: [{ aktif: "desc" }, { nama: "asc" }] });
}

export async function buatSupplier(d: DataSupplier): Promise<number> {
  const s = await prisma.supplier.create({ data: data(d), select: { id: true } });
  return s.id;
}

export async function ubahSupplier(id: number, d: DataSupplier): Promise<boolean> {
  const hasil = await prisma.supplier.updateMany({ where: { id }, data: data(d) });
  return hasil.count > 0;
}

export async function ubahStatusSupplier(id: number, aktif: boolean): Promise<boolean> {
  const hasil = await prisma.supplier.updateMany({ where: { id }, data: { aktif } });
  return hasil.count > 0;
}
