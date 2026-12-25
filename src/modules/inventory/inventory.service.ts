import type { Prisma } from "../../generated/prisma/client.js";
import { JENIS_MUTASI } from "../../config/constants.js";
import { GalatValidasi, kodePrisma } from "../../lib/galat.js";
import { hitungHalaman } from "../../lib/paginasi.js";
import { prisma } from "../../lib/prisma.js";
import {
  BarangTidakDitemukanError,
  SelisihNolError,
  StokBerubahError,
  sesuaikanStok,
  tambahStok,
} from "../shared/stock.service.js";
import { kondisiCari } from "../shared/pencarian-barang.js";
import { type StatusStok, statusStok } from "../shared/stock-status.js";
import type { DataBarangTambah, DataBarangUbah, FilterBarang } from "./inventory.schema.js";

// Aturan bisnis Inventory (05 §1: controller tipis, service memegang aturan). Kasir tidak pernah menerima harga beli:
// kolomnya tidak diambil dari basis data untuk peran Kasir (NFR-SEC-02, 08 P03).

const KOLOM_DASAR = {
  id: true,
  sku: true,
  nama: true,
  merek: true,
  spesifikasi: true,
  lokasiRak: true,
  stok: true,
  stokMinimum: true,
  hargaJual: true,
  aktif: true,
  gambar: true,
  categoryId: true,
} satisfies Prisma.ProductSelect;

const KOLOM_DETAIL = {
  ...KOLOM_DASAR,
  satuan: true,
  garansiBulan: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, nama: true } },
} satisfies Prisma.ProductSelect;

export interface BarisBarang {
  id: number;
  sku: string;
  nama: string;
  merek: string;
  spesifikasi: string | null;
  lokasiRak: string | null;
  stok: number;
  stokMinimum: number;
  hargaJual: number;
  aktif: boolean;
  gambar: string | null;
  categoryId: number;
  /** Hanya terisi untuk Admin. */
  hargaBeli?: number;
  statusStok: StatusStok;
}

export interface DetailBarang extends BarisBarang {
  satuan: string;
  garansiBulan: number;
  category: { id: number; nama: string };
}

// ---------- Barang ----------

function bangunWhere(f: FilterBarang): Prisma.ProductWhereInput {
  const dan: Prisma.ProductWhereInput[] = [];

  dan.push(...kondisiCari(f.q));
  if (f.kategori) dan.push({ categoryId: f.kategori });

  // BR-07: Habis jika stok = 0; Menipis jika 0 < stok <= minimum; Aman jika stok > minimum.
  const minimum = prisma.product.fields.stokMinimum;
  switch (f.status) {
    case "aman":
      dan.push({ stok: { gt: minimum } });
      break;
    case "menipis":
      dan.push({ stok: { gt: 0 } }, { stok: { lte: minimum } });
      break;
    case "habis":
      dan.push({ stok: { lte: 0 } });
      break;
    case "nonaktif":
      dan.push({ aktif: false });
      break;
  }
  return dan.length > 0 ? { AND: dan } : {};
}

function bangunUrutan(f: FilterBarang): Prisma.ProductOrderByWithRelationInput[] {
  const utama: Prisma.ProductOrderByWithRelationInput =
    f.urut === "stok" ? { stok: f.arah } : f.urut === "hargaJual" ? { hargaJual: f.arah } : { nama: f.arah };
  return [utama, { id: "asc" }]; // id menjaga urutan tetap stabil antar halaman
}

export async function daftarBarang(f: FilterBarang, admin: boolean) {
  const where = bangunWhere(f);
  const total = await prisma.product.count({ where });
  const info = hitungHalaman(total, f.halaman);
  const opsi = { where, orderBy: bangunUrutan(f), skip: info.lewati, take: 20 };

  const baris = admin
    ? await prisma.product.findMany({ ...opsi, select: { ...KOLOM_DASAR, hargaBeli: true } })
    : await prisma.product.findMany({ ...opsi, select: KOLOM_DASAR });

  const items: BarisBarang[] = baris.map((b) => ({ ...b, statusStok: statusStok(b.stok, b.stokMinimum) }));
  return { items, info };
}

export async function ambilBarang(id: number, admin: boolean): Promise<DetailBarang | null> {
  const b = admin
    ? await prisma.product.findUnique({ where: { id }, select: { ...KOLOM_DETAIL, hargaBeli: true } })
    : await prisma.product.findUnique({ where: { id }, select: KOLOM_DETAIL });
  return b ? { ...b, statusStok: statusStok(b.stok, b.stokMinimum) } : null;
}

/** Data lengkap untuk formulir ubah (hanya Admin, jadi harga beli ikut). */
export async function ambilBarangUntukUbah(id: number) {
  return prisma.product.findUnique({
    where: { id },
    select: { ...KOLOM_DETAIL, hargaBeli: true },
  });
}

function pesanSkuKembar(sku: string): string {
  return `SKU ${sku} sudah dipakai barang lain. Gunakan kode yang berbeda.`;
}

async function pastikanKategoriAda(categoryId: number): Promise<void> {
  const ada = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!ada) throw new GalatValidasi({ categoryId: "Kategori tidak ditemukan. Pilih kategori dari daftar." });
}

/** SKU dinormalisasi ke huruf besar sehingga keunikan tidak membedakan huruf besar dan kecil (BR-06). */
export function normalisasiSku(sku: string): string {
  return sku.trim().toUpperCase();
}

export async function buatBarang(d: DataBarangTambah, userId: number, gambar: string | null = null): Promise<number> {
  const sku = normalisasiSku(d.sku);
  await pastikanKategoriAda(d.categoryId);
  if (await prisma.product.findUnique({ where: { sku }, select: { id: true } })) {
    throw new GalatValidasi({ sku: pesanSkuKembar(sku) });
  }

  try {
    return await prisma.$transaction(async (tx) => {
      // Barang dibuat dengan stok 0; stok awal masuk lewat StockService supaya tercatat sebagai mutasi (BR-10).
      const barang = await tx.product.create({
        data: {
          sku,
          nama: d.nama,
          categoryId: d.categoryId,
          merek: d.merek,
          spesifikasi: d.spesifikasi || null,
          lokasiRak: d.lokasiRak || null,
          garansiBulan: d.garansiBulan,
          hargaBeli: d.hargaBeli,
          hargaJual: d.hargaJual,
          stokMinimum: d.stokMinimum,
          gambar,
          stok: 0,
        },
        select: { id: true },
      });
      if (d.stokAwal > 0) {
        await tambahStok(tx, {
          productId: barang.id,
          qty: d.stokAwal,
          jenis: JENIS_MUTASI.STOK_AWAL,
          userId,
          catatan: "Stok awal",
        });
      }
      return barang.id;
    });
  } catch (e) {
    // Dua Admin menyimpan SKU yang sama bersamaan: pemeriksaan di atas lolos, batas unik di basis data yang menolak.
    if (kodePrisma(e) === "P2002") throw new GalatValidasi({ sku: pesanSkuKembar(sku) });
    throw e;
  }
}

/** Mengubah data barang tanpa menyentuh stok (FR-INV-04). `gambar` undefined = pertahankan, null = hapus, string = ganti. */
export async function ubahBarang(id: number, d: DataBarangUbah, gambar?: string | null): Promise<boolean> {
  const sku = normalisasiSku(d.sku);
  if (!(await prisma.product.findUnique({ where: { id }, select: { id: true } }))) return false;
  await pastikanKategoriAda(d.categoryId);

  const kembar = await prisma.product.findUnique({ where: { sku }, select: { id: true } });
  if (kembar && kembar.id !== id) throw new GalatValidasi({ sku: pesanSkuKembar(sku) });

  try {
    await prisma.product.update({
      where: { id },
      data: {
        sku,
        nama: d.nama,
        categoryId: d.categoryId,
        merek: d.merek,
        spesifikasi: d.spesifikasi || null,
        lokasiRak: d.lokasiRak || null,
        garansiBulan: d.garansiBulan,
        hargaBeli: d.hargaBeli,
        hargaJual: d.hargaJual,
        stokMinimum: d.stokMinimum,
        ...(gambar !== undefined ? { gambar } : {}),
      },
    });
  } catch (e) {
    if (kodePrisma(e) === "P2002") throw new GalatValidasi({ sku: pesanSkuKembar(sku) });
    throw e;
  }
  return true;
}

/** Nonaktifkan atau aktifkan kembali barang (FR-INV-05). Barang tidak pernah dihapus (BR-05). */
export async function ubahStatusBarang(id: number, aktif: boolean): Promise<boolean> {
  const hasil = await prisma.product.updateMany({ where: { id }, data: { aktif } });
  return hasil.count > 0;
}

export async function penyesuaianStok(
  id: number,
  p: { stokSistem: number; stokBaru: number; alasan: string },
  userId: number,
): Promise<boolean> {
  try {
    await prisma.$transaction(async (tx) => {
      const barang = await tx.product.findUnique({ where: { id }, select: { aktif: true } });
      if (!barang) throw new BarangTidakDitemukanError();
      if (!barang.aktif) {
        throw new GalatValidasi({ _nonaktif: "Barang nonaktif. Aktifkan dulu sebelum menyesuaikan stok." });
      }
      await sesuaikanStok(tx, { productId: id, ...p, userId });
    });
    return true;
  } catch (e) {
    if (e instanceof BarangTidakDitemukanError) return false;
    if (e instanceof SelisihNolError) {
      throw new GalatValidasi({
        stokBaru: "Stok hasil hitung sama dengan stok di sistem. Tidak ada yang perlu disesuaikan.",
      });
    }
    if (e instanceof StokBerubahError) {
      throw new GalatValidasi({
        _umum: `Stok barang berubah menjadi ${e.stokSekarang} sejak halaman dibuka. Hitung ulang, lalu coba lagi.`,
      });
    }
    throw e;
  }
}

/** Riwayat mutasi stok, terbaru di atas (FR-INV-08). */
export async function mutasiBarang(productId: number, halaman: number) {
  const total = await prisma.stockMovement.count({ where: { productId } });
  const info = hitungHalaman(total, halaman);
  const items = await prisma.stockMovement.findMany({
    where: { productId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: info.lewati,
    take: 20,
    include: { user: { select: { nama: true } } },
  });

  // Kolom Referensi menampilkan nomor dokumennya (transaksi penjualan atau PO).
  const idSale = items.filter((m) => m.refTipe === "sale" && m.refId !== null).map((m) => m.refId!);
  const nomorSale = new Map<number, string>();
  if (idSale.length > 0) {
    const sales = await prisma.sale.findMany({ where: { id: { in: idSale } }, select: { id: true, nomor: true } });
    for (const s of sales) nomorSale.set(s.id, s.nomor);
  }
  const idPo = items.filter((m) => m.refTipe === "purchase_order" && m.refId !== null).map((m) => m.refId!);
  const nomorPo = new Map<number, string>();
  if (idPo.length > 0) {
    const po = await prisma.purchaseOrder.findMany({ where: { id: { in: idPo } }, select: { id: true, nomor: true } });
    for (const p of po) nomorPo.set(p.id, p.nomor);
  }
  return {
    items: items.map((m) => ({
      ...m,
      refNomor: m.refId === null ? undefined : (m.refTipe === "sale" ? nomorSale : nomorPo).get(m.refId),
    })),
    info,
  };
}

// ---------- Kategori ----------

export async function semuaKategori() {
  return prisma.category.findMany({ orderBy: { nama: "asc" }, select: { id: true, nama: true } });
}

export async function daftarKategori() {
  const baris = await prisma.category.findMany({
    orderBy: { nama: "asc" },
    select: { id: true, nama: true, _count: { select: { products: true } } },
  });
  return baris.map((k) => ({ id: k.id, nama: k.nama, jumlahBarang: k._count.products }));
}

async function pastikanNamaKategoriBebas(nama: string, kecualiId?: number): Promise<void> {
  const kembar = await prisma.category.findFirst({
    where: { nama: { equals: nama, mode: "insensitive" }, ...(kecualiId ? { NOT: { id: kecualiId } } : {}) },
    select: { id: true },
  });
  if (kembar) throw new GalatValidasi({ nama: `Kategori ${nama} sudah ada. Gunakan nama yang berbeda.` });
}

export async function buatKategori(nama: string): Promise<void> {
  await pastikanNamaKategoriBebas(nama);
  try {
    await prisma.category.create({ data: { nama } });
  } catch (e) {
    if (kodePrisma(e) === "P2002") throw new GalatValidasi({ nama: `Kategori ${nama} sudah ada. Gunakan nama yang berbeda.` });
    throw e;
  }
}

export async function ubahKategori(id: number, nama: string): Promise<boolean> {
  if (!(await prisma.category.findUnique({ where: { id }, select: { id: true } }))) return false;
  await pastikanNamaKategoriBebas(nama, id);
  try {
    await prisma.category.update({ where: { id }, data: { nama } });
  } catch (e) {
    if (kodePrisma(e) === "P2002") throw new GalatValidasi({ nama: `Kategori ${nama} sudah ada. Gunakan nama yang berbeda.` });
    throw e;
  }
  return true;
}

export type HasilHapusKategori = { hasil: "terhapus" } | { hasil: "tidak-ada" } | { hasil: "dipakai"; jumlah: number };

/** Kategori yang masih dipakai barang tidak boleh dihapus (BR-14). */
export async function hapusKategori(id: number): Promise<HasilHapusKategori> {
  const k = await prisma.category.findUnique({ where: { id }, select: { _count: { select: { products: true } } } });
  if (!k) return { hasil: "tidak-ada" };
  if (k._count.products > 0) return { hasil: "dipakai", jumlah: k._count.products };
  try {
    await prisma.category.delete({ where: { id } });
  } catch (e) {
    // Barang ditambahkan ke kategori ini tepat setelah pemeriksaan: batas kunci asing yang menolak.
    if (kodePrisma(e) === "P2003") return { hasil: "dipakai", jumlah: 1 };
    throw e;
  }
  return { hasil: "terhapus" };
}
