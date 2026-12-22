import type { RequestHandler, Response } from "express";
import { hanyaAdmin } from "../config/akses.js";
import { ROLE, type Role } from "../config/constants.js";
import { prisma } from "../lib/prisma.js";
import { renderGalat } from "./errors.js";
import { NAMA_COOKIE_SESI, hapus } from "./session.js";

export interface PenggunaSesi {
  id: number;
  nama: string;
  role: Role;
  /** Label peran untuk tampilan. */
  peran: string;
}

const LABEL_PERAN: Record<Role, string> = { admin: "Admin", kasir: "Kasir" };

function adalahPeran(nilai: string): nilai is Role {
  return nilai === ROLE.ADMIN || nilai === ROLE.KASIR;
}

export function penggunaDari(res: Response): PenggunaSesi | undefined {
  return res.locals.user as PenggunaSesi | undefined;
}

/**
 * Memuat pengguna dari sesi di setiap permintaan. Pengguna dibaca dari basis data (bukan disalin ke sesi) supaya
 * akun yang dinonaktifkan Admin langsung kehilangan akses, tanpa menunggu sesinya berakhir.
 */
export const muatPengguna: RequestHandler = async (req, res, next) => {
  const id = req.session?.userId;
  if (!id) return next();

  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, nama: true, role: true, aktif: true } });
  if (!user || !user.aktif || !adalahPeran(user.role)) {
    await hapus(req);
    res.clearCookie(NAMA_COOKIE_SESI);
    return next();
  }

  const pengguna: PenggunaSesi = { id: user.id, nama: user.nama, role: user.role, peran: LABEL_PERAN[user.role] };
  res.locals.user = pengguna;
  next();
};

/** Pengguna belum login diarahkan ke login (FR-AUTH-03). Halaman terproteksi tidak boleh disimpan cache (TC-AUTH-05). */
export const wajibLogin: RequestHandler = (_req, res, next) => {
  if (!penggunaDari(res)) return res.redirect("/login");
  res.set("Cache-Control", "no-store");
  next();
};

/** Akses di luar peran menghasilkan halaman 403, diperiksa di server (FR-AUTH-03, NFR-SEC-02). */
export function wajibPeran(...diizinkan: Role[]): RequestHandler {
  return (_req, res, next) => {
    const pengguna = penggunaDari(res);
    if (!pengguna || !diizinkan.includes(pengguna.role)) return renderGalat(res, 403);
    next();
  };
}

/** Pagar menurut alamat (config/akses.ts): Kasir tidak bisa membuka alamat khusus Admin walau modulnya belum dibuat. */
export const batasiPerPeran: RequestHandler = (req, res, next) => {
  if (hanyaAdmin(req.path)) return wajibPeran(ROLE.ADMIN)(req, res, next);
  next();
};
