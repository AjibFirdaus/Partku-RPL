import bcrypt from "bcryptjs";
import type { Role } from "../../config/constants.js";
import { GalatValidasi, kodePrisma } from "../../lib/galat.js";
import { prisma } from "../../lib/prisma.js";

// Pengguna tidak pernah dihapus, hanya dinonaktifkan. Admin tidak bisa menonaktifkan atau menurunkan peran
// dirinya sendiri, jadi selalu ada Admin aktif yang bisa mengelola sistem.

export interface DataPengguna {
  nama: string;
  username: string;
  role: Role;
}

const kembar = (e: unknown): never => {
  if (kodePrisma(e) === "P2002") throw new GalatValidasi({ username: "Username sudah dipakai. Gunakan yang lain." });
  throw e;
};

export function daftarPengguna() {
  return prisma.user.findMany({
    orderBy: [{ aktif: "desc" }, { nama: "asc" }],
    select: { id: true, nama: true, username: true, role: true, aktif: true },
  });
}

export async function buatPengguna(d: DataPengguna & { password: string }): Promise<number> {
  const { password, ...data } = d;
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    return (await prisma.user.create({ data: { ...data, passwordHash }, select: { id: true } })).id;
  } catch (e) {
    return kembar(e);
  }
}

export async function ubahPengguna(id: number, d: DataPengguna, pelakuId: number): Promise<boolean> {
  if (id === pelakuId && d.role !== "admin") {
    throw new GalatValidasi({ role: "Anda tidak bisa mengubah peran akun sendiri." });
  }
  try {
    return (await prisma.user.updateMany({ where: { id }, data: d })).count > 0;
  } catch (e) {
    return kembar(e);
  }
}

export async function resetPassword(id: number, password: string): Promise<boolean> {
  const passwordHash = await bcrypt.hash(password, 10);
  return (await prisma.user.updateMany({ where: { id }, data: { passwordHash } })).count > 0;
}

export async function ubahStatusPengguna(id: number, aktif: boolean, pelakuId: number): Promise<boolean> {
  if (id === pelakuId && !aktif) throw new GalatValidasi({ aktif: "Anda tidak bisa menonaktifkan akun sendiri." });
  return (await prisma.user.updateMany({ where: { id }, data: { aktif } })).count > 0;
}
