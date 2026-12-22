import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { wajibLogin } from "../../middleware/auth.js";
import { csrf } from "../../middleware/csrf.js";
import { PESAN_TERLALU_BANYAK, prosesLogin, prosesLogout, tampilkanLogin } from "./auth.controller.js";

export interface OpsiAuth {
  /** Percobaan login gagal yang diizinkan per IP per menit (05 §9: 5). */
  batasLogin: number;
}

export function buatAuthRoutes({ batasLogin }: OpsiAuth): Router {
  const router = Router();

  // Hanya percobaan yang gagal (status 400 ke atas) dihitung, jadi login yang berhasil tidak menghabiskan jatah,
  // termasuk bila banyak pengguna toko berbagi satu alamat IP.
  const pembatas = rateLimit({
    windowMs: 60_000,
    limit: batasLogin,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    handler: (_req, res) => {
      res.status(429).render("pages/auth/login", { pageTitle: "Masuk", galat: PESAN_TERLALU_BANYAK, username: "" });
    },
  });

  router.get("/login", csrf, tampilkanLogin);
  router.post("/login", csrf, pembatas, prosesLogin);
  router.post("/logout", wajibLogin, csrf, prosesLogout);
  return router;
}
