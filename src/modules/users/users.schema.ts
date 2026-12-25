import { z } from "zod";

const nama = z.string().trim().min(1, "Nama wajib diisi.").max(100, "Nama maksimal 100 karakter.");
// Username disimpan huruf kecil, sama seperti saat login.
const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,60}$/, "Username 3 sampai 60 karakter: huruf, angka, titik, garis bawah, atau strip.");
const role = z.enum(["admin", "kasir"], { error: "Pilih peran." });
// bcrypt hanya memakai 72 byte pertama.
const password = z.string().min(8, "Password minimal 8 karakter.").max(72, "Password maksimal 72 karakter.");

export const skemaUbah = z.object({ nama, username, role });
export const skemaTambah = skemaUbah.extend({ password });
export const skemaReset = z.object({ password });
