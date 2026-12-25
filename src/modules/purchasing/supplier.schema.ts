import { z } from "zod";

const opsional = (label: string, maks: number) =>
  z.string().trim().max(maks, `${label} maksimal ${maks} karakter.`).default("");

export const skemaSupplier = z.object({
  nama: z
    .string({ error: "Nama supplier wajib diisi." })
    .trim()
    .min(1, "Nama supplier wajib diisi.")
    .max(100, "Nama supplier maksimal 100 karakter."),
  kontak: opsional("Kontak", 60),
  telepon: opsional("Telepon", 30),
  alamat: opsional("Alamat", 200),
});

export type DataSupplier = z.output<typeof skemaSupplier>;
