import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { CATEGORIES, PRODUCTS, SUPPLIERS } from "./seed-data.js";

// Seed berdiri sendiri (tidak memakai src/lib/prisma.ts) supaya tidak bergantung pada konfigurasi aplikasi.
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  if ((await prisma.user.count()) > 0) {
    console.log('Basis data sudah berisi data. Jalankan "npm run db:reset" untuk mengosongkan dan mengisi ulang.');
    return;
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "admin123";
  const kasirPassword = process.env.SEED_KASIR_PASSWORD ?? "kasir123";

  await prisma.$transaction(async (tx) => {
    const admin = await tx.user.create({
      data: { nama: "Admin Toko", username: "admin", passwordHash: await bcrypt.hash(adminPassword, 10), role: "admin" },
    });
    await tx.user.create({
      data: { nama: "Kasir 1", username: "kasir1", passwordHash: await bcrypt.hash(kasirPassword, 10), role: "kasir" },
    });

    const kategoriId = new Map<string, number>();
    for (const nama of CATEGORIES) {
      const k = await tx.category.create({ data: { nama } });
      kategoriId.set(nama, k.id);
    }

    await tx.supplier.createMany({ data: SUPPLIERS });

    // Pengecualian yang disengaja: seed menulis stok langsung karena StockService belum ada
    // saat data awal dibuat. Setiap stok awal > 0 tetap dicatat sebagai mutasi (BR-10).
    for (const p of PRODUCTS) {
      const { kategori, ...data } = p;
      const barang = await tx.product.create({
        data: { ...data, categoryId: kategoriId.get(kategori)! },
      });
      if (p.stok > 0) {
        await tx.stockMovement.create({
          data: {
            productId: barang.id,
            jenis: "stok_awal",
            perubahan: p.stok,
            stokSebelum: 0,
            stokSesudah: p.stok,
            catatan: "Stok awal (seed)",
            userId: admin.id,
          },
        });
      }
    }
  });

  console.log(`Seed selesai: ${PRODUCTS.length} barang, ${SUPPLIERS.length} supplier, 2 pengguna (admin, kasir1).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
