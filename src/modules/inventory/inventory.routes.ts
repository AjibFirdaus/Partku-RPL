import { Router } from "express";
import { ROLE } from "../../config/constants.js";
import { wajibPeran } from "../../middleware/auth.js";
import { renderGalat } from "../../middleware/errors.js";
import * as c from "./inventory.controller.js";

// Rute Inventory: 05-architecture-data.md §7. Barang: Admin dan Kasir (lihat); semua perubahan hanya Admin.
export const inventoryRoutes = Router();

const admin = wajibPeran(ROLE.ADMIN);

// Parameter :id harus angka; selain itu dianggap tidak ada.
inventoryRoutes.param("id", (_req, res, next, nilai) => {
  if (!/^\d+$/.test(String(nilai)) || Number(nilai) > 2_147_483_647)
    return renderGalat(res, 404);
  next();
});

inventoryRoutes.get("/barang", c.daftar);
inventoryRoutes.get("/barang/tambah", admin, c.formTambah);
inventoryRoutes.post("/barang", admin, c.simpanBarang);
inventoryRoutes.get("/barang/:id", c.detail);
inventoryRoutes.get("/barang/:id/ubah", admin, c.formUbah);
inventoryRoutes.post("/barang/:id/ubah", admin, c.simpanUbah);
inventoryRoutes.post("/barang/:id/status", admin, c.ubahStatus);
inventoryRoutes.post("/barang/:id/penyesuaian", admin, c.sesuaikan);

inventoryRoutes.get("/kategori", admin, c.daftarKategoriHalaman);
inventoryRoutes.post("/kategori", admin, c.simpanKategori);
inventoryRoutes.post("/kategori/:id/ubah", admin, c.simpanUbahKategori);
inventoryRoutes.post("/kategori/:id/hapus", admin, c.prosesHapusKategori);
