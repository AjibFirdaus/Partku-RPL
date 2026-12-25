import { afterAll, expect, test } from "vitest";
import { prisma } from "../../src/lib/prisma.js";
import { verifikasiLogin } from "../../src/modules/auth/auth.service.js";
import { buatPengguna, resetPassword, ubahPengguna, ubahStatusPengguna } from "../../src/modules/users/users.service.js";

const username = `uji-${Date.now()}`;
const dibuat: number[] = [];

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: dibuat } } });
  await prisma.$disconnect();
});

test("tambah, reset password, nonaktifkan, dan lindungi akun sendiri", async () => {
  const data = { nama: "Uji", username, role: "admin" as const };
  const id = await buatPengguna({ ...data, password: "rahasia-1" });
  dibuat.push(id);
  await expect(buatPengguna({ ...data, password: "rahasia-1" })).rejects.toThrow("Username");

  await resetPassword(id, "rahasia-2");
  expect(await verifikasiLogin(username, "rahasia-1")).toBeNull();
  expect(await verifikasiLogin(username, "rahasia-2")).not.toBeNull();

  await expect(ubahStatusPengguna(id, false, id)).rejects.toThrow();
  await expect(ubahPengguna(id, { ...data, role: "kasir" }, id)).rejects.toThrow();

  await ubahStatusPengguna(id, false, 0);
  expect(await verifikasiLogin(username, "rahasia-2")).toBeNull();
});
