import crypto from "node:crypto";
import type { Request, Response } from "express";
import { ROLE } from "../../config/constants.js";
import { env } from "../../config/env.js";
import { rentangHariWib, tanggalIso } from "../../lib/format.js";
import { jsonUntukHtml } from "../../lib/json-html.js";
import { buatUrl } from "../../lib/paginasi.js";
import { prisma } from "../../lib/prisma.js";
import { penggunaDari } from "../../middleware/auth.js";
import { renderGalat } from "../../middleware/errors.js";
import { JumlahTidakValidError } from "../shared/stock.service.js";
import { jalankanSekali } from "./kirim-sekali.js";
import { bacaFilterRiwayat, bacaKirim, itemLonggar } from "./sales.schema.js";
import {
  BarangTidakTersediaError,
  KeranjangKosongError,
  NilaiTerlaluBesarError,
  StokKurangError,
  UangKurangError,
  ambilPenjualan,
  cariUntukKasir,
  checkout,
  daftarPenjualan,
  muatKeranjang,
} from "./sales.service.js";

const bodyDari = (req: Request): Record<string, unknown> => (req.body ?? {}) as Record<string, unknown>;
const idDari = (req: Request) => Number(req.params.id);
const rp = (n: number) => `Rp\u00A0${n.toLocaleString("id-ID")}`;

// ---------- P12 Kasir ----------

async function renderKasir(
  res: Response,
  status: number,
  o: { token?: string; keranjang?: Awaited<ReturnType<typeof muatKeranjang>>; bayar?: string; galat?: string } = {},
): Promise<void> {
  const token = o.token ?? crypto.randomBytes(16).toString("hex");
  res.status(status).render("pages/sales/kasir", {
    pageTitle: "Kasir",
    crumbs: [{ label: "Kasir" }],
    token,
    galat: o.galat,
    dataKasir: jsonUntukHtml({ keranjang: o.keranjang ?? [], bayar: o.bayar ?? "" }),
  });
}

export async function tampilkanKasir(_req: Request, res: Response): Promise<void> {
  await renderKasir(res, 200);
}

/** Pencarian langsung untuk Kasir (JSON). Tidak pernah memuat harga beli. */
export async function cari(req: Request, res: Response): Promise<void> {
  const q = typeof req.query.q === "string" ? req.query.q.slice(0, 100) : "";
  res.set("Cache-Control", "no-store");
  res.json({ hasil: await cariUntukKasir(q) });
}

function pesanGalat(e: unknown): { status: number; pesan: string } | null {
  if (e instanceof StokKurangError) {
    const bagian = e.masalah.map((m) => (m.sisa > 0 ? `${m.nama} tinggal ${m.sisa}` : `${m.nama} habis`));
    return { status: 409, pesan: `Transaksi belum tersimpan. Stok ${bagian.join(", ")}. Ubah jumlahnya.` };
  }
  if (e instanceof BarangTidakTersediaError) {
    return { status: 409, pesan: `Transaksi belum tersimpan. ${e.daftar.map((d) => d.nama).join(", ")} sudah dinonaktifkan. Hapus dari keranjang.` };
  }
  if (e instanceof UangKurangError) {
    return { status: 400, pesan: `Uang kurang ${rp(e.kurang)}. Total sekarang ${rp(e.total)}; tambah jumlah bayar.` };
  }
  if (e instanceof NilaiTerlaluBesarError) {
    return { status: 400, pesan: "Total melebihi Rp 2.000.000.000. Kurangi jumlah barang." };
  }
  if (e instanceof KeranjangKosongError) {
    return { status: 400, pesan: "Keranjang masih kosong. Cari barang lalu tambahkan ke keranjang." };
  }
  if (e instanceof JumlahTidakValidError) return { status: 400, pesan: e.message };
  return null;
}

export async function simpanTransaksi(req: Request, res: Response): Promise<void> {
  const body = bodyDari(req);
  const pengguna = penggunaDari(res)!;
  const bayarTeks = typeof body.bayar === "string" ? body.bayar : "";
  const tokenAsli = typeof body.tokenKirim === "string" && /^[a-f0-9]{32}$/.test(body.tokenKirim) ? body.tokenKirim : undefined;

  const baca = bacaKirim(body);
  if (!baca.ok) {
    await renderKasir(res, 400, { token: tokenAsli, keranjang: await muatKeranjang(itemLonggar(body)), bayar: bayarTeks, galat: baca.pesan });
    return;
  }

  const { tokenKirim, items, bayar } = baca.data;
  try {
    const id = await jalankanSekali(`${pengguna.id}:${tokenKirim}`, async () => (await checkout({ items, bayar, kasirId: pengguna.id })).id);
    res.redirect(`/penjualan/${id}?cetak=1`);
  } catch (e) {
    const galat = pesanGalat(e);
    if (!galat) throw e;
    await renderKasir(res, galat.status, { token: tokenKirim, keranjang: await muatKeranjang(items), bayar: bayarTeks, galat: galat.pesan });
  }
}

// ---------- P14 Detail transaksi dan nota ----------

export async function tampilkanNota(req: Request, res: Response): Promise<void> {
  const pengguna = penggunaDari(res)!;
  const sale = await ambilPenjualan(idDari(req));
  if (!sale) return renderGalat(res, 404);
  // Kasir hanya boleh membuka transaksinya sendiri (BR-15); alamat langsung milik orang lain mendapat 403.
  if (pengguna.role === ROLE.KASIR && sale.kasirId !== pengguna.id) return renderGalat(res, 403);

  res.render("pages/sales/nota", {
    pageTitle: sale.nomor,
    crumbs: [{ label: "Penjualan", href: "/penjualan" }, { label: sale.nomor }],
    sale,
    namaToko: env.STORE_NAME,
    alamatToko: env.STORE_ADDRESS,
    cetakOtomatis: req.query.cetak === "1" && sale.status === "selesai",
  });
}

// ---------- P13 Riwayat penjualan ----------

export async function riwayat(req: Request, res: Response): Promise<void> {
  const pengguna = penggunaDari(res)!;
  const admin = pengguna.role === ROLE.ADMIN;
  const filter = bacaFilterRiwayat(req.query, tanggalIso(new Date()));
  const { dari, sampai } = rentangHariWib(filter.tanggal);
  const { items, info, totalSelesai } = await daftarPenjualan(
    { dari, sampai, kasirId: filter.kasir, status: filter.status, halaman: filter.halaman },
    admin ? undefined : pengguna.id,
  );

  const dasar = { tanggal: filter.tanggal, kasir: admin ? filter.kasir : undefined, status: filter.status };
  res.render("pages/sales/riwayat", {
    pageTitle: "Penjualan",
    crumbs: [{ label: "Penjualan" }],
    admin,
    filter,
    kasir: admin ? await prisma.user.findMany({ orderBy: { nama: "asc" }, select: { id: true, nama: true } }) : [],
    penjualan: items,
    info,
    totalSelesai,
    urlSebelumnya: info.halaman > 1 ? buatUrl("/penjualan", { ...dasar, hal: info.halaman - 1 }) : "",
    urlBerikutnya: info.halaman < info.jumlahHalaman ? buatUrl("/penjualan", { ...dasar, hal: info.halaman + 1 }) : "",
  });
}
