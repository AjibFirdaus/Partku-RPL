import type { Request, Response } from "express";
import { STATUS_PO } from "../../config/constants.js";
import { rentangHariWib, tanggalIso } from "../../lib/format.js";
import { GalatValidasi } from "../../lib/galat.js";
import { jsonUntukHtml } from "../../lib/json-html.js";
import { buatUrl } from "../../lib/paginasi.js";
import { penggunaDari } from "../../middleware/auth.js";
import { renderGalat } from "../../middleware/errors.js";
import { setFlash } from "../../middleware/flash.js";
import { ambilPO, barangUntukPO, daftarPO, semuaSupplier } from "./purchase.query.js";
import { type ItemPO, StatusPoError, batalkanPO, buatPO, pesanPO, terimaPO, ubahDraft } from "./purchase.service.js";

const bodyDari = (req: Request): Record<string, unknown> => (req.body ?? {}) as Record<string, unknown>;
const idDari = (req: Request) => Number(req.params.id);
const teks = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const daftarNilai = (v: unknown): string[] => (v === undefined ? [] : Array.isArray(v) ? v.map(String) : [String(v)]);
const angka = (s: string | undefined) => (s && /^\d+$/.test(s) ? Number(s) : NaN);

function tanggalSah(t: string): boolean {
  const d = new Date(`${t}T12:00:00+07:00`);
  return /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(d.getTime()) && tanggalIso(d) === t;
}

// ---------- P09 Daftar ----------

export async function daftar(req: Request, res: Response): Promise<void> {
  const q = req.query;
  const filter = {
    status: (Object.values(STATUS_PO) as string[]).includes(teks(q.status)) ? teks(q.status) : "",
    supplier: angka(teks(q.supplier)) || undefined,
    dari: tanggalSah(teks(q.dari)) ? teks(q.dari) : "",
    sampai: tanggalSah(teks(q.sampai)) ? teks(q.sampai) : "",
  };
  const { items, info } = await daftarPO({
    status: filter.status,
    supplierId: filter.supplier,
    dari: filter.dari ? rentangHariWib(filter.dari).dari : undefined,
    sampai: filter.sampai ? rentangHariWib(filter.sampai).sampai : undefined,
    halaman: angka(teks(q.hal)) || 1,
  });
  res.render("pages/purchasing/index", {
    pageTitle: "Pembelian",
    crumbs: [{ label: "Pembelian" }],
    po: items,
    info,
    filter,
    supplier: await semuaSupplier(),
    adaFilter: Boolean(filter.status || filter.supplier || filter.dari || filter.sampai),
    urlSebelumnya: info.halaman > 1 ? buatUrl("/pembelian", { ...filter, hal: info.halaman - 1 }) : "",
    urlBerikutnya: info.halaman < info.jumlahHalaman ? buatUrl("/pembelian", { ...filter, hal: info.halaman + 1 }) : "",
  });
}

// ---------- P10 Form ----------

interface IsiForm {
  supplierId: string;
  tanggal: string;
  catatan: string;
  items: { productId: number; qty: string; hargaBeli: string }[];
}

function bacaForm(req: Request): IsiForm {
  const b = bodyDari(req);
  const ids = daftarNilai(b.productId);
  const qty = daftarNilai(b.qty);
  const harga = daftarNilai(b.hargaBeli);
  return {
    supplierId: teks(b.supplierId),
    tanggal: teks(b.tanggal),
    catatan: teks(b.catatan).slice(0, 200),
    items: ids.slice(0, 100).map((id, i) => ({ productId: Number(id), qty: qty[i] ?? "", hargaBeli: harga[i] ?? "" })),
  };
}

async function renderForm(res: Response, status: number, isi: IsiForm, id?: number, galat: Record<string, string> = {}) {
  const judul = id ? "Ubah PO" : "Buat PO";
  res.status(status).render("pages/purchasing/form", {
    pageTitle: judul,
    crumbs: [{ label: "Pembelian", href: "/pembelian" }, { label: judul }],
    judul,
    id,
    isi,
    galat,
    supplier: (await semuaSupplier()).filter((s) => s.aktif),
    dataPo: jsonUntukHtml({ barang: await barangUntukPO(), items: isi.items }),
  });
}

export async function formBuat(req: Request, res: Response): Promise<void> {
  // Dari Dashboard: ?barang=ID mengisi barang dengan jumlah usulan (08 P10).
  const awal = (await barangUntukPO()).find((b) => b.id === angka(teks(req.query.barang)));
  const items = awal
    ? [{ productId: awal.id, qty: String(Math.max(1, awal.stokMinimum - awal.stok)), hargaBeli: String(awal.hargaBeli) }]
    : [];
  await renderForm(res, 200, { supplierId: "", tanggal: tanggalIso(new Date()), catatan: "", items });
}

export async function formUbah(req: Request, res: Response): Promise<void> {
  const po = await ambilPO(idDari(req));
  if (!po) return renderGalat(res, 404);
  if (po.status !== STATUS_PO.DRAFT) {
    setFlash(req, "bad", "PO hanya bisa diubah selama masih Draft.");
    return res.redirect(`/pembelian/${po.id}`);
  }
  await renderForm(
    res,
    200,
    {
      supplierId: String(po.supplierId),
      tanggal: tanggalIso(po.tanggal),
      catatan: po.catatan ?? "",
      items: po.items.map((i) => ({ productId: i.productId, qty: String(i.qty), hargaBeli: String(i.hargaBeli) })),
    },
    po.id,
  );
}

async function kirim(req: Request, res: Response, id?: number): Promise<void> {
  const isi = bacaForm(req);
  if (!tanggalSah(isi.tanggal)) {
    return renderForm(res, 400, isi, id, { tanggal: "Isi tanggal PO yang benar." });
  }
  const items: ItemPO[] = isi.items.map((i) => ({ productId: i.productId, qty: angka(i.qty), hargaBeli: angka(i.hargaBeli) }));
  const data = {
    supplierId: angka(isi.supplierId) || 0,
    tanggal: new Date(`${isi.tanggal}T12:00:00+07:00`),
    catatan: isi.catatan,
    items,
  };
  try {
    if (id) await ubahDraft(id, data);
    else id = await buatPO(data, penggunaDari(res)!.id);
  } catch (e) {
    if (e instanceof GalatValidasi) return renderForm(res, 400, isi, id, e.bidang);
    if (e instanceof StatusPoError) {
      setFlash(req, "bad", e.message);
      return res.redirect(`/pembelian/${id}`);
    }
    throw e;
  }
  setFlash(req, "ok", "Draft PO disimpan.");
  res.redirect(`/pembelian/${id}`);
}

export const simpan = (req: Request, res: Response) => kirim(req, res);
export const simpanUbah = (req: Request, res: Response) => kirim(req, res, idDari(req));

// ---------- P11 Detail dan aksi ----------

export async function detail(req: Request, res: Response): Promise<void> {
  const po = await ambilPO(idDari(req));
  if (!po) return renderGalat(res, 404);
  res.render("pages/purchasing/detail", {
    pageTitle: po.nomor,
    crumbs: [{ label: "Pembelian", href: "/pembelian" }, { label: po.nomor }],
    po,
  });
}

async function aksi(req: Request, res: Response, kerja: () => Promise<string>): Promise<void> {
  try {
    setFlash(req, "ok", await kerja());
  } catch (e) {
    if (!(e instanceof StatusPoError || e instanceof GalatValidasi)) throw e;
    setFlash(req, "bad", e.message);
  }
  res.redirect(`/pembelian/${idDari(req)}`);
}

export const pesan = (req: Request, res: Response) =>
  aksi(req, res, async () => {
    await pesanPO(idDari(req));
    return "PO dipesan ke supplier.";
  });

export const terima = (req: Request, res: Response) =>
  aksi(req, res, async () => `PO diterima. Stok ${await terimaPO(idDari(req), penggunaDari(res)!.id)} barang diperbarui.`);

export const batal = (req: Request, res: Response) =>
  aksi(req, res, async () => {
    await batalkanPO(idDari(req), teks(bodyDari(req).alasan).slice(0, 200), penggunaDari(res)!.id);
    return "PO dibatalkan.";
  });
