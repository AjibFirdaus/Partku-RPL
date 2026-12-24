import crypto from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { GalatValidasi } from "./galat.js";

// Gambar barang (product image): satu berkas lokal di public/uploads/products.
// Nama berkas dibuat sendiri (UUID), tipe ditentukan dari isi berkas, bukan dari nama atau MIME kiriman.

export const BATAS_GAMBAR_BYTE = 2 * 1024 * 1024;
export const AWALAN_URL_GAMBAR = "/uploads/products/";
const DIREKTORI_GAMBAR = path.resolve(import.meta.dirname, "../../public/uploads/products");

export type EkstensiGambar = "jpg" | "png" | "webp";

export const PESAN_GAMBAR_TERLALU_BESAR = "Ukuran gambar maksimal 2 MB. Perkecil berkasnya lalu unggah lagi.";
export const PESAN_GAMBAR_TIDAK_VALID = "Gambar harus berupa JPG, PNG, atau WebP. Pilih berkas lain.";

function tipeDariIsi(isi: Buffer): EkstensiGambar | null {
  if (isi.length >= 3 && isi[0] === 0xff && isi[1] === 0xd8 && isi[2] === 0xff) return "jpg";
  if (
    isi.length >= 8 &&
    isi.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "png";
  }
  if (
    isi.length >= 12 &&
    isi.subarray(0, 4).toString("ascii") === "RIFF" &&
    isi.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

/** Memeriksa ukuran dan isi berkas. Melempar GalatValidasi pada kolom `gambar` bila tidak sah. */
export function periksaGambar(isi: Buffer): EkstensiGambar {
  if (isi.length > BATAS_GAMBAR_BYTE) throw new GalatValidasi({ gambar: PESAN_GAMBAR_TERLALU_BESAR });
  const ext = tipeDariIsi(isi);
  if (!ext) throw new GalatValidasi({ gambar: PESAN_GAMBAR_TIDAK_VALID });
  return ext;
}

/** Menyimpan berkas ke public/uploads/products dan mengembalikan URL relatif untuk kolom Product.gambar. */
export async function simpanGambar(isi: Buffer, ext: EkstensiGambar): Promise<string> {
  await mkdir(DIREKTORI_GAMBAR, { recursive: true });
  const nama = `${crypto.randomUUID()}.${ext}`;
  await writeFile(path.join(DIREKTORI_GAMBAR, nama), isi);
  return `${AWALAN_URL_GAMBAR}${nama}`;
}

/** Menghapus berkas lama. Aman dipanggil untuk nilai kosong atau path di luar folder unggahan (diabaikan). */
export async function hapusGambar(url: string | null | undefined): Promise<void> {
  if (!url || !url.startsWith(AWALAN_URL_GAMBAR)) return;
  const nama = url.slice(AWALAN_URL_GAMBAR.length);
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(nama)) return;
  try {
    await unlink(path.join(DIREKTORI_GAMBAR, nama));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
}
