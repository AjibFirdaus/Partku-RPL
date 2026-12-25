import bcrypt from "bcryptjs";
import { prisma } from "../../src/lib/prisma.js";

// Uji berjalan di partku_test (lihat vitest.config.ts). Urutan penghapusan: tabel anak lebih dulu.
// Tambahkan tabel modul berikutnya (purchase_order_items, purchase_orders, suppliers) di sini saat modulnya punya uji.
export async function kosongkanBasisData() {
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.documentCounter.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
}

/** Nama lama, dipertahankan untuk uji login. Menghapus pengguna berarti menghapus semua yang bergantung padanya. */
export const kosongkanPengguna = kosongkanBasisData;

export async function buatPengguna(o: {
  username: string;
  password: string;
  role: "admin" | "kasir";
  nama?: string;
  aktif?: boolean;
}) {
  return prisma.user.create({
    data: {
      nama: o.nama ?? o.username,
      username: o.username,
      // Biaya hash rendah supaya uji cepat; aplikasi dan seed memakai 10.
      passwordHash: await bcrypt.hash(o.password, 4),
      role: o.role,
      aktif: o.aktif ?? true,
    },
  });
}

export async function buatKategori(nama: string) {
  return prisma.category.create({ data: { nama } });
}

/** Membuat barang langsung lewat Prisma untuk menyiapkan data uji (melewati aturan aplikasi dengan sengaja). */
export async function buatBarang(o: {
  categoryId: number;
  sku: string;
  nama?: string;
  merek?: string;
  spesifikasi?: string | null;
  stok?: number;
  stokMinimum?: number;
  hargaBeli?: number;
  hargaJual?: number;
  garansiBulan?: number;
  aktif?: boolean;
}) {
  return prisma.product.create({
    data: {
      sku: o.sku,
      nama: o.nama ?? `Barang ${o.sku}`,
      categoryId: o.categoryId,
      merek: o.merek ?? "Generik",
      spesifikasi: o.spesifikasi ?? null,
      stok: o.stok ?? 0,
      stokMinimum: o.stokMinimum ?? 0,
      hargaBeli: o.hargaBeli ?? 10000,
      hargaJual: o.hargaJual ?? 15000,
      garansiBulan: o.garansiBulan ?? 0,
      aktif: o.aktif ?? true,
    },
  });
}
