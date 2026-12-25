import { JENIS_MUTASI, STATUS_PENJUALAN } from "../../config/constants.js";
import { GalatValidasi } from "../../lib/galat.js";
import { prisma } from "../../lib/prisma.js";
import { tambahStok } from "../shared/stock.service.js";

/** Membatalkan transaksi Selesai satu kali: stok kembali dan tercatat sebagai mutasi (BR-09, BR-10). */
export async function voidPenjualan(id: number, alasan: string, adminId: number): Promise<void> {
  const teks = alasan.trim();
  if (!teks) throw new GalatValidasi({ alasan: "Alasan wajib diisi." });

  await prisma.$transaction(async (tx) => {
    const hasil = await tx.sale.updateMany({
      where: { id, status: STATUS_PENJUALAN.SELESAI },
      data: { status: STATUS_PENJUALAN.VOID, alasanVoid: teks, voidOleh: adminId, voidPada: new Date() },
    });
    if (hasil.count === 0) throw new GalatValidasi({ status: "Transaksi ini sudah dibatalkan atau tidak ada." });

    // Urut productId: urutan kunci sama dengan penjualan, mencegah deadlock.
    const items = await tx.saleItem.findMany({ where: { saleId: id }, orderBy: { productId: "asc" } });
    for (const i of items) {
      await tambahStok(tx, {
        productId: i.productId,
        qty: i.qty,
        jenis: JENIS_MUTASI.VOID,
        userId: adminId,
        refTipe: "sale",
        refId: id,
        catatan: teks,
      });
    }
  });
}
