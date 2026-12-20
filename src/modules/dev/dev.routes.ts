import { Router } from "express";
import { PRODUCTS } from "../../../prisma/seed-data.js";
import { statusStok } from "../shared/stock-status.js";

// Hanya pengembangan: halaman untuk memeriksa token dan komponen di kedua tema. Tidak dipasang di production.
export const devRoutes = Router();

const SKU_CONTOH = ["CPU-R5-001", "TPS-4G-007", "CLR-TW-006", "FAN-12-008"];

devRoutes.get("/dev/komponen", (_req, res) => {
  const barang = SKU_CONTOH.map((sku) => PRODUCTS.find((p) => p.sku === sku)!).map((p) => ({
    ...p,
    status: statusStok(p.stok, p.stokMinimum),
  }));
  res.render("dev/komponen", { pageTitle: "Komponen", crumbs: [{ label: "Komponen" }], barang });
});
