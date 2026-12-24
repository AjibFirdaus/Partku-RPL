import type { Request, Response } from "express";
import { ROLE } from "../../config/constants.js";
import { GalatValidasi } from "../../lib/galat.js";
import { hapusGambar, periksaGambar, simpanGambar } from "../../lib/gambar.js";
import { buatUrl } from "../../lib/paginasi.js";
import { petaGalat } from "../../lib/validasi.js";
import { penggunaDari } from "../../middleware/auth.js";
import { renderGalat } from "../../middleware/errors.js";
import { setFlash } from "../../middleware/flash.js";
import {
  type FilterBarang,
  bacaFilterBarang,
  skemaBarangTambah,
  skemaBarangUbah,
  skemaKategori,
  skemaPenyesuaian,
} from "./inventory.schema.js";
import {
  ambilBarang,
  ambilBarangUntukUbah,
  buatBarang,
  buatKategori,
  daftarBarang,
  daftarKategori,
  hapusKategori,
  mutasiBarang,
  penyesuaianStok,
  semuaKategori,
  ubahBarang,
  ubahKategori,
  ubahStatusBarang,
} from "./inventory.service.js";

// Controller tipis: membaca dan memvalidasi masukan, memanggil service, memilih tampilan atau pengalihan (05 §1).

const adalahAdmin = (res: Response) => penggunaDari(res)?.role === ROLE.ADMIN;
const idDari = (req: Request) => Number(req.params.id);
const bodyDari = (req: Request): Record<string, unknown> => (req.body ?? {}) as Record<string, unknown>;

function nilaiForm(req: Request, bidang: readonly string[]): Record<string, string> {
  const b = bodyDari(req);
  return Object.fromEntries(bidang.map((k) => [k, typeof b[k] === "string" ? (b[k] as string) : ""]));
}

const BIDANG_BARANG = [
  "sku", "nama", "categoryId", "merek", "spesifikasi", "lokasiRak", "garansiBulan", "hargaBeli", "hargaJual", "stokAwal", "stokMinimum",
] as const;

// ---------- P03 Daftar barang ----------

export async function daftar(req: Request, res: Response): Promise<void> {
  const admin = adalahAdmin(res);
  const filter = bacaFilterBarang(req.query);
  const { items, info } = await daftarBarang(filter, admin);

  // Alamat tidak memuat parameter yang sama dengan bawaan (urut nama, naik) supaya tetap pendek.
  const urutan = (urut: FilterBarang["urut"], arah: FilterBarang["arah"]) => ({
    urut: urut === "nama" ? undefined : urut,
    arah: arah === "asc" ? undefined : arah,
  });
  const dasar = { q: filter.q, kategori: filter.kategori, status: filter.status, ...urutan(filter.urut, filter.arah) };
  const tautanUrut = (kolom: FilterBarang["urut"]) => {
    const aktif = filter.urut === kolom;
    const arahBaru = aktif && filter.arah === "asc" ? "desc" : "asc";
    return {
      href: buatUrl("/barang", { q: filter.q, kategori: filter.kategori, status: filter.status, ...urutan(kolom, arahBaru) }),
      aria: aktif ? (filter.arah === "asc" ? "ascending" : "descending") : "none",
      arah: aktif ? filter.arah : "",
    };
  };

  res.render("pages/products/index", {
    pageTitle: "Barang",
    crumbs: [{ label: "Barang" }],
    admin,
    filter,
    kategori: await semuaKategori(),
    barang: items,
    info,
    adaFilter: Boolean(filter.q || filter.kategori || filter.status),
    urutNama: tautanUrut("nama"),
    urutStok: tautanUrut("stok"),
    urutHarga: tautanUrut("hargaJual"),
    urlSebelumnya: info.halaman > 1 ? buatUrl("/barang", { ...dasar, hal: info.halaman - 1 }) : "",
    urlBerikutnya: info.halaman < info.jumlahHalaman ? buatUrl("/barang", { ...dasar, hal: info.halaman + 1 }) : "",
  });
}

// ---------- P04 Form barang ----------

async function renderForm(
  res: Response,
  status: number,
  o: {
    mode: "tambah" | "ubah";
    nilai: Record<string, string>;
    galat?: Record<string, string>;
    barang?: { id: number; sku: string; nama: string; stok: number; gambar?: string | null };
  },
): Promise<void> {
  const kategori = await semuaKategori();
  res.status(status).render("pages/products/form", {
    pageTitle: o.mode === "tambah" ? "Tambah barang" : "Ubah barang",
    crumbs:
      o.mode === "tambah"
        ? [{ label: "Barang", href: "/barang" }, { label: "Tambah barang" }]
        : [{ label: "Barang", href: "/barang" }, { label: o.barang?.nama ?? "Barang", href: `/barang/${o.barang?.id}` }, { label: "Ubah" }],
    mode: o.mode,
    nilai: o.nilai,
    galat: o.galat ?? {},
    kategori,
    tanpaKategori: kategori.length === 0,
    barang: o.barang,
  });
}

export async function formTambah(_req: Request, res: Response): Promise<void> {
  await renderForm(res, 200, { mode: "tambah", nilai: { garansiBulan: "0" } });
}

export async function simpanBarang(req: Request, res: Response): Promise<void> {
  const nilai = nilaiForm(req, BIDANG_BARANG);
  const galatUnggah = typeof res.locals.galatUnggah === "string" ? res.locals.galatUnggah : undefined;
  const hasil = skemaBarangTambah.safeParse(bodyDari(req));
  if (!hasil.success) {
    const galat = petaGalat(hasil.error);
    if (galatUnggah) galat.gambar = galatUnggah;
    return renderForm(res, 400, { mode: "tambah", nilai, galat });
  }
  if (galatUnggah) return renderForm(res, 400, { mode: "tambah", nilai, galat: { gambar: galatUnggah } });

  let gambar: string | null = null;
  try {
    if (req.file) {
      const ext = periksaGambar(req.file.buffer);
      gambar = await simpanGambar(req.file.buffer, ext);
    }
    await buatBarang(hasil.data, penggunaDari(res)!.id, gambar);
  } catch (e) {
    // Berkas yang baru ditulis tidak boleh tertinggal bila barang gagal disimpan.
    await hapusGambar(gambar);
    if (e instanceof GalatValidasi) return renderForm(res, 400, { mode: "tambah", nilai, galat: e.bidang });
    throw e;
  }
  setFlash(req, "ok", "Barang disimpan.");
  res.redirect("/barang");
}

export async function formUbah(req: Request, res: Response): Promise<void> {
  const b = await ambilBarangUntukUbah(idDari(req));
  if (!b) return renderGalat(res, 404);
  const nilai = {
    sku: b.sku, nama: b.nama, categoryId: String(b.categoryId), merek: b.merek, spesifikasi: b.spesifikasi ?? "",
    lokasiRak: b.lokasiRak ?? "", garansiBulan: String(b.garansiBulan), hargaBeli: String(b.hargaBeli),
    hargaJual: String(b.hargaJual), stokMinimum: String(b.stokMinimum),
  };
  await renderForm(res, 200, { mode: "ubah", nilai, barang: { id: b.id, sku: b.sku, nama: b.nama, stok: b.stok, gambar: b.gambar } });
}

export async function simpanUbah(req: Request, res: Response): Promise<void> {
  const id = idDari(req);
  const lama = await ambilBarangUntukUbah(id);
  if (!lama) return renderGalat(res, 404);

  const nilai = nilaiForm(req, BIDANG_BARANG);
  const barang = { id: lama.id, sku: lama.sku, nama: lama.nama, stok: lama.stok, gambar: lama.gambar };
  const data = bodyDari(req);
  const hapusGambarLama = data.hapusGambar === "1";
  const galatUnggah = typeof res.locals.galatUnggah === "string" ? res.locals.galatUnggah : undefined;
  // Kolom stok pada kiriman diabaikan: skema ubah tidak memuatnya (FR-INV-04).
  const hasil = skemaBarangUbah.safeParse(data);
  if (!hasil.success) {
    const galat = petaGalat(hasil.error);
    if (galatUnggah) galat.gambar = galatUnggah;
    return renderForm(res, 400, { mode: "ubah", nilai, galat, barang });
  }
  if (galatUnggah) return renderForm(res, 400, { mode: "ubah", nilai, galat: { gambar: galatUnggah }, barang });

  let gambarBaru: string | null = null;
  try {
    if (req.file) {
      const ext = periksaGambar(req.file.buffer);
      gambarBaru = await simpanGambar(req.file.buffer, ext);
    }
    // undefined = pertahankan gambar lama; null = hapus; string = ganti dengan berkas baru.
    await ubahBarang(id, hasil.data, gambarBaru ?? (hapusGambarLama ? null : undefined));
  } catch (e) {
    await hapusGambar(gambarBaru);
    if (e instanceof GalatValidasi) return renderForm(res, 400, { mode: "ubah", nilai, galat: e.bidang, barang });
    throw e;
  }
  if (gambarBaru || hapusGambarLama) await hapusGambar(lama.gambar);
  setFlash(req, "ok", "Barang diperbarui.");
  res.redirect("/barang");
}

// ---------- P05 Detail barang dan mutasi, P07 penyesuaian ----------

async function renderDetail(
  req: Request,
  res: Response,
  status: number,
  o: { galatSesuai?: Record<string, string>; nilaiSesuai?: Record<string, string> } = {},
): Promise<void> {
  const admin = adalahAdmin(res);
  const b = await ambilBarang(idDari(req), admin);
  if (!b) return renderGalat(res, 404);

  const halaman = /^\d+$/.test(String(req.query.hal ?? "")) ? Number(req.query.hal) : 1;
  const { items, info } = await mutasiBarang(b.id, halaman);
  const bukaSesuaikan = admin && b.aktif && (Boolean(o.galatSesuai) || req.query.sesuaikan === "1");

  res.status(status).render("pages/products/detail", {
    pageTitle: b.nama,
    crumbs: [{ label: "Barang", href: "/barang" }, { label: b.nama }],
    admin,
    b,
    mutasi: items,
    info,
    urlSebelumnya: info.halaman > 1 ? buatUrl(`/barang/${b.id}`, { hal: info.halaman - 1 }) : "",
    urlBerikutnya: info.halaman < info.jumlahHalaman ? buatUrl(`/barang/${b.id}`, { hal: info.halaman + 1 }) : "",
    bukaSesuaikan,
    galatSesuai: o.galatSesuai ?? {},
    nilaiSesuai: o.nilaiSesuai ?? {},
  });
}

export async function detail(req: Request, res: Response): Promise<void> {
  await renderDetail(req, res, 200);
}

export async function sesuaikan(req: Request, res: Response): Promise<void> {
  const id = idDari(req);
  const nilai = nilaiForm(req, ["stokSistem", "stokBaru", "alasan"]);
  const hasil = skemaPenyesuaian.safeParse(bodyDari(req));
  if (!hasil.success) return renderDetail(req, res, 400, { galatSesuai: petaGalat(hasil.error), nilaiSesuai: nilai });

  try {
    const ada = await penyesuaianStok(id, hasil.data, penggunaDari(res)!.id);
    if (!ada) return renderGalat(res, 404);
  } catch (e) {
    if (e instanceof GalatValidasi) {
      // Dialog penyesuaian tidak tampil untuk barang nonaktif, jadi pesannya disampaikan lewat toast.
      if (e.bidang._nonaktif) {
        setFlash(req, "bad", e.bidang._nonaktif);
        return res.redirect(`/barang/${id}`);
      }
      return renderDetail(req, res, e.bidang._umum ? 409 : 400, { galatSesuai: e.bidang, nilaiSesuai: nilai });
    }
    throw e;
  }
  setFlash(req, "ok", "Stok disesuaikan.");
  res.redirect(`/barang/${id}`);
}

export async function ubahStatus(req: Request, res: Response): Promise<void> {
  const id = idDari(req);
  const aktif = bodyDari(req).aktif === "1";
  if (!(await ubahStatusBarang(id, aktif))) return renderGalat(res, 404);
  setFlash(req, "ok", aktif ? "Barang diaktifkan." : "Barang dinonaktifkan.");
  res.redirect(`/barang/${id}`);
}

// ---------- P06 Kategori ----------

async function renderKategori(
  res: Response,
  status: number,
  o: { dialog?: string; nilai?: string; galat?: string; ubahId?: number } = {},
): Promise<void> {
  res.status(status).render("pages/categories/index", {
    pageTitle: "Kategori",
    crumbs: [{ label: "Barang", href: "/barang" }, { label: "Kategori" }],
    kategori: await daftarKategori(),
    dialogBuka: o.dialog ?? "",
    nilaiNama: o.nilai ?? "",
    galatNama: o.galat ?? "",
    ubahId: o.ubahId,
  });
}

export async function daftarKategoriHalaman(_req: Request, res: Response): Promise<void> {
  await renderKategori(res, 200);
}

export async function simpanKategori(req: Request, res: Response): Promise<void> {
  const nilai = typeof bodyDari(req).nama === "string" ? (bodyDari(req).nama as string) : "";
  const hasil = skemaKategori.safeParse(bodyDari(req));
  if (!hasil.success) {
    return renderKategori(res, 400, { dialog: "dialog-tambah", nilai, galat: petaGalat(hasil.error).nama });
  }
  try {
    await buatKategori(hasil.data.nama);
  } catch (e) {
    if (e instanceof GalatValidasi) return renderKategori(res, 400, { dialog: "dialog-tambah", nilai, galat: e.bidang.nama });
    throw e;
  }
  setFlash(req, "ok", "Kategori disimpan.");
  res.redirect("/kategori");
}

export async function simpanUbahKategori(req: Request, res: Response): Promise<void> {
  const id = idDari(req);
  const nilai = typeof bodyDari(req).nama === "string" ? (bodyDari(req).nama as string) : "";
  const hasil = skemaKategori.safeParse(bodyDari(req));
  if (!hasil.success) {
    return renderKategori(res, 400, { dialog: "dialog-ubah", nilai, galat: petaGalat(hasil.error).nama, ubahId: id });
  }
  try {
    if (!(await ubahKategori(id, hasil.data.nama))) return renderGalat(res, 404);
  } catch (e) {
    if (e instanceof GalatValidasi) {
      return renderKategori(res, 400, { dialog: "dialog-ubah", nilai, galat: e.bidang.nama, ubahId: id });
    }
    throw e;
  }
  setFlash(req, "ok", "Kategori diperbarui.");
  res.redirect("/kategori");
}

export async function prosesHapusKategori(req: Request, res: Response): Promise<void> {
  const hasil = await hapusKategori(idDari(req));
  if (hasil.hasil === "tidak-ada") return renderGalat(res, 404);
  if (hasil.hasil === "dipakai") {
    setFlash(req, "bad", `Kategori belum bisa dihapus: dipakai ${hasil.jumlah} barang. Pindahkan barangnya ke kategori lain dulu.`);
  } else {
    setFlash(req, "ok", "Kategori dihapus.");
  }
  res.redirect("/kategori");
}
