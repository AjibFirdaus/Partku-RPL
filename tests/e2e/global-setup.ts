import { execSync } from "node:child_process";
import { E2E_DB } from "./db.js";

export default function () {
  if (process.env.E2E_LEWATI_MIGRASI) return;
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: E2E_DB }, stdio: "inherit" });
}
