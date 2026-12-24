import { JENIS_MUTASI, MAKS_UANG, STATUS_PENJUALAN } from "../../config/constants.js";
import { hitungHalaman } from "../../lib/paginasi.js";
import { prisma } from "../../lib/prisma.js";
import { nomorBerikutnya } from "../shared/document-number.service.js";
import { kondisiCari } from "../shared/pencarian-barang.js";
import { type StatusStok, statusStok } from "../shared/stock-status.js";
import { JumlahTidakValidError, StokTidakCukupError, kurangiStok } from "../shared/stock.service.js";

// Aturan bisnis penjualan (05 §8): satu transaksi database untuk nomor, header, detail (snapshot), stok, dan mutasi.
// Layanan ini tidak tahu HTTP atau sesi.

export interface ItemKeranjang {
  productId: number;
  qty: number;
}

export class KeranjangKosongError extends Error {
  constructor() {
    super("Keranjang masih kosong.");
    this.name = "KeranjangKosongError";
  }
}

export class BarangTidakTersediaError extends Error {
  constructor(public readonly daftar: { productId: number; nama: string }[]) {
    super("Ada barang yang tidak tersedia.");
    this.name = "BarangTidakTersediaError";
  }
}

export class StokKurangError extends Error {
  constructor(public readonly masalah: { productId: number; nama: string; sisa: number }[]) {
    super("Stok tidak cukup.");
    this.name = "StokKurangError";
  }
}

export class UangKurangError extends Error {
  constructor(
    public readonly kurang: number,
    public readonly total: number,
  ) {
    super(`Uang kurang ${kurang}.`);
    this.name = "UangKurangError";
  }
}

export class NilaiTerlaluBesarError extends Error {
  constructor() {
    super("Nilai transaksi terlalu besar.");
    this.name = "NilaiTerlaluBesarError";
  }
}

/** Barang yang sama di dua baris digabung (jumlah dijumlahkan). Urutan kemunculan pertama dipertahankan untuk nota. */
function gabungkan(items: ItemKeranjang[]): ItemKeranjang[] {
  const peta = new Map<number, number>();
  for (const i of items) {
    if (!Number.isInteger(i.productId) || i.productId < 1) throw new JumlahTidakValidError("Barang tidak dikenal.");
    if (!Number.isInteger(i.qty) || i.qty < 1) throw new JumlahTidakValidError();
    peta.set(i.productId, (peta.get(i.productId) ?? 0) + i.qty);
  }
  return [...peta.entries()].map(([productId, qty]) => ({ productId, qty }));
}

export interface HasilCheckout {
  id: number;
  nomor: string;
  total: number;
  bayar: number;
  kembalian: number;
}

/**
 * Menyimpan transaksi penjualan tunai (FR-SAL-02, 04..07, BR-01, BR-04, BR-10, BR-11, BR-12).
 * Pengecekan stok terjadi dua kali: di sini membaca stok untuk melaporkan semua kekurangan sekaligus, dan di
 * StockService lewat update bersyarat atomik yang menentukan (dua kasir yang menjual barang sama bersamaan).
 */
export async function checkout(input: {
  items: ItemKeranjang[];
  bayar: number;
  kasirId: number;
  sekarang?: Date;
}): Promise<HasilCheckout> {
  const sekarang = input.sekarang ?? new Date();
  const items = gabungkan(input.items);
  if (items.length === 0) throw new KeranjangKosongError();
  if (!Number.isInteger(input.bayar) || input.bayar < 0 || input.bayar > MAKS_UANG) {
    throw new JumlahTidakValidError("Jumlah bayar harus berupa bilangan bulat, minimal 0.");
  }

  return prisma.$transaction(
    async (tx) => {
      const barang = await tx.product.findMany({
        where: { id: { in: items.map((i) => i.productId) } },
        select: { id: true, sku: true, nama: true, hargaJual: true, garansiBulan: true, aktif: true, stok: true },
      });
      const peta = new Map(barang.map((b) => [b.id, b]));

      const tidakTersedia = items
        .filter((i) => !peta.get(i.productId)?.aktif)
        .map((i) => ({ productId: i.productId, nama: peta.get(i.productId)?.nama ?? `Barang #${i.productId}` }));
      if (tidakTersedia.length > 0) throw new BarangTidakTersediaError(tidakTersedia);

      const kurang = items
        .filter((i) => peta.get(i.productId)!.stok < i.qty)
        .map((i) => ({ productId: i.productId, nama: peta.get(i.productId)!.nama, sisa: peta.get(i.productId)!.stok }));
      if (kurang.length > 0) throw new StokKurangError(kurang);

      let total = 0;
      for (const i of items) {
        const subtotal = i.qty * peta.get(i.productId)!.hargaJual;
        if (subtotal > MAKS_UANG) throw new NilaiTerlaluBesarError();
        total += subtotal;
      }
      if (total > MAKS_UANG) throw new NilaiTerlaluBesarError();
      if (input.bayar < total) throw new UangKurangError(total - input.bayar, total);

      // Nomor diambil setelah semua pemeriksaan lolos; bila transaksi batal, nomornya ikut batal.
      const nomor = await nomorBerikutnya(tx, "TRX", sekarang);
      const kembalian = input.bayar - total;
      const sale = await tx.sale.create({
        data: {
          nomor,
          tanggal: sekarang,
          kasirId: input.kasirId,
          total,
          bayar: input.bayar,
          kembalian,
          status: STATUS_PENJUALAN.SELESAI,
        },
        select: { id: true },
      });

      // Stok dikurangi menurut productId (urutan kunci yang sama di semua transaksi, mencegah deadlock),
      // sedangkan baris nota mengikuti urutan keranjang.
      const urutanKunci = [...items].sort((a, b) => a.productId - b.productId);
      for (const i of urutanKunci) {
        const b = peta.get(i.productId)!;
        try {
          await kurangiStok(tx, {
            productId: i.productId,
            qty: i.qty,
            jenis: JENIS_MUTASI.PENJUALAN,
            userId: input.kasirId,
            refTipe: "sale",
            refId: sale.id,
          });
        } catch (e) {
          // Stok berubah setelah dibaca di atas (kasir lain menjual lebih dulu): transaksi dibatalkan seluruhnya.
          if (e instanceof StokTidakCukupError) throw new StokKurangError([{ productId: i.productId, nama: b.nama, sisa: e.sisa }]);
          throw e;
        }
      }

      for (const i of items) {
        const b = peta.get(i.productId)!;
        // Snapshot (BR-04): nama, harga, dan masa garansi saat transaksi, tidak berubah walau data barang berubah.
        await tx.saleItem.create({
          data: {
            saleId: sale.id,
            productId: i.productId,
            skuSnapshot: b.sku,
            namaSnapshot: b.nama,
            garansiBulanSnapshot: b.garansiBulan,
            qty: i.qty,
            hargaJual: b.hargaJual,
            subtotal: i.qty * b.hargaJual,
          },
        });
      }

      return { id: sale.id, nomor, total, bayar: input.bayar, kembalian };
    },
    { maxWait: 5000, timeout: 15000 },
  );
}

// ---------- Pencarian Kasir ----------

export interface HasilCari {
  id: number;
  sku: string;
  nama: string;
  merek: string;
  spesifikasi: string | null;
  gambar: string | null;
  stok: number;
  status: StatusStok;
  hargaJual: number;
  garansiBulan: number;
}

/** Barang aktif untuk Kasir (FR-SAL-01). Harga beli tidak pernah diambil. SKU yang persis sama tampil paling atas. */
export async function cariUntukKasir(q: string, batas = 10): Promise<HasilCari[]> {
  const kata = q.trim();
  if (!kata) return [];
  const hasil = await prisma.product.findMany({
    where: { aktif: true, AND: kondisiCari(kata) },
    orderBy: [{ nama: "asc" }, { id: "asc" }],
    take: batas,
    select: { id: true, sku: true, nama: true, merek: true, spesifikasi: true, gambar: true, stok: true, stokMinimum: true, hargaJual: true, garansiBulan: true },
  });
  const baris = hasil.map(({ stokMinimum, ...b }) => ({ ...b, status: statusStok(b.stok, stokMinimum) }));
  const persis = kata.toUpperCase();
  return [...baris.filter((b) => b.sku === persis), ...baris.filter((b) => b.sku !== persis)];
}

/** Data barang untuk mengisi ulang keranjang setelah transaksi gagal: harga dan stok terbaru. */
export async function muatKeranjang(items: ItemKeranjang[]) {
  const ids = [...new Set(items.map((i) => i.productId))];
  const barang = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, sku: true, nama: true, gambar: true, hargaJual: true, stok: true, garansiBulan: true, aktif: true },
  });
  const peta = new Map(barang.map((b) => [b.id, b]));
  return items.flatMap((i) => {
    const b = peta.get(i.productId);
    return b
      ? [{ id: b.id, sku: b.sku, nama: b.nama, gambar: b.gambar, hargaJual: b.hargaJual, stok: b.stok, garansiBulan: b.garansiBulan, tersedia: b.aktif, qty: i.qty }]
      : [];
  });
}

// ---------- Nota dan riwayat ----------

export async function ambilPenjualan(id: number) {
  return prisma.sale.findUnique({
    where: { id },
    include: {
      items: { orderBy: { id: "asc" } },
      kasir: { select: { nama: true } },
      pembatal: { select: { nama: true } },
    },
  });
}

export interface FilterPenjualan {
  dari: Date;
  sampai: Date;
  kasirId?: number;
  status?: "selesai" | "void";
  halaman: number;
}

/** Riwayat penjualan (FR-SAL-09). `batasKasirId` memaksa Kasir hanya melihat transaksinya sendiri (BR-15). */
export async function daftarPenjualan(f: FilterPenjualan, batasKasirId?: number) {
  const where = {
    tanggal: { gte: f.dari, lt: f.sampai },
    ...(batasKasirId ? { kasirId: batasKasirId } : f.kasirId ? { kasirId: f.kasirId } : {}),
    ...(f.status ? { status: f.status } : {}),
  };
  const total = await prisma.sale.count({ where });
  const info = hitungHalaman(total, f.halaman);
  const items = await prisma.sale.findMany({
    where,
    orderBy: [{ tanggal: "desc" }, { id: "desc" }],
    skip: info.lewati,
    take: 20,
    select: {
      id: true,
      nomor: true,
      tanggal: true,
      total: true,
      status: true,
      kasir: { select: { nama: true } },
      _count: { select: { items: true } },
    },
  });
  // Transaksi Void tidak dihitung (BR-09). Dijumlahkan di aplikasi karena jumlah satu hari kecil.
  const selesai = await prisma.sale.findMany({ where: { ...where, status: STATUS_PENJUALAN.SELESAI }, select: { total: true } });
  const totalSelesai = selesai.reduce((jumlah, s) => jumlah + s.total, 0);
  return { items, info, totalSelesai };
}
