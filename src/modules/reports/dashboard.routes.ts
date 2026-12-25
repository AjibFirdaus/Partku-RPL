import { type Request, Router } from "express";
import { ROLE } from "../../config/constants.js";
import { rentangHariWib, tanggalIso, tanggalJam } from "../../lib/format.js";
import { wajibPeran } from "../../middleware/auth.js";
import * as laporan from "./report.service.js";

export const dashboardRoutes = Router();

const admin = wajibPeran(ROLE.ADMIN);
const HARI = 24 * 60 * 60 * 1000;
const mundur = (hari: number) => tanggalIso(new Date(Date.now() - hari * HARI));

dashboardRoutes.get("/dashboard", admin, async (_req, res) => {
  const hari = rentangHariWib(mundur(0));
  const kemarin = rentangHariWib(mundur(1));
  res.render("pages/dashboard", {
    pageTitle: "Dashboard",
    crumbs: [{ label: "Dashboard" }],
    sekarang: new Date(),
    menipis: await laporan.barangMenipis(5),
    po: await laporan.poMenunggu(),
    hariIni: await laporan.ringkasan(hari.dari, hari.sampai),
    kemarin: await laporan.ringkasan(kemarin.dari, kemarin.sampai),
    terbaru: await laporan.transaksiTerbaru(hari.dari, hari.sampai),
  });
});

/** Rentang dari query; bawaan 7 hari terakhir. Tanggal rusak diabaikan, urutan terbalik ditukar. */
function bacaRentang(req: Request) {
  const sah = (v: unknown, bawaan: string) => {
    if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return bawaan;
    const d = new Date(`${v}T12:00:00+07:00`);
    return !Number.isNaN(d.getTime()) && tanggalIso(d) === v ? v : bawaan;
  };
  let dari = sah(req.query.dari, mundur(6));
  let sampai = sah(req.query.sampai, mundur(0));
  if (dari > sampai) [dari, sampai] = [sampai, dari];
  return { dari, sampai, awal: rentangHariWib(dari).dari, akhir: rentangHariWib(sampai).sampai };
}

dashboardRoutes.get("/laporan", admin, async (req, res) => {
  const r = bacaRentang(req);
  const tab = req.query.tab === "terlaris" || req.query.tab === "menipis" ? req.query.tab : "penjualan";
  res.render("pages/reports/index", {
    pageTitle: "Laporan",
    crumbs: [{ label: "Laporan" }],
    tab,
    dari: r.dari,
    sampai: r.sampai,
    ringkas: tab === "penjualan" ? await laporan.ringkasan(r.awal, r.akhir) : null,
    transaksi: tab === "penjualan" ? await laporan.transaksiSelesai(r.awal, r.akhir) : [],
    terlaris: tab === "terlaris" ? await laporan.barangTerlaris(r.awal, r.akhir) : [],
    menipis: tab === "menipis" ? await laporan.barangMenipis() : [],
  });
});

// Sel yang diawali = + - @ diberi tanda petik supaya tidak dijalankan sebagai rumus oleh spreadsheet.
const sel = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;

dashboardRoutes.get("/laporan/penjualan.csv", admin, async (req, res) => {
  const r = bacaRentang(req);
  const baris = (await laporan.transaksiSelesai(r.awal, r.akhir)).map((s) =>
    [s.nomor, tanggalJam(s.tanggal), s.kasir.nama, s._count.items, s.total].map(sel).join(";"),
  );
  res.attachment(`penjualan-${r.dari}-sd-${r.sampai}.csv`).type("text/csv; charset=utf-8");
  res.send("\uFEFF" + ["Nomor;Waktu;Kasir;Jumlah item;Total", ...baris].join("\r\n"));
});
