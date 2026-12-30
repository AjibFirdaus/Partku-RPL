import "dotenv/config";
import { execSync } from "node:child_process";
import pg from "pg";

function alamat(): string {
  if (process.env.E2E_DATABASE_URL) return process.env.E2E_DATABASE_URL;
  const u = new URL(process.env.DATABASE_URL ?? "postgresql://partku:partku@localhost:5432/partku");
  u.pathname = "/partku_e2e";
  return u.toString();
}

export const E2E_DB = alamat();

// Pengaman: tes mengosongkan tabel, jadi hanya boleh ke basis data berakhiran _e2e.
if (!new URL(E2E_DB).pathname.endsWith("_e2e")) {
  throw new Error("E2E_DATABASE_URL harus menunjuk ke basis data berakhiran _e2e.");
}

export async function sql<T extends pg.QueryResultRow = any>(teks: string, nilai: unknown[] = []): Promise<T[]> {
  const c = new pg.Client({ connectionString: E2E_DB });
  await c.connect();
  try {
    return (await c.query<T>(teks, nilai)).rows;
  } finally {
    await c.end();
  }
}

export async function resetData(): Promise<void> {
  await sql(`TRUNCATE users, categories, products, suppliers, purchase_orders, purchase_order_items,
    sales, sale_items, stock_movements, document_counters RESTART IDENTITY CASCADE`);
  execSync("npx tsx prisma/seed.ts", { env: { ...process.env, DATABASE_URL: E2E_DB, SEED_ADMIN_PASSWORD: "admin123", SEED_KASIR_PASSWORD: "kasir123" }, stdio: "pipe" });
}

export const stok = async (sku: string) =>
  (await sql<{ stok: number }>("SELECT stok FROM products WHERE sku=$1", [sku]))[0]!.stok;
