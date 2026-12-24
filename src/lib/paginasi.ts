// Paginasi: 20 baris per halaman (06-design-system.md §7).
export const UKURAN_HALAMAN = 20;

export interface InfoHalaman {
  halaman: number;
  jumlahHalaman: number;
  total: number;
  /** Nomor baris pertama dan terakhir yang ditampilkan, untuk "Menampilkan 21-40 dari 132". */
  dari: number;
  sampai: number;
  lewati: number;
}

export function hitungHalaman(total: number, halamanDiminta: number, ukuran = UKURAN_HALAMAN): InfoHalaman {
  const jumlahHalaman = Math.max(1, Math.ceil(total / ukuran));
  const halaman = Math.min(Math.max(1, halamanDiminta), jumlahHalaman);
  const lewati = (halaman - 1) * ukuran;
  return {
    halaman,
    jumlahHalaman,
    total,
    dari: total === 0 ? 0 : lewati + 1,
    sampai: Math.min(lewati + ukuran, total),
    lewati,
  };
}

/** Menyusun alamat dengan parameter yang terisi saja. */
export function buatUrl(path: string, params: Record<string, string | number | undefined | null>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
