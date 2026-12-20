import { ZONA_WAKTU } from "../config/constants.js";

// Format tampilan (NFR-INT-04): Rp 1.250.000, 30 Des 2026, 30 Des 2026, 14.05. Waktu disimpan UTC, tampil WIB.

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const formatAngka = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

const formatBagian = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONA_WAKTU,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function bagian(d: Date | string) {
  const hasil: Record<string, string> = {};
  for (const p of formatBagian.formatToParts(new Date(d))) hasil[p.type] = p.value;
  return hasil;
}

/** `Rp 1.250.000` dengan spasi tak terputus setelah "Rp", tanpa desimal. */
export function rupiah(n: number): string {
  return `Rp\u00A0${formatAngka.format(n)}`;
}

/** Bilangan bulat dengan titik ribuan, untuk jumlah stok. */
export function angka(n: number): string {
  return formatAngka.format(n);
}

/** `30 Des 2026` */
export function tanggal(d: Date | string): string {
  const p = bagian(d);
  return `${Number(p.day)} ${BULAN[Number(p.month) - 1]} ${p.year}`;
}

/** `30 Des 2026, 14.05` */
export function tanggalJam(d: Date | string): string {
  const p = bagian(d);
  return `${tanggal(d)}, ${p.hour}.${p.minute}`;
}
