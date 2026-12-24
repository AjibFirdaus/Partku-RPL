-- Gambar barang: satu berkas lokal di public/uploads/products, atau NULL bila belum ada.
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "gambar" TEXT;

-- Pengaman kedua agar stok tidak pernah negatif (BR-01; lihat 05 §6.2).
DO $$
BEGIN
  ALTER TABLE "products" ADD CONSTRAINT "products_stok_nonnegatif" CHECK ("stok" >= 0);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
