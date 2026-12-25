import { JENIS_MUTASI, MAKS_UANG, STATUS_PO } from "../../config/constants.js";
import { GalatValidasi } from "../../lib/galat.js";
import { prisma } from "../../lib/prisma.js";
import { nomorBerikutnya } from "../shared/document-number.service.js";
import { type Tx, tambahStok } from "../shared/stock.service.js";

// Aturan bisnis pembelian (BR-02, BR-03, BR-08, BR-12). Perpindahan status memakai update bersyarat (ADR-009).

export interface ItemPO {
  productId: number;
  qty: number;
  hargaBeli: number;
}

export interface DataPO {
  supplierId: number;
  tanggal?: Date;
  catatan?: string;
  items: ItemPO[];
}

export class StatusPoError extends Error {
  constructor(pesan: string) {
    super(pesan);
    this.name = "StatusPoError";
  }
}

const tolak = (kolom: string, pesan: string): never => {
  throw new GalatValidasi({ [kolom]: pesan });
};

/** Memeriksa item, menggabungkan barang yang sama, dan menghitung subtotal serta total. */
function susunItem(items: ItemPO[]) {
  if (items.length === 0) tolak("items", "PO belum punya barang. Tambahkan minimal satu barang.");
  const peta = new Map<number, ItemPO>();
  for (const i of items) {
    if (!Number.isInteger(i.qty) || i.qty < 1) tolak("items", "Jumlah harus berupa bilangan bulat, minimal 1.");
    if (!Number.isInteger(i.hargaBeli) || i.hargaBeli < 0) tolak("items", "Harga beli harus berupa bilangan bulat, minimal 0.");
    const ada = peta.get(i.productId);
    if (ada) ada.qty += i.qty;
    else peta.set(i.productId, { ...i });
  }
  const baris = [...peta.values()].map((i) => ({ ...i, subtotal: i.qty * i.hargaBeli }));
  const total = baris.reduce((t, b) => t + b.subtotal, 0);
  if (total > MAKS_UANG) tolak("items", "Total PO melebihi Rp 2.000.000.000. Kurangi jumlah barang.");
  return { baris, total };
}

async function pastikanAktif(tx: Tx, supplierId: number, productIds: number[]): Promise<void> {
  const supplier = await tx.supplier.findUnique({ where: { id: supplierId }, select: { aktif: true } });
  if (!supplier?.aktif) tolak("supplierId", "Pilih supplier yang aktif.");
  const jumlah = await tx.product.count({ where: { id: { in: productIds }, aktif: true } });
  if (jumlah !== productIds.length) tolak("items", "Ada barang yang tidak tersedia. Hapus dari PO.");
}

export function buatPO(d: DataPO, userId: number): Promise<number> {
  const { baris, total } = susunItem(d.items);
  const tanggal = d.tanggal ?? new Date();
  return prisma.$transaction(async (tx) => {
    await pastikanAktif(tx, d.supplierId, baris.map((b) => b.productId));
    const po = await tx.purchaseOrder.create({
      data: {
        nomor: await nomorBerikutnya(tx, "PO"),
        supplierId: d.supplierId,
        tanggal,
        catatan: d.catatan || null,
        total,
        dibuatOleh: userId,
        items: { create: baris },
      },
      select: { id: true },
    });
    return po.id;
  });
}

export async function ubahDraft(id: number, d: DataPO): Promise<void> {
  const { baris, total } = susunItem(d.items);
  await prisma.$transaction(async (tx) => {
    await pastikanAktif(tx, d.supplierId, baris.map((b) => b.productId));
    const hasil = await tx.purchaseOrder.updateMany({
      where: { id, status: STATUS_PO.DRAFT },
      data: { supplierId: d.supplierId, tanggal: d.tanggal, catatan: d.catatan || null, total },
    });
    if (hasil.count === 0) throw new StatusPoError("PO hanya bisa diubah selama masih Draft.");
    await tx.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: id } });
    await tx.purchaseOrderItem.createMany({ data: baris.map((b) => ({ ...b, purchaseOrderId: id })) });
  });
}

export async function pesanPO(id: number): Promise<void> {
  const hasil = await prisma.purchaseOrder.updateMany({
    where: { id, status: STATUS_PO.DRAFT },
    data: { status: STATUS_PO.DIPESAN },
  });
  if (hasil.count === 0) throw new StatusPoError("Hanya PO Draft yang bisa dipesan.");
}

/** Menerima seluruh barang satu kali (BR-03). Mengembalikan jumlah jenis barang yang stoknya bertambah. */
export function terimaPO(id: number, userId: number): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const hasil = await tx.purchaseOrder.updateMany({
      where: { id, status: STATUS_PO.DIPESAN },
      data: { status: STATUS_PO.DITERIMA, diterimaOleh: userId, diterimaPada: new Date() },
    });
    if (hasil.count === 0) throw new StatusPoError("PO sudah diterima atau dibatalkan, atau belum dipesan.");

    // Urut productId: urutan kunci sama dengan penjualan, mencegah deadlock.
    const items = await tx.purchaseOrderItem.findMany({ where: { purchaseOrderId: id }, orderBy: { productId: "asc" } });
    for (const i of items) {
      await tambahStok(tx, {
        productId: i.productId,
        qty: i.qty,
        jenis: JENIS_MUTASI.PEMBELIAN,
        userId,
        refTipe: "purchase_order",
        refId: id,
      });
    }
    return items.length;
  });
}

export async function batalkanPO(id: number, alasan: string, userId: number): Promise<void> {
  const teks = alasan.trim();
  if (!teks) tolak("alasan", "Alasan wajib diisi.");
  const hasil = await prisma.purchaseOrder.updateMany({
    where: { id, status: { in: [STATUS_PO.DRAFT, STATUS_PO.DIPESAN] } },
    data: { status: STATUS_PO.DIBATALKAN, alasanBatal: teks, dibatalkanOleh: userId, dibatalkanPada: new Date() },
  });
  if (hasil.count === 0) throw new StatusPoError("PO ini tidak bisa dibatalkan.");
}
