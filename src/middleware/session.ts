import type { Request } from "express";
import session from "express-session";
import { env } from "../config/env.js";

declare module "express-session" {
  interface SessionData {
    userId?: number;
    csrfToken?: string;
  }
}

export const NAMA_COOKIE_SESI = "partku.sid";

/**
 * Sesi login (FR-AUTH-01, NFR-SEC-04). Cookie HttpOnly dan SameSite=Lax; Secure otomatis bila diakses lewat HTTPS
 * (toko yang memakai http di jaringan lokal tetap bisa masuk). Berakhir setelah SESSION_TIMEOUT_MENIT tanpa aktivitas
 * (rolling). Penyimpanan di memori: sesi hilang saat server dimulai ulang; cukup untuk demo (lihat 05 §9).
 */
export function sesi() {
  return session({
    name: NAMA_COOKIE_SESI,
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: "auto",
      maxAge: env.SESSION_TIMEOUT_MENIT * 60_000,
    },
  });
}

export function ganti(req: Request): Promise<void> {
  return new Promise((ok, gagal) => req.session.regenerate((e) => (e ? gagal(e) : ok())));
}

export function simpan(req: Request): Promise<void> {
  return new Promise((ok, gagal) => req.session.save((e) => (e ? gagal(e) : ok())));
}

export function hapus(req: Request): Promise<void> {
  return new Promise((ok, gagal) => req.session.destroy((e) => (e ? gagal(e) : ok())));
}
