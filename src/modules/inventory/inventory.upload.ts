import multer from "multer";
import type { RequestHandler } from "express";
import { BATAS_GAMBAR_BYTE, PESAN_GAMBAR_TERLALU_BESAR } from "../../lib/gambar.js";

// Parser multipart untuk form barang (gambar). Harus berjalan SEBELUM periksaCsrf supaya kolom _csrf
// di dalam multipart sudah terbaca. Hanya rute form barang yang diproses; rute lain tidak tersentuh.
const unggah = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: BATAS_GAMBAR_BYTE, files: 1, fields: 40 },
}).single("gambar");

const RUTE_FORM_BARANG = /^\/barang(?:\/\d+\/ubah)?\/?$/;

function pesanGalatUnggah(err: unknown): string {
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") return PESAN_GAMBAR_TERLALU_BESAR;
  return "Gambar belum bisa diunggah. Coba unggah satu berkas JPG, PNG, atau WebP.";
}

export const unggahGambarBarang: RequestHandler = (req, res, next) => {
  if (req.method !== "POST" || !req.is("multipart/form-data") || !RUTE_FORM_BARANG.test(req.path)) return next();
  unggah(req, res, (err: unknown) => {
    // Galat ukuran/format disimpan dulu; controller menampilkannya di bawah kolom gambar setelah CSRF lolos.
    if (err) res.locals.galatUnggah = pesanGalatUnggah(err);
    next();
  });
};
