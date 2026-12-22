// Alamat yang hanya boleh dibuka Admin (02-user-flow.md §1, 05-architecture-data.md §7).
// Dipasang sebagai pagar di app.ts, di samping pemeriksaan peran pada tiap rute modul (NFR-SEC-02).
// Alamat Admin dan Kasir sekaligus (/barang, /kasir, /penjualan) diatur per rute di modulnya.
export const ALAMAT_ADMIN_SAJA = ["/dashboard", "/pembelian", "/supplier", "/kategori", "/laporan", "/pengguna", "/dev"];

/**
 * Express mencocokkan alamat tanpa membedakan huruf besar-kecil dan mengabaikan garis miring di akhir,
 * jadi pagar harus menyamakan alamat dengan cara yang sama; kalau tidak, /Pengguna lolos dari pagar.
 */
export function normalisasiAlamat(path: string): string {
  let alamat = path;
  try {
    alamat = decodeURIComponent(path);
  } catch {
    // alamat tidak valid: dipakai apa adanya
  }
  return alamat.toLowerCase().replace(/\/{2,}/g, "/").replace(/\/+$/, "") || "/";
}

export function hanyaAdmin(path: string): boolean {
  const alamat = normalisasiAlamat(path);
  return ALAMAT_ADMIN_SAJA.some((a) => alamat === a || alamat.startsWith(`${a}/`));
}
