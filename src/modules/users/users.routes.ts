import { type Request, type Response, Router } from "express";
import { ROLE } from "../../config/constants.js";
import { GalatValidasi } from "../../lib/galat.js";
import { petaGalat } from "../../lib/validasi.js";
import { penggunaDari, wajibPeran } from "../../middleware/auth.js";
import { renderGalat } from "../../middleware/errors.js";
import { setFlash } from "../../middleware/flash.js";
import { skemaReset, skemaTambah, skemaUbah } from "./users.schema.js";
import { buatPengguna, daftarPengguna, resetPassword, ubahPengguna, ubahStatusPengguna } from "./users.service.js";

export const usersRoutes = Router();

const admin = wajibPeran(ROLE.ADMIN);

usersRoutes.param("id", (_req, res, next, nilai) => {
  if (!/^\d+$/.test(String(nilai)) || Number(nilai) > 2_147_483_647) return renderGalat(res, 404);
  next();
});

interface Opsi {
  dialog?: string;
  ubahId?: number;
  galat?: Record<string, string>;
}

async function render(req: Request, res: Response, status: number, o: Opsi = {}) {
  const teks = (k: string) => (typeof req.body?.[k] === "string" ? (req.body[k] as string) : "");
  res.status(status).render("pages/users/index", {
    pageTitle: "Pengguna",
    crumbs: [{ label: "Pengguna" }],
    pengguna: await daftarPengguna(),
    dialogBuka: o.dialog ?? "",
    ubahId: o.ubahId,
    galat: o.galat ?? {},
    // Password tidak pernah dikirim balik ke halaman.
    nilai: { nama: teks("nama"), username: teks("username"), role: teks("role") },
  });
}

usersRoutes.get("/pengguna", admin, (req, res) => render(req, res, 200));

usersRoutes.post("/pengguna", admin, async (req, res) => {
  const gagal = (galat: Record<string, string>) => render(req, res, 400, { dialog: "dialog-tambah", galat });
  const h = skemaTambah.safeParse(req.body ?? {});
  if (!h.success) return gagal(petaGalat(h.error));
  try {
    await buatPengguna(h.data);
  } catch (e) {
    if (e instanceof GalatValidasi) return gagal(e.bidang);
    throw e;
  }
  setFlash(req, "ok", "Pengguna disimpan.");
  res.redirect("/pengguna");
});

usersRoutes.post("/pengguna/:id/ubah", admin, async (req, res) => {
  const id = Number(req.params.id);
  const gagal = (galat: Record<string, string>) => render(req, res, 400, { dialog: "dialog-ubah", ubahId: id, galat });
  const h = skemaUbah.safeParse(req.body ?? {});
  if (!h.success) return gagal(petaGalat(h.error));
  try {
    if (!(await ubahPengguna(id, h.data, penggunaDari(res)!.id))) return renderGalat(res, 404);
  } catch (e) {
    if (e instanceof GalatValidasi) return gagal(e.bidang);
    throw e;
  }
  setFlash(req, "ok", "Pengguna diperbarui.");
  res.redirect("/pengguna");
});

usersRoutes.post("/pengguna/:id/reset-password", admin, async (req, res) => {
  const id = Number(req.params.id);
  const h = skemaReset.safeParse(req.body ?? {});
  if (!h.success) return render(req, res, 400, { dialog: "dialog-reset", ubahId: id, galat: petaGalat(h.error) });
  if (!(await resetPassword(id, h.data.password))) return renderGalat(res, 404);
  setFlash(req, "ok", "Password diganti.");
  res.redirect("/pengguna");
});

usersRoutes.post("/pengguna/:id/status", admin, async (req, res) => {
  const aktif = req.body?.aktif === "1";
  try {
    if (!(await ubahStatusPengguna(Number(req.params.id), aktif, penggunaDari(res)!.id))) return renderGalat(res, 404);
    setFlash(req, "ok", aktif ? "Pengguna diaktifkan." : "Pengguna dinonaktifkan.");
  } catch (e) {
    if (!(e instanceof GalatValidasi)) throw e;
    setFlash(req, "bad", e.message);
  }
  res.redirect("/pengguna");
});
