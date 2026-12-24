import { z } from "zod";
import { bilanganBulat } from "../../lib/validasi.js";

// Validasi formulir barang: 08-page-specs.md P04, BR-06, BR-12.
const dasarBarang = {
  sku: z
    .string({ error: "SKU wajib diisi." })
    .trim()
    .min(1, "SKU wajib diisi.")
    .max(30, "SKU maksimal 30 karakter. Perpendek kodenya."),
  nama: z
    .string({ error: "Nama barang wajib diisi." })
    .trim()
    .min(1, "Nama barang wajib diisi.")
    .max(150, "Nama barang maksimal 150 karakter."),
  categoryId: z.string({ error: "Pilih kategori." }).regex(/^\d+$/, "Pilih kategori.").transform(Number),
  merek: z
    .string({ error: "Merek wajib diisi." })
    .trim()
    .min(1, "Merek wajib diisi.")
    .max(60, "Merek maksimal 60 karakter."),
  spesifikasi: z.string().trim().max(255, "Spesifikasi maksimal 255 karakter.").default(""),
  lokasiRak: z.string().trim().max(20, "Lokasi rak maksimal 20 karakter.").default(""),
  garansiBulan: bilanganBulat("Masa garansi"),
  hargaBeli: bilanganBulat("Harga beli", { uang: true }),
  hargaJual: bilanganBulat("Harga jual", { uang: true }),
  stokMinimum: bilanganBulat("Stok minimum"),
};

/** Stok awal hanya ada saat tambah; formulir ubah tidak boleh mengubah stok (FR-INV-04). */
export const skemaBarangTambah = z.object({ ...dasarBarang, stokAwal: bilanganBulat("Stok awal") });
export const skemaBarangUbah = z.object(dasarBarang);

export type DataBarangTambah = z.output<typeof skemaBarangTambah>;
export type DataBarangUbah = z.output<typeof skemaBarangUbah>;

export const skemaPenyesuaian = z.object({
  stokSistem: bilanganBulat("Stok di sistem"),
  stokBaru: bilanganBulat("Stok hasil hitung"),
  alasan: z
    .string({ error: "Alasan wajib diisi. Tulis penyebab selisihnya, misalnya rusak saat bongkar." })
    .trim()
    .min(1, "Alasan wajib diisi. Tulis penyebab selisihnya, misalnya rusak saat bongkar.")
    .max(200, "Alasan maksimal 200 karakter."),
});

export const skemaKategori = z.object({
  nama: z
    .string({ error: "Nama kategori wajib diisi." })
    .trim()
    .min(1, "Nama kategori wajib diisi.")
    .max(60, "Nama kategori maksimal 60 karakter."),
});

// ---------- Filter daftar barang (query string). Nilai yang tidak dikenal diabaikan, bukan galat. ----------
export const STATUS_FILTER = ["aman", "menipis", "habis", "nonaktif"] as const;
export type StatusFilter = (typeof STATUS_FILTER)[number];
export const KOLOM_URUT = ["nama", "stok", "hargaJual"] as const;
export type KolomUrut = (typeof KOLOM_URUT)[number];

export interface FilterBarang {
  q: string;
  kategori?: number;
  status?: StatusFilter;
  halaman: number;
  urut: KolomUrut;
  arah: "asc" | "desc";
}

function teks(v: unknown, maks = 100): string {
  return typeof v === "string" ? v.trim().slice(0, maks) : "";
}

export function bacaFilterBarang(query: Record<string, unknown>): FilterBarang {
  const kategori = /^\d+$/.test(teks(query.kategori)) ? Number(query.kategori) : undefined;
  const status = (STATUS_FILTER as readonly string[]).includes(teks(query.status))
    ? (teks(query.status) as StatusFilter)
    : undefined;
  const urut = (KOLOM_URUT as readonly string[]).includes(teks(query.urut)) ? (teks(query.urut) as KolomUrut) : "nama";
  const halaman = /^\d+$/.test(teks(query.hal)) ? Math.max(1, Number(query.hal)) : 1;
  return { q: teks(query.q), kategori, status, halaman, urut, arah: teks(query.arah) === "desc" ? "desc" : "asc" };
}
