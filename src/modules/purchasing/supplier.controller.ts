import type { Request, Response } from "express";
import { petaGalat } from "../../lib/validasi.js";
import { renderGalat } from "../../middleware/errors.js";
import { setFlash } from "../../middleware/flash.js";
import { skemaSupplier } from "./supplier.schema.js";
import { buatSupplier, daftarSupplier, ubahStatusSupplier, ubahSupplier } from "./supplier.service.js";

const bodyDari = (req: Request): Record<string, unknown> => (req.body ?? {}) as Record<string, unknown>;

function nilaiForm(req: Request): Record<string, string> {
  const b = bodyDari(req);
  return Object.fromEntries(
    ["nama", "kontak", "telepon", "alamat"].map((k) => [k, typeof b[k] === "string" ? (b[k] as string) : ""]),
  );
}

async function render(
  res: Response,
  status: number,
  o: { dialog?: string; nilai?: Record<string, string>; galat?: Record<string, string>; ubahId?: number } = {},
): Promise<void> {
  res.status(status).render("pages/suppliers/index", {
    pageTitle: "Supplier",
    crumbs: [{ label: "Pembelian", href: "/pembelian" }, { label: "Supplier" }],
    supplier: await daftarSupplier(),
    dialogBuka: o.dialog ?? "",
    nilai: o.nilai ?? {},
    galat: o.galat ?? {},
    ubahId: o.ubahId,
  });
}

export async function daftar(_req: Request, res: Response): Promise<void> {
  await render(res, 200);
}

export async function simpan(req: Request, res: Response): Promise<void> {
  const hasil = skemaSupplier.safeParse(bodyDari(req));
  if (!hasil.success) {
    return render(res, 400, { dialog: "dialog-tambah", nilai: nilaiForm(req), galat: petaGalat(hasil.error) });
  }
  await buatSupplier(hasil.data);
  setFlash(req, "ok", "Supplier disimpan.");
  res.redirect("/supplier");
}

export async function simpanUbah(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  const hasil = skemaSupplier.safeParse(bodyDari(req));
  if (!hasil.success) {
    return render(res, 400, { dialog: "dialog-ubah", nilai: nilaiForm(req), galat: petaGalat(hasil.error), ubahId: id });
  }
  if (!(await ubahSupplier(id, hasil.data))) return renderGalat(res, 404);
  setFlash(req, "ok", "Supplier diperbarui.");
  res.redirect("/supplier");
}

export async function ubahStatus(req: Request, res: Response): Promise<void> {
  const aktif = bodyDari(req).aktif === "1";
  if (!(await ubahStatusSupplier(Number(req.params.id), aktif))) return renderGalat(res, 404);
  setFlash(req, "ok", aktif ? "Supplier diaktifkan." : "Supplier dinonaktifkan.");
  res.redirect("/supplier");
}
