import "dotenv/config";
import { spawnSync } from "node:child_process";

// Menerapkan migrasi ke basis data uji (partku_test). Dijalankan otomatis sebelum `npm test` (pretest).
const url = process.env.TEST_DATABASE_URL;
if (!url) {
  console.error("TEST_DATABASE_URL belum diisi di .env (lihat .env.example).");
  process.exit(1);
}

console.log("Menerapkan migrasi ke basis data uji...");
const hasil = spawnSync("npx prisma migrate deploy", {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, DATABASE_URL: url },
});
process.exit(hasil.status ?? 1);
