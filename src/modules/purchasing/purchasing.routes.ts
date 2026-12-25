import { Router } from "express";
import { ROLE } from "../../config/constants.js";
import { wajibPeran } from "../../middleware/auth.js";
import { renderGalat } from "../../middleware/errors.js";
import * as po from "./purchase.controller.js";
import * as supplier from "./supplier.controller.js";

export const purchasingRoutes = Router();

const admin = wajibPeran(ROLE.ADMIN);

purchasingRoutes.param("id", (_req, res, next, nilai) => {
  if (!/^\d+$/.test(String(nilai)) || Number(nilai) > 2_147_483_647) return renderGalat(res, 404);
  next();
});

purchasingRoutes.get("/supplier", admin, supplier.daftar);
purchasingRoutes.post("/supplier", admin, supplier.simpan);
purchasingRoutes.post("/supplier/:id/ubah", admin, supplier.simpanUbah);
purchasingRoutes.post("/supplier/:id/status", admin, supplier.ubahStatus);

purchasingRoutes.get("/pembelian", admin, po.daftar);
purchasingRoutes.get("/pembelian/buat", admin, po.formBuat);
purchasingRoutes.post("/pembelian", admin, po.simpan);
purchasingRoutes.get("/pembelian/:id", admin, po.detail);
purchasingRoutes.get("/pembelian/:id/ubah", admin, po.formUbah);
purchasingRoutes.post("/pembelian/:id/ubah", admin, po.simpanUbah);
purchasingRoutes.post("/pembelian/:id/pesan", admin, po.pesan);
purchasingRoutes.post("/pembelian/:id/terima", admin, po.terima);
purchasingRoutes.post("/pembelian/:id/batal", admin, po.batal);
