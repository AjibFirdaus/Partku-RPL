import type { ErrorRequestHandler, RequestHandler, Response } from "express";

// Teks halaman galat: 08-page-specs.md P17. Judul pendek, satu kalimat, satu tombol, tanpa ilustrasi.
const HALAMAN_GALAT = {
  403: {
    status: 403,
    judul: "Tidak punya akses",
    kalimat: "Peran Anda tidak dapat membuka halaman ini.",
    tombol: "Kembali ke halaman utama",
    muatUlang: false,
  },
  404: {
    status: 404,
    judul: "Halaman tidak ditemukan",
    kalimat: "Alamat yang Anda buka tidak ada atau sudah dipindahkan.",
    tombol: "Kembali ke halaman utama",
    muatUlang: false,
  },
  500: {
    status: 500,
    judul: "Terjadi gangguan",
    kalimat: "Permintaan belum dapat diproses. Data Anda tidak berubah. Coba lagi sebentar lagi.",
    tombol: "Muat ulang",
    muatUlang: true,
  },
  // Token CSRF tidak ada atau tidak cocok (NFR-SEC-03): halaman kedaluwarsa atau kiriman dari situs lain.
  csrf: {
    status: 403,
    judul: "Permintaan tidak dapat diproses",
    kalimat: "Halaman ini sudah kedaluwarsa atau permintaan berasal dari tempat lain. Muat ulang halaman, lalu coba lagi.",
    tombol: "Muat ulang",
    muatUlang: true,
  },
} as const;

export type JenisGalat = keyof typeof HALAMAN_GALAT;

export function renderGalat(res: Response, jenis: JenisGalat): void {
  const h = HALAMAN_GALAT[jenis];
  res.status(h.status).render("errors/error", {
    pageTitle: h.judul,
    crumbs: [{ label: h.judul }],
    // Pengguna yang sudah masuk melihat shell; tamu melihat halaman polos (layouts/auth.njk).
    layoutGalat: res.locals.user ? "layouts/base.njk" : "layouts/auth.njk",
    judul: h.judul,
    kalimat: h.kalimat,
    tombol: h.tombol,
    muatUlang: h.muatUlang,
  });
}

export const tidakDitemukan: RequestHandler = (_req, res) => renderGalat(res, 404);

export const penangananGalat: ErrorRequestHandler = (err, _req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  renderGalat(res, 500);
};
