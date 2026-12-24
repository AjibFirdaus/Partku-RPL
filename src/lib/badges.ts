// Pemetaan status ke badge: 06-design-system.md §8. Status selalu ikon + teks + warna (R-12).
// Mengubah peta ini berarti mengubah BR-02 dan BR-07 juga.

export interface DefinisiBadge {
  label: string;
  kelas: string;
  ikon: string;
}

export const BADGES: Record<string, Record<string, DefinisiBadge>> = {
  stok: {
    aman: { label: "Aman", kelas: "badge-ok", ikon: "check" },
    menipis: { label: "Menipis", kelas: "badge-warn", ikon: "triangle-alert" },
    habis: { label: "Habis", kelas: "badge-bad", ikon: "circle-x" },
  },
  po: {
    draft: { label: "Draft", kelas: "badge-draft", ikon: "pencil" },
    dipesan: { label: "Dipesan", kelas: "badge-ordered", ikon: "clock" },
    diterima: { label: "Diterima", kelas: "badge-ok", ikon: "package-check" },
    dibatalkan: { label: "Dibatalkan", kelas: "badge-canceled", ikon: "ban" },
  },
  transaksi: {
    selesai: { label: "Selesai", kelas: "badge-ok", ikon: "check" },
    void: { label: "Void", kelas: "badge-bad", ikon: "ban" },
  },
  aktif: {
    nonaktif: { label: "Nonaktif", kelas: "badge-inactive", ikon: "eye-off" },
  },
};
