import crypto from "node:crypto";
import type { RequestHandler } from "express";
import { renderGalat } from "./errors.js";

// Perlindungan CSRF (NFR-SEC-03): token sinkron yang disimpan di sesi, dikirim lewat kolom tersembunyi `_csrf`
// (atau header `x-csrf-token`) pada setiap permintaan yang mengubah data. Tanpa paket tambahan karena sesi sudah ada;
// paket double-submit memerlukan cookie berawalan __Host- yang hanya jalan lewat HTTPS, sedangkan toko memakai http.
// Token dibuat ulang setiap sesi baru (termasuk setelah login, karena ID sesi diganti).

const METODE_AMAN = new Set(["GET", "HEAD", "OPTIONS"]);

function sama(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** Menyediakan `csrfToken` untuk template. Membuat token baru bila sesi belum punya. */
export const siapkanCsrf: RequestHandler = (req, res, next) => {
  req.session.csrfToken ??= crypto.randomBytes(32).toString("hex");
  res.locals.csrfToken = req.session.csrfToken;
  next();
};

/** Menolak (403) permintaan pengubah data yang tokennya tidak ada atau tidak cocok. */
export const periksaCsrf: RequestHandler = (req, res, next) => {
  if (METODE_AMAN.has(req.method)) return next();
  const kiriman = typeof req.body?._csrf === "string" ? req.body._csrf : (req.get("x-csrf-token") ?? "");
  const token = req.session.csrfToken ?? "";
  if (!token || !sama(kiriman, token)) return renderGalat(res, "csrf");
  next();
};

export const csrf: RequestHandler[] = [siapkanCsrf, periksaCsrf];
