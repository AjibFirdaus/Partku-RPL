import type { Prisma } from "../../generated/prisma/client.js";
import type { JENIS_MUTASI } from "../../config/constants.js";

// Satu-satunya tempat yang menulis products.stok (ADR-002, 05 §2). Setiap perubahan stok dicatat sebagai mutasi
// dalam transaksi yang sama (BR-10). Perubahan memakai update bersyarat yang atomik, bukan kunci baris (ADR-009):
// kondisi dan perubahan dijalankan database dalam satu perintah, lalu jumlah baris yang berubah diperiksa.
// Semua fungsi menerima `tx` supaya pemanggil (penjualan, pembelian, void) menyatukannya dalam satu transaksi.

export type Tx = Prisma.TransactionClient;
export type JenisMutasi = (typeof JENIS_MUTASI)[keyof typeof JENIS_MUTASI];

export class BarangTidakDitemukanError extends Error {
  constructor() {
    super("Barang tidak ditemukan.");
    this.name = "BarangTidakDitemukanError";
  }
}

export class JumlahTidakValidError extends Error {
  constructor(pesan = "Jumlah harus berupa bilangan bulat, minimal 1.") {
    super(pesan);
    this.name = "JumlahTidakValidError";
  }
}

export class StokTidakCukupError extends Error {
  constructor(public readonly sisa: number) {
    super(`Stok tersisa ${sisa}.`);
    this.name = "StokTidakCukupError";
  }
}

/** Stok di basis data sudah berbeda dari stok yang dilihat pengguna saat membuka penyesuaian. */
export class StokBerubahError extends Error {
  constructor(public readonly stokSekarang: number) {
    super(`Stok berubah menjadi ${stokSekarang}.`);
    this.name = "StokBerubahError";
  }
}

export class SelisihNolError extends Error {
  constructor() {
    super("Stok hasil hitung sama dengan stok di sistem.");
    this.name = "SelisihNolError";
  }
}

interface Rujukan {
  userId: number;
  refTipe?: string;
  refId?: number;
  catatan?: string;
}

interface Mutasi extends Rujukan {
  productId: number;
  jenis: JenisMutasi;
  perubahan: number;
  stokSebelum: number;
  stokSesudah: number;
}

function pastikanJumlah(qty: number): void {
  if (!Number.isInteger(qty) || qty < 1) throw new JumlahTidakValidError();
}

async function stokSaatIni(tx: Tx, productId: number): Promise<number> {
  const barang = await tx.product.findUnique({ where: { id: productId }, select: { stok: true } });
  if (!barang) throw new BarangTidakDitemukanError();
  return barang.stok;
}

async function catat(tx: Tx, m: Mutasi): Promise<void> {
  await tx.stockMovement.create({
    data: {
      productId: m.productId,
      jenis: m.jenis,
      perubahan: m.perubahan,
      stokSebelum: m.stokSebelum,
      stokSesudah: m.stokSesudah,
      refTipe: m.refTipe ?? null,
      refId: m.refId ?? null,
      catatan: m.catatan ?? null,
      userId: m.userId,
    },
  });
}

/** Menambah stok (stok awal, penerimaan PO, void penjualan). Mengembalikan stok sesudahnya. */
export async function tambahStok(tx: Tx, p: Rujukan & { productId: number; qty: number; jenis: JenisMutasi }): Promise<number> {
  pastikanJumlah(p.qty);
  const hasil = await tx.product.updateMany({ where: { id: p.productId }, data: { stok: { increment: p.qty } } });
  if (hasil.count === 0) throw new BarangTidakDitemukanError();

  // Baris sudah terkunci oleh transaksi ini, jadi nilai yang dibaca pasti hasil perubahan kita.
  const sesudah = await stokSaatIni(tx, p.productId);
  await catat(tx, { ...p, perubahan: p.qty, stokSebelum: sesudah - p.qty, stokSesudah: sesudah });
  return sesudah;
}

/** Mengurangi stok (penjualan). Menolak bila stok kurang (BR-01): stok tidak pernah negatif. */
export async function kurangiStok(tx: Tx, p: Rujukan & { productId: number; qty: number; jenis: JenisMutasi }): Promise<number> {
  pastikanJumlah(p.qty);
  const hasil = await tx.product.updateMany({
    where: { id: p.productId, stok: { gte: p.qty } },
    data: { stok: { decrement: p.qty } },
  });
  if (hasil.count === 0) throw new StokTidakCukupError(await stokSaatIni(tx, p.productId));

  const sesudah = await stokSaatIni(tx, p.productId);
  await catat(tx, { ...p, perubahan: -p.qty, stokSebelum: sesudah + p.qty, stokSesudah: sesudah });
  return sesudah;
}

/**
 * Penyesuaian stok hasil hitung fisik (FR-INV-09). `stokSistem` adalah stok yang dilihat pengguna saat membuka
 * penyesuaian; bila stok sudah berubah sejak itu (misalnya ada penjualan), penyesuaian ditolak supaya selisih yang
 * dicatat tidak berbeda dari yang dikonfirmasi pengguna.
 */
export async function sesuaikanStok(
  tx: Tx,
  p: Rujukan & { productId: number; stokSistem: number; stokBaru: number; alasan: string },
): Promise<void> {
  if (!Number.isInteger(p.stokBaru) || p.stokBaru < 0 || !Number.isInteger(p.stokSistem) || p.stokSistem < 0) {
    throw new JumlahTidakValidError("Stok harus berupa bilangan bulat, minimal 0.");
  }
  if (p.stokBaru === p.stokSistem) throw new SelisihNolError();

  const hasil = await tx.product.updateMany({
    where: { id: p.productId, stok: p.stokSistem },
    data: { stok: p.stokBaru },
  });
  if (hasil.count === 0) throw new StokBerubahError(await stokSaatIni(tx, p.productId));

  await catat(tx, {
    productId: p.productId,
    jenis: "penyesuaian",
    perubahan: p.stokBaru - p.stokSistem,
    stokSebelum: p.stokSistem,
    stokSesudah: p.stokBaru,
    userId: p.userId,
    catatan: p.alasan,
  });
}
