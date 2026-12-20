import type { RequestHandler } from "express";
import { env } from "../config/env.js";
import { buatMenu, halamanUtama } from "../config/menu.js";
import type { PenggunaSesi } from "./dev-user.js";

/** Variabel yang dipakai layout shell (layouts/base.njk) di semua halaman setelah masuk. */
export const shellLocals: RequestHandler = (req, res, next) => {
  const pengguna = res.locals.user as PenggunaSesi | undefined;
  res.locals.storeName = env.STORE_NAME;
  res.locals.devMode = env.NODE_ENV !== "production";
  res.locals.menu = pengguna ? buatMenu(pengguna.role, req.path) : [];
  res.locals.homeHref = pengguna ? halamanUtama(pengguna.role) : "/";
  next();
};
