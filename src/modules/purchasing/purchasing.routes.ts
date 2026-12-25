import { Router } from "express";
import { ROLE } from "../../config/constants.js";
import { wajibPeran } from "../../middleware/auth.js";
import { renderGalat } from "../../middleware/errors.js";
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
