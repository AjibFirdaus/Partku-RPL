import { Router } from "express";

export const dashboardRoutes = Router();

// TODO (KTA-12): isi sesuai 08-page-specs.md P02 (Perlu tindakan, Penjualan hari ini, Transaksi terbaru).
dashboardRoutes.get("/dashboard", (_req, res) => {
  res.render("pages/dashboard", { pageTitle: "Dashboard", crumbs: [{ label: "Dashboard" }] });
});
