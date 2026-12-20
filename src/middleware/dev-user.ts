import type { RequestHandler } from "express";
import { env } from "../config/env.js";
import { ROLE, type Role } from "../config/constants.js";

export interface PenggunaSesi {
  id: number;
  nama: string;
  role: Role;
  /** Label peran untuk tampilan. */
  peran: string;
}

if (env.NODE_ENV === "production") {
  throw new Error("dev-user.ts masih dipakai: selesaikan login (KTA-04) sebelum menjalankan di production.");
}

// SEMENTARA, sampai KTA-04 (login dan sesi): pengguna tiruan supaya shell dan menu per peran bisa dilihat.
// Pilih peran lewat DEV_ROLE di .env. Hapus berkas ini dan ganti dengan requireLogin saat login selesai.
export const devUser: RequestHandler = (_req, res, next) => {
  const pengguna: PenggunaSesi =
    env.DEV_ROLE === ROLE.KASIR
      ? { id: 2, nama: "Kasir 1", role: ROLE.KASIR, peran: "Kasir" }
      : { id: 1, nama: "Admin Toko", role: ROLE.ADMIN, peran: "Admin" };
  res.locals.user = pengguna;
  next();
};
