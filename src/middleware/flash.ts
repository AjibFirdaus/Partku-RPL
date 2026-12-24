import type { Request, RequestHandler } from "express";

export type JenisFlash = "ok" | "warn" | "bad";

declare module "express-session" {
  interface SessionData {
    flash?: { jenis: JenisFlash; teks: string };
  }
}

/** Pesan hasil singkat untuk halaman berikutnya (toast): hasil dalam bentuk lampau, misalnya "Barang disimpan." */
export function setFlash(req: Request, jenis: JenisFlash, teks: string): void {
  req.session.flash = { jenis, teks };
}

/** Memindahkan pesan dari sesi ke template sekali saja. */
export const bacaFlash: RequestHandler = (req, res, next) => {
  if (req.session?.flash) {
    res.locals.flash = req.session.flash;
    delete req.session.flash;
  }
  next();
};
