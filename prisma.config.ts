import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7: URL koneksi dan perintah seed ada di sini, bukan di schema.prisma.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Sengaja tidak memakai env(): env() melempar galat bila DATABASE_URL belum ada, sehingga
    // `npm install` (postinstall -> prisma generate) gagal di mesin yang belum punya .env.
    // Perintah yang memang butuh basis data (migrate, db seed) memberi pesan jelas bila URL kosong.
    url: process.env.DATABASE_URL ?? "",
  },
});
