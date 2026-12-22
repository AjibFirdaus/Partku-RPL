import { Router } from "express";

export const kasirRoutes = Router();

// TODO (KTA-08): ganti dengan halaman Kasir sesuai 08-page-specs.md P12.
kasirRoutes.get("/kasir", (_req, res) => {
  res.render("pages/kasir", { pageTitle: "Kasir", crumbs: [{ label: "Kasir" }] });
});
