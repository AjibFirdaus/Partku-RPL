import type { Prisma } from "../../generated/prisma/client.js";

/**
 * Kondisi pencarian barang: setiap kata harus cocok dengan salah satu dari SKU, nama, merek, atau spesifikasi
 * kunci, tanpa membedakan huruf besar-kecil (FR-INV-06, FR-SAL-01). Dipakai Inventory dan Kasir.
 * Prisma tidak meng-escape % dan _ pada contains: tanpa escape, mengetik "_" atau "%" cocok dengan semua barang.
 */
export function kondisiCari(q: string): Prisma.ProductWhereInput[] {
  const dan: Prisma.ProductWhereInput[] = [];
  for (const kata of q.split(/\s+/).filter(Boolean).slice(0, 5)) {
    const cocok = { contains: kata.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" as const };
    dan.push({ OR: [{ sku: cocok }, { nama: cocok }, { merek: cocok }, { spesifikasi: cocok }] });
  }
  return dan;
}
