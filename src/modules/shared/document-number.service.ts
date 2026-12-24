import { kodeTanggal } from "../../lib/format.js";
import type { Tx } from "./stock.service.js";

export type JenisDokumen = "TRX" | "PO";

/**
 * Nomor dokumen berikutnya, `TRX-YYYYMMDD-NNNN` atau `PO-YYYYMMDD-NNNN`, berurut per hari mulai 0001 (BR-08).
 *
 * Satu perintah atomik (INSERT ... ON CONFLICT DO UPDATE ... RETURNING) di dalam transaksi pembuat dokumen.
 * Jangan diganti dengan baca-tambah-tulis: di PostgreSQL dua kasir bisa membaca nilai yang sama dan menghasilkan
 * nomor kembar. Baris penghitung terkunci sampai transaksi selesai, jadi dua penyimpanan bersamaan mengambil nomor
 * bergantian; cukup untuk satu toko. Bila transaksi dibatalkan, nomornya ikut batal.
 * `updatedAt` diisi sendiri (Prisma hanya mengisinya lewat client); waktu disimpan UTC.
 */
export async function nomorBerikutnya(tx: Tx, jenis: JenisDokumen, waktu: Date = new Date()): Promise<string> {
  const tanggal = kodeTanggal(waktu);
  const baris = await tx.$queryRaw<{ terakhir: number }[]>`
    INSERT INTO "document_counters" ("tanggal", "jenis", "terakhir", "createdAt", "updatedAt")
    VALUES (${tanggal}, ${jenis}, 1, NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC')
    ON CONFLICT ("tanggal", "jenis")
    DO UPDATE SET "terakhir" = "document_counters"."terakhir" + 1, "updatedAt" = NOW() AT TIME ZONE 'UTC'
    RETURNING "terakhir"`;
  const urut = baris[0]?.terakhir;
  if (!urut) throw new Error("Penghitung nomor dokumen tidak mengembalikan nilai.");
  return `${jenis}-${tanggal}-${String(urut).padStart(4, "0")}`;
}
