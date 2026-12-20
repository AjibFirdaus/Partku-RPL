import type { ErrorRequestHandler, RequestHandler, Response } from "express";

// Teks halaman galat: 08-page-specs.md P17. Judul pendek, satu kalimat, satu tombol, tanpa ilustrasi.
const HALAMAN_GALAT = {
  403: {
    judul: "Tidak punya akses",
    kalimat: "Peran Anda tidak dapat membuka halaman ini.",
    tombol: "Kembali ke halaman utama",
  },
  404: {
    judul: "Halaman tidak ditemukan",
    kalimat: "Alamat yang Anda buka tidak ada atau sudah dipindahkan.",
    tombol: "Kembali ke halaman utama",
  },
  500: {
    judul: "Terjadi gangguan",
    kalimat: "Permintaan belum dapat diproses. Data Anda tidak berubah. Coba lagi sebentar lagi.",
    tombol: "Muat ulang",
  },
} as const;

export function renderGalat(res: Response, status: 403 | 404 | 500): void {
  const h = HALAMAN_GALAT[status];
  res.status(status).render("errors/error", {
    pageTitle: h.judul,
    crumbs: [{ label: h.judul }],
    kode: status,
    judul: h.judul,
    kalimat: h.kalimat,
    tombol: h.tombol,
  });
}

export const tidakDitemukan: RequestHandler = (_req, res) => renderGalat(res, 404);

export const penangananGalat: ErrorRequestHandler = (err, _req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  renderGalat(res, 500);
};
