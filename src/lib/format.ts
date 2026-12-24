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

/** `20261231`: tanggal WIB untuk nomor dokumen (BR-08). */
export function kodeTanggal(d: Date | string): string {
  const p = bagian(d);
  return `${p.year}${String(p.month).padStart(2, "0")}${String(p.day).padStart(2, "0")}`;
}

/** `2026-12-31`: tanggal WIB untuk kolom tanggal di formulir. */
export function tanggalIso(d: Date | string): string {
  const k = kodeTanggal(d);
  return `${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}`;
}

/** Awal dan akhir (eksklusif) satu hari kalender WIB, dari `YYYY-MM-DD`. WIB tidak memakai waktu musim panas. */
export function rentangHariWib(tanggalIsoStr: string): { dari: Date; sampai: Date } {
  const dari = new Date(`${tanggalIsoStr}T00:00:00+07:00`);
  return { dari, sampai: new Date(dari.getTime() + 24 * 60 * 60 * 1000) };
}
