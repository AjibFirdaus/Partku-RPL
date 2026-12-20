// Konstanta status dan batas (pengganti enum basis data, lihat 05 §6.2 dan ADR-006).

export const ROLE = { ADMIN: "admin", KASIR: "kasir" } as const;
export type Role = (typeof ROLE)[keyof typeof ROLE];

export const STATUS_PO = {
  DRAFT: "draft",
  DIPESAN: "dipesan",
  DITERIMA: "diterima",
  DIBATALKAN: "dibatalkan",
} as const;

export const STATUS_PENJUALAN = { SELESAI: "selesai", VOID: "void" } as const;

export const JENIS_MUTASI = {
  STOK_AWAL: "stok_awal",
  PEMBELIAN: "pembelian",
  PENJUALAN: "penjualan",
  VOID: "void",
  PENYESUAIAN: "penyesuaian",
} as const;

/** Batas nilai uang per angka (BR-12): bilangan bulat 32-bit. */
export const MAKS_UANG = 2_000_000_000;

export const ZONA_WAKTU = "Asia/Jakarta";
