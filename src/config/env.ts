import "dotenv/config";
import { z } from "zod";

const WAJIB = "wajib diisi, lihat .env.example";

const skema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z.string({ error: WAJIB }).min(1, WAJIB),
    SESSION_SECRET: z
      .string({ error: WAJIB })
      .min(32, "minimal 32 karakter. Buat dengan: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""),
    /** Sesi berakhir setelah sekian menit tanpa aktivitas (NFR-SEC-04). */
    SESSION_TIMEOUT_MENIT: z.coerce.number().int().min(1).default(120),
    STORE_NAME: z.string().default("Nama Toko"),
    STORE_ADDRESS: z.string().default(""),
  })
  .refine((v) => !(v.NODE_ENV === "production" && v.SESSION_SECRET.startsWith("ganti-dengan")), {
    path: ["SESSION_SECRET"],
    message: "masih memakai nilai contoh dari .env.example; ganti dengan teks acak sebelum production",
  });

const hasil = skema.safeParse(process.env);
if (!hasil.success) {
  const rincian = hasil.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
  console.error(`Konfigurasi .env tidak valid:\n${rincian}\nSalin .env.example ke .env lalu sesuaikan.`);
  process.exit(1);
}

export const env = hasil.data;
