import crypto from "node:crypto";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import compression from "compression";
import express, { type Response } from "express";
import helmet from "helmet";
import nunjucks from "nunjucks";
import { env } from "./config/env.js";
import { halamanUtama } from "./config/menu.js";
import { BADGES } from "./lib/badges.js";
import { angka, rupiah, tanggal, tanggalJam } from "./lib/format.js";
import { icon } from "./lib/icons.js";
import { prisma } from "./lib/prisma.js";
import { batasiPerPeran, muatPengguna, penggunaDari, wajibLogin } from "./middleware/auth.js";
import { csrf } from "./middleware/csrf.js";
import { penangananGalat, tidakDitemukan } from "./middleware/errors.js";
import { sesi } from "./middleware/session.js";
import { shellLocals } from "./middleware/shell.js";
import { buatAuthRoutes } from "./modules/auth/auth.routes.js";
import { devRoutes } from "./modules/dev/dev.routes.js";
import { bacaFlash } from "./middleware/flash.js";
import { inventoryRoutes } from "./modules/inventory/inventory.routes.js";
import { unggahGambarBarang } from "./modules/inventory/inventory.upload.js";
import { dashboardRoutes } from "./modules/reports/dashboard.routes.js";
import { salesRoutes } from "./modules/sales/sales.routes.js";
import { purchasingRoutes } from "./modules/purchasing/purchasing.routes.js";
import { usersRoutes } from "./modules/users/users.routes.js";


export interface OpsiApp {
  /** Percobaan login gagal per IP per menit. Bawaan 5 (05 §9). */
  batasLogin?: number;
}

export function createApp({ batasLogin = 5 }: OpsiApp = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", "loopback");

  // Template Nunjucks: autoescape tetap aktif, filter "safe" tidak dipakai untuk input pengguna (NFR-SEC-03).
  const njk = nunjucks.configure(path.resolve(import.meta.dirname, "views"), {
    autoescape: true,
    express: app,
    noCache: env.NODE_ENV !== "production",
  });
  app.set("view engine", "njk");
  njk.addGlobal("icon", icon);
  njk.addGlobal("BADGES", BADGES);
  njk.addFilter("rupiah", rupiah);
  njk.addFilter("angka", angka);
  njk.addFilter("tanggal", tanggal);
  njk.addFilter("tanggalJam", tanggalJam);

  // Keamanan: nonce per permintaan untuk skrip tema di <head>. upgrade-insecure-requests dimatikan
  // supaya toko yang membuka lewat http di jaringan lokal tidak kehilangan CSS dan skripnya.
  app.use((_req, res, next) => {
    res.locals.cspNonce = crypto.randomBytes(16).toString("base64");
    next();
  });
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          "script-src": [
            "'self'",
            (_req: IncomingMessage, res: ServerResponse) => `'nonce-${(res as Response).locals.cspNonce}'`,
          ],
          "style-src": ["'self'"],
          "font-src": ["'self'"],
          "img-src": ["'self'", "data:"],
          "upgrade-insecure-requests": null,
        },
      },
    }),
  );

  app.use(compression());
  app.use(
    express.static(path.resolve(import.meta.dirname, "../public"), {
      maxAge: env.NODE_ENV === "production" ? "7d" : 0,
    }),
  );

  // Terbuka tanpa login dan tanpa sesi: tidak membuat cookie.
  app.get("/health", async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: "ok", db: "terhubung" });
    } catch {
      res.status(503).json({ status: "error", db: "tidak terhubung" });
    }
  });

  app.use(express.urlencoded({ extended: false }));
  app.use(sesi());
  app.use(muatPengguna);
  app.use(shellLocals);
  app.use(bacaFlash);

  app.get("/", (_req, res) => {
    const pengguna = penggunaDari(res);
    res.redirect(pengguna ? halamanUtama(pengguna.role) : "/login");
  });

  // Login dan logout (FR-AUTH-01..04): dibuka untuk tamu, CSRF dipasang per rute.
  app.use(buatAuthRoutes({ batasLogin }));

  // Semua rute di bawah ini wajib login, dilindungi CSRF, dan dibatasi menurut peran (FR-AUTH-03).
  app.use(wajibLogin);
  // Form barang memakai multipart; badan multipart harus diurai sebelum token CSRF di dalamnya diperiksa.
  app.use(unggahGambarBarang);
  app.use(csrf);
  app.use(batasiPerPeran);

  app.use(dashboardRoutes);
  app.use(inventoryRoutes);
  app.use(salesRoutes);
  app.use(purchasingRoutes);
  app.use(usersRoutes);
  if (env.NODE_ENV !== "production") app.use(devRoutes);

  app.use(tidakDitemukan);
  app.use(penangananGalat);
  return app;
}
