import { z } from "zod";
import { MAKS_UANG } from "../config/constants.js";

/**
 * Bilangan bulat dari kolom formulir (BR-12). Kolom kosong, negatif, desimal, atau huruf ditolak dengan pesan yang
 * menyebut cara memperbaikinya. Sengaja tidak memakai z.coerce.number(): kolom kosong akan diam-diam menjadi 0.
 */
export function bilanganBulat(label: string, opsi: { uang?: boolean } = {}) {
  const wajib = `${label} wajib diisi.`;
  return z
    .string({ error: wajib })
    .trim()
    .min(1, wajib)
    .regex(/^\d+$/, `${label} harus berupa bilangan bulat, minimal 0.`)
    .transform((s) => Number(s))
    .refine((n) => n <= MAKS_UANG, `${label} paling besar ${opsi.uang ? "Rp " : ""}${MAKS_UANG.toLocaleString("id-ID")}.`);
}

/** Pesan pertama per kolom, untuk ditampilkan di bawah kolomnya. */
export function petaGalat(error: z.ZodError): Record<string, string> {
  const peta: Record<string, string> = {};
  for (const isu of error.issues) {
    const kolom = String(isu.path[0] ?? "_umum");
    peta[kolom] ??= isu.message;
  }
  return peta;
}
