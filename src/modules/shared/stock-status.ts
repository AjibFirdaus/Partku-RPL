export type StatusStok = "aman" | "menipis" | "habis";

/**
 * BR-07: Habis jika stok = 0; Menipis jika 0 < stok <= stok minimum; Aman jika stok > stok minimum.
 * Stok tidak pernah negatif (BR-01), tetapi nilai <= 0 tetap dianggap Habis.
 */
export function statusStok(stok: number, stokMinimum: number): StatusStok {
  if (stok <= 0) return "habis";
  if (stok <= stokMinimum) return "menipis";
  return "aman";
}
