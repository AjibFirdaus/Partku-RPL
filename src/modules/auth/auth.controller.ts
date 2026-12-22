import type { Request, Response } from "express";
import { halamanUtama } from "../../config/menu.js";
import { penggunaDari } from "../../middleware/auth.js";
import { NAMA_COOKIE_SESI, ganti, hapus, simpan } from "../../middleware/session.js";
import { skemaLogin } from "./auth.schema.js";
import { verifikasiLogin } from "./auth.service.js";

const HALAMAN_LOGIN = "pages/auth/login";
// Pesan umum: tidak menyebut mana yang salah (FR-AUTH-02).
const PESAN_SALAH = "Username atau password salah.";
const PESAN_KOSONG = "Isi username dan password.";
export const PESAN_TERLALU_BANYAK = "Terlalu banyak percobaan. Coba lagi dalam 1 menit.";

function sudahMasuk(res: Response): string | null {
  const pengguna = penggunaDari(res);
  return pengguna ? halamanUtama(pengguna.role) : null;
}

export function tampilkanLogin(_req: Request, res: Response): void {
  const tujuan = sudahMasuk(res);
  if (tujuan) return res.redirect(tujuan);
  res.render(HALAMAN_LOGIN, { pageTitle: "Masuk", username: "" });
}

export async function prosesLogin(req: Request, res: Response): Promise<void> {
  const tujuan = sudahMasuk(res);
  if (tujuan) return res.redirect(tujuan);

  const kiriman = skemaLogin.safeParse(req.body ?? {});
  if (!kiriman.success) {
    const username = typeof req.body?.username === "string" ? req.body.username : "";
    res.status(400).render(HALAMAN_LOGIN, { pageTitle: "Masuk", galat: PESAN_KOSONG, username });
    return;
  }

  const pengguna = await verifikasiLogin(kiriman.data.username, kiriman.data.password);
  if (!pengguna) {
    // Isian password tidak dikirim balik, jadi kolomnya kosong.
    res.status(401).render(HALAMAN_LOGIN, { pageTitle: "Masuk", galat: PESAN_SALAH, username: kiriman.data.username });
    return;
  }

  // ID sesi diganti saat masuk supaya ID sebelum login tidak bisa dipakai penyerang (session fixation).
  await ganti(req);
  req.session.userId = pengguna.id;
  await simpan(req);
  res.redirect(halamanUtama(pengguna.role));
}

export async function prosesLogout(req: Request, res: Response): Promise<void> {
  await hapus(req);
  res.clearCookie(NAMA_COOKIE_SESI);
  res.redirect("/login");
}
