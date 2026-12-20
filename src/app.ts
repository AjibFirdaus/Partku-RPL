import crypto from "node:crypto";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import compression from "compression";
import express, { type Response } from "express";
import helmet from "helmet";
import nunjucks from "nunjucks";
import { env } from "./config/env.js";
import { BADGES } from "./lib/badges.js";
import { angka, rupiah, tanggal, tanggalJam } from "./lib/format.js";
import { icon } from "./lib/icons.js";
import { prisma } from "./lib/prisma.js";
import { devUser } from "./middleware/dev-user.js";
import { penangananGalat, tidakDitemukan } from "./middleware/errors.js";
import { shellLocals } from "./middleware/shell.js";
import { devRoutes } from "./modules/dev/dev.routes.js";
import { dashboardRoutes } from "./modules/reports/dashboard.routes.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");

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
  app.use(express.urlencoded({ extended: false }));

  // TODO (KTA-04): ganti devUser dengan sesi login, requireLogin, dan requireRole.
  app.use(devUser);
  app.use(shellLocals);

  app.get("/", (_req, res) => res.redirect("/dashboard"));

  app.get("/health", async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: "ok", db: "terhubung" });
    } catch {
      res.status(503).json({ status: "galat", db: "tidak terhubung" });
    }
  });

  app.use(dashboardRoutes);
  if (env.NODE_ENV !== "production") app.use(devRoutes);

  app.use(tidakDitemukan);
  app.use(penangananGalat);
  return app;
}
