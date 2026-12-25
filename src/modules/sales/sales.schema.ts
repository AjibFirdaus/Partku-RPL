import { MAKS_UANG } from "../../config/constants.js";
import { tanggalIso } from "../../lib/format.js";
import { bilanganBulat } from "../../lib/validasi.js";
import type { ItemKeranjang } from "./sales.service.js";

const PESAN_KEDALUWARSA =
  "Halaman Kasir sudah kedaluwarsa. Muat ulang halaman, lalu coba lagi.";
const MAKS_BARIS = 100;

const daftar = (v: unknown): string[] =>
  v === undefined ? [] : Array.isArray(v) ? v.map(String) : [String(v)];

export interface DataKirim {
  tokenKirim: string;
  bayar: number;
  items: ItemKeranjang[];
}

/** Membaca kiriman form Kasir (productId[], qty[], bayar, tokenKirim). Mengembalikan pesan yang menyebut cara memperbaiki. */
export function bacaKirim(
  body: Record<string, unknown>,
): { ok: true; data: DataKirim } | { ok: false; pesan: string } {
  const token = typeof body.tokenKirim === "string" ? body.tokenKirim : "";
  if (!/^[a-f0-9]{32}$/.test(token))
    return { ok: false, pesan: PESAN_KEDALUWARSA };

  const ids = daftar(body.productId);
  const jumlah = daftar(body.qty);
  if (ids.length === 0)
    return {
      ok: false,
      pesan: "Keranjang masih kosong. Cari barang lalu tambahkan ke keranjang.",
    };
  if (ids.length !== jumlah.length || ids.length > MAKS_BARIS)
    return { ok: false, pesan: PESAN_KEDALUWARSA };

  const items: ItemKeranjang[] = [];
  for (let i = 0; i < ids.length; i++) {
    if (!/^\d+$/.test(ids[i]!)) return { ok: false, pesan: PESAN_KEDALUWARSA };
    if (!/^\d+$/.test(jumlah[i]!) || Number(jumlah[i]) < 1) {
      return {
        ok: false,
        pesan: "Jumlah harus berupa bilangan bulat, minimal 1.",
      };
    }
    items.push({ productId: Number(ids[i]), qty: Number(jumlah[i]) });
  }

  const bayar = bilanganBulat("Jumlah bayar", { uang: true }).safeParse(
    body.bayar,
  );
  if (!bayar.success)
    return {
      ok: false,
      pesan: bayar.error.issues[0]?.message ?? "Jumlah bayar tidak valid.",
    };
  return { ok: true, data: { tokenKirim: token, bayar: bayar.data, items } };
}

/** Item keranjang dari kiriman yang mungkin tidak lengkap, untuk mengisi ulang halaman setelah galat. */
export function itemLonggar(body: Record<string, unknown>): ItemKeranjang[] {
  const ids = daftar(body.productId);
  const jumlah = daftar(body.qty);
  const items: ItemKeranjang[] = [];
  for (let i = 0; i < Math.min(ids.length, jumlah.length, MAKS_BARIS); i++) {
    if (
      /^\d+$/.test(ids[i]!) &&
      /^\d+$/.test(jumlah[i]!) &&
      Number(jumlah[i]) >= 1 &&
      Number(jumlah[i]) <= MAKS_UANG
    ) {
      items.push({ productId: Number(ids[i]), qty: Number(jumlah[i]) });
    }
  }
  return items;
}

// ---------- Filter riwayat penjualan (P13) ----------
export interface FilterRiwayat {
  tanggal: string;
  kasir?: number;
  status?: "selesai" | "void";
  halaman: number;
}

const teks = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function bacaFilterRiwayat(
  query: Record<string, unknown>,
  hariIni: string,
): FilterRiwayat {
  const t = teks(query.tanggal);
  const d = new Date(`${t}T12:00:00+07:00`);
  const sah =
    /^\d{4}-\d{2}-\d{2}$/.test(t) &&
    !Number.isNaN(d.getTime()) &&
    tanggalIso(d) === t;
  const status = teks(query.status);
  return {
    tanggal: sah ? t : hariIni,
    kasir: /^\d+$/.test(teks(query.kasir)) ? Number(query.kasir) : undefined,
    status: status === "selesai" || status === "void" ? status : undefined,
    halaman: /^\d+$/.test(teks(query.hal)) ? Math.max(1, Number(query.hal)) : 1,
  };
}
