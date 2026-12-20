import { ROLE, type Role } from "./constants.js";

// Akses menu per peran: 02-user-flow.md §1. Kategori dan Supplier ada di dalam Barang dan Pembelian.
interface ItemMenu {
  label: string;
  href: string;
  peran: Role[];
}

const SEMUA_MENU: ItemMenu[] = [
  { label: "Dashboard", href: "/dashboard", peran: [ROLE.ADMIN] },
  { label: "Barang", href: "/barang", peran: [ROLE.ADMIN, ROLE.KASIR] },
  { label: "Pembelian", href: "/pembelian", peran: [ROLE.ADMIN] },
  { label: "Kasir", href: "/kasir", peran: [ROLE.ADMIN, ROLE.KASIR] },
  { label: "Penjualan", href: "/penjualan", peran: [ROLE.ADMIN, ROLE.KASIR] },
  { label: "Laporan", href: "/laporan", peran: [ROLE.ADMIN] },
  { label: "Pengguna", href: "/pengguna", peran: [ROLE.ADMIN] },
];

export function buatMenu(peran: Role, path: string) {
  return SEMUA_MENU.filter((m) => m.peran.includes(peran)).map((m) => ({
    label: m.label,
    href: m.href,
    aktif: path === m.href || path.startsWith(`${m.href}/`),
  }));
}

/** Halaman utama setelah masuk: Dashboard untuk Admin, Kasir untuk Kasir. */
export function halamanUtama(peran: Role): string {
  return peran === ROLE.KASIR ? "/kasir" : "/dashboard";
}
