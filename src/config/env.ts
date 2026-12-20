import "dotenv/config";
import { z } from "zod";

const skema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().min(1, "wajib diisi, lihat .env.example"),
  STORE_NAME: z.string().default("Nama Toko"),
  STORE_ADDRESS: z.string().default(""),
  DEV_ROLE: z.enum(["admin", "kasir"]).default("admin"),
});

const hasil = skema.safeParse(process.env);
if (!hasil.success) {
  const rincian = hasil.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
  console.error(`Konfigurasi .env tidak valid:\n${rincian}\nSalin .env.example ke .env lalu sesuaikan.`);
  process.exit(1);
}

export const env = hasil.data;
