import { Router } from "express";
import { ROLE } from "../../config/constants.js";
import { wajibPeran } from "../../middleware/auth.js";
import { renderGalat } from "../../middleware/errors.js";
import * as c from "./sales.controller.js";
import { prosesVoid } from "./void.controller.js";

// Rute Sales: 05-architecture-data.md §7. Admin dan Kasir boleh membuka semuanya; Kasir hanya melihat transaksinya
// sendiri (BR-15, diperiksa di controller). Void hanya Admin (BR-09).
export const salesRoutes = Router();

salesRoutes.param("id", (_req, res, next, nilai) => {
  if (!/^\d+$/.test(String(nilai)) || Number(nilai) > 2_147_483_647) return renderGalat(res, 404);
  next();
});

salesRoutes.get("/kasir", c.tampilkanKasir);
salesRoutes.get("/kasir/cari", c.cari);
salesRoutes.post("/kasir", c.simpanTransaksi);
salesRoutes.get("/penjualan", c.riwayat);
salesRoutes.get("/penjualan/:id", c.tampilkanNota);
salesRoutes.post("/penjualan/:id/void", wajibPeran(ROLE.ADMIN), prosesVoid);
