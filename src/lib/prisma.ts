import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "../config/env.js";

// Prisma 7: koneksi lewat driver adapter. Batas waktu koneksi 5 detik supaya /health tidak menggantung.
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL, connectionTimeoutMillis: 5000 });

export const prisma = new PrismaClient({ adapter });
