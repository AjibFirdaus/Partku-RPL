import bcrypt from "bcryptjs";
import { ROLE, type Role } from "../../config/constants.js";
import { prisma } from "../../lib/prisma.js";

// Dipakai untuk membandingkan password ketika username tidak ada, supaya waktu jawab tidak membocorkan
// apakah username terdaftar (FR-AUTH-02).
const HASH_PALSU = bcrypt.hashSync("kata-sandi-palsu-untuk-menyamakan-waktu-jawab", 10);

export interface PenggunaMasuk {
  id: number;
  nama: string;
  role: Role;
}

/**
 * Memverifikasi username dan password (FR-AUTH-01). Mengembalikan null untuk semua kegagalan: username tidak ada,
 * password salah, atau akun nonaktif. Pemanggil tidak boleh membedakan penyebabnya kepada pengguna.
 * Username dibandingkan dalam huruf kecil; saat mengelola pengguna (FR-AUTH-05) simpan username dalam huruf kecil.
 * Layanan ini tidak tahu HTTP atau sesi (05 §1).
 */
export async function verifikasiLogin(username: string, password: string): Promise<PenggunaMasuk | null> {
  const user = await prisma.user.findUnique({ where: { username: username.toLowerCase() } });
  const cocok = await bcrypt.compare(password, user?.passwordHash ?? HASH_PALSU);

  if (!user || !user.aktif || !cocok) return null;
  if (user.role !== ROLE.ADMIN && user.role !== ROLE.KASIR) return null;
  return { id: user.id, nama: user.nama, role: user.role };
}
