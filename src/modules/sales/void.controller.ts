import type { Request, Response } from "express";
import { GalatValidasi } from "../../lib/galat.js";
import { penggunaDari } from "../../middleware/auth.js";
import { setFlash } from "../../middleware/flash.js";
import { voidPenjualan } from "./void.service.js";

export async function prosesVoid(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const alasan = typeof req.body?.alasan === "string" ? req.body.alasan.slice(0, 200) : "";
  try {
    await voidPenjualan(id, alasan, penggunaDari(res)!.id);
    setFlash(req, "ok", "Transaksi dibatalkan. Stok dikembalikan.");
  } catch (e) {
    if (!(e instanceof GalatValidasi)) throw e;
    setFlash(req, "bad", e.message);
  }
  res.redirect(`/penjualan/${id}`);
}
