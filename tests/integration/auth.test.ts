import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { ambilCsrf, idSesi, masukSebagai, pesanAlert } from "../helpers/app.js";
import { buatPengguna, kosongkanPengguna } from "../helpers/db.js";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  app = createApp();
  await kosongkanPengguna();
  await buatPengguna({ username: "admin", password: "admin123", role: "admin", nama: "Admin Toko" });
  await buatPengguna({ username: "kasir1", password: "kasir123", role: "kasir", nama: "Kasir 1" });
  await buatPengguna({ username: "lama", password: "lama123", role: "kasir", aktif: false });
});

afterAll(async () => {
  await kosongkanPengguna();
  await prisma.$disconnect();
});

describe("TC-AUTH-01 masuk (FR-AUTH-01)", () => {
  it("Admin masuk dengan password benar dan diarahkan ke Dashboard", async () => {
    const agen = request.agent(app);
    const res = await masukSebagai(agen, "admin", "admin123");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/dashboard");

    const dashboard = await agen.get("/dashboard");
    expect(dashboard.status).toBe(200);
    expect(dashboard.text).toContain("Admin Toko");
  });

  it("Kasir diarahkan ke halaman Kasir", async () => {
    const res = await masukSebagai(request.agent(app), "kasir1", "kasir123");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/kasir");
  });

  it("username tidak membedakan huruf besar dan kecil", async () => {
    const res = await masukSebagai(request.agent(app), "ADMIN", "admin123");
    expect(res.status).toBe(302);
  });

  it("pengguna yang sudah masuk dan membuka /login dialihkan ke halaman utamanya", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "kasir1", "kasir123");
    const res = await agen.get("/login");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/kasir");
  });

  it("halaman login memuat username, password, dan satu tombol utama", async () => {
    const res = await request(app).get("/login");
    expect(res.status).toBe(200);
    expect(res.text).toContain('name="username"');
    expect(res.text).toContain('type="password"');
    expect(res.text).toContain(">Masuk<");
    expect(res.text.match(/btn-primary/g)).toHaveLength(1);
    expect(res.text).not.toMatch(/lupa/i);
  });
});

describe("TC-AUTH-02 login gagal (FR-AUTH-02)", () => {
  it("password salah, username tidak ada, dan akun nonaktif memberi pesan umum yang sama", async () => {
    const salahPassword = await masukSebagai(request.agent(app), "admin", "salah");
    const salahUsername = await masukSebagai(request.agent(app), "tidak-ada", "admin123");
    const nonaktif = await masukSebagai(request.agent(app), "lama", "lama123");

    for (const res of [salahPassword, salahUsername, nonaktif]) {
      expect(res.status).toBe(401);
      expect(pesanAlert(res.text)).toBe("Username atau password salah.");
    }
  });

  it("isian password dikosongkan dan username tetap terisi", async () => {
    const res = await masukSebagai(request.agent(app), "admin", "salah");
    expect(res.text).toMatch(/<input id="password" name="password" type="password" autocomplete="current-password">/);
    expect(res.text).toContain('value="admin"');
    expect(res.text).not.toContain("salah</");
  });

  it("kolom kosong ditolak dengan petunjuk mengisi", async () => {
    const res = await masukSebagai(request.agent(app), "", "");
    expect(res.status).toBe(400);
    expect(pesanAlert(res.text)).toBe("Isi username dan password.");
  });

  it("setelah 5 percobaan gagal dalam semenit, percobaan berikutnya ditolak (429)", async () => {
    const agen = request.agent(createApp({ batasLogin: 5 }));
    for (let i = 0; i < 5; i++) {
      expect((await masukSebagai(agen, "admin", "salah")).status).toBe(401);
    }
    const res = await masukSebagai(agen, "admin", "salah");
    expect(res.status).toBe(429);
    expect(pesanAlert(res.text)).toBe("Terlalu banyak percobaan. Coba lagi dalam 1 menit.");
  });

  it("login yang berhasil tidak menghabiskan jatah percobaan", async () => {
    const agen = request.agent(createApp({ batasLogin: 2 }));
    for (let i = 0; i < 4; i++) {
      const res = await masukSebagai(agen, "admin", "admin123");
      expect(res.status).toBe(302);
      await agen.post("/logout").type("form").send({ _csrf: ambilCsrf((await agen.get("/dashboard")).text) });
    }
  });
});

describe("TC-AUTH-03 akses menurut peran (FR-AUTH-03)", () => {
  it("Kasir mendapat 403 di /pengguna, /pembelian, dan /dashboard", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "kasir1", "kasir123");
    for (const alamat of ["/pengguna", "/pembelian", "/dashboard", "/laporan", "/pengguna/1/ubah"]) {
      const res = await agen.get(alamat);
      expect(res.status, alamat).toBe(403);
      expect(res.text).toContain("Tidak punya akses");
    }
  });

  it("Kasir tidak lolos dengan huruf besar atau garis miring tambahan", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "kasir1", "kasir123");
    for (const alamat of ["/Pengguna", "/PEMBELIAN/", "/Dashboard", "/Laporan/"]) {
      expect((await agen.get(alamat)).status, alamat).toBe(403);
    }
  });

  it("halaman 403 mengarahkan Kasir kembali ke halaman Kasir", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "kasir1", "kasir123");
    const res = await agen.get("/pengguna");
    expect(res.text).toContain('href="/kasir">Kembali ke halaman utama');
  });

  it("Admin tidak ditolak di alamat Admin", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "admin", "admin123");
    expect((await agen.get("/pengguna")).status).not.toBe(403);
    expect((await agen.get("/dashboard")).status).toBe(200);
  });

  it("menu Kasir hanya Barang, Kasir, dan Penjualan", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "kasir1", "kasir123");
    const res = await agen.get("/kasir");
    expect(res.status).toBe(200);
    for (const menu of ["Barang", "Kasir", "Penjualan"]) expect(res.text).toContain(`>${menu}</a>`);
    for (const menu of ["Dashboard", "Pembelian", "Laporan", "Pengguna"]) expect(res.text).not.toContain(`>${menu}</a>`);
  });
});

describe("TC-AUTH-04 pengguna belum login (FR-AUTH-03)", () => {
  it("halaman terproteksi mengarahkan ke login", async () => {
    for (const alamat of ["/", "/barang", "/dashboard", "/kasir", "/tidak-ada"]) {
      const res = await request(app).get(alamat);
      expect(res.status, alamat).toBe(302);
      expect(res.headers.location, alamat).toBe("/login");
    }
  });
});

describe("TC-AUTH-05 keluar (FR-AUTH-04)", () => {
  it("keluar mengakhiri sesi dan halaman terproteksi tidak bisa dibuka lagi", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "admin", "admin123");
    const dashboard = await agen.get("/dashboard");
    expect(dashboard.headers["cache-control"]).toContain("no-store");

    const keluar = await agen.post("/logout").type("form").send({ _csrf: ambilCsrf(dashboard.text) });
    expect(keluar.status).toBe(302);
    expect(keluar.headers.location).toBe("/login");

    const sesudah = await agen.get("/dashboard");
    expect(sesudah.status).toBe(302);
    expect(sesudah.headers.location).toBe("/login");
  });

  it("menu Keluar ada di top bar dan membawa token CSRF", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "admin", "admin123");
    const res = await agen.get("/dashboard");
    expect(res.text).toContain('action="/logout"');
    expect(res.text).toContain(">Keluar<");
    expect(ambilCsrf(res.text)).toHaveLength(64);
  });
});

describe("CSRF (NFR-SEC-03, TC-NFR-05b)", () => {
  it("kirim login tanpa token ditolak 403", async () => {
    const res = await request(app).post("/login").type("form").send({ username: "admin", password: "admin123" });
    expect(res.status).toBe(403);
    expect(res.text).toContain("Permintaan tidak dapat diproses");
    expect(res.text).toContain("Muat ulang");
  });

  it("kirim login dengan token salah ditolak 403", async () => {
    const agen = request.agent(app);
    await agen.get("/login");
    const res = await agen.post("/login").type("form").send({ _csrf: "salah", username: "admin", password: "admin123" });
    expect(res.status).toBe(403);
  });

  it("keluar dengan token salah ditolak dan sesi tetap hidup", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "admin", "admin123");
    const res = await agen.post("/logout").type("form").send({ _csrf: "salah" });
    expect(res.status).toBe(403);
    expect((await agen.get("/dashboard")).status).toBe(200);
  });

  it("token dari sesi lain tidak berlaku", async () => {
    const agenA = request.agent(app);
    const agenB = request.agent(app);
    await masukSebagai(agenA, "admin", "admin123");
    await masukSebagai(agenB, "kasir1", "kasir123");
    const tokenA = ambilCsrf((await agenA.get("/dashboard")).text);
    const res = await agenB.post("/logout").type("form").send({ _csrf: tokenA });
    expect(res.status).toBe(403);
  });
});

describe("keamanan sesi (NFR-SEC-04)", () => {
  it("ID sesi diganti saat login (mencegah session fixation)", async () => {
    const agen = request.agent(app);
    const halaman = await agen.get("/login");
    const sebelum = idSesi(halaman);
    const res = await agen.post("/login").type("form").send({ _csrf: ambilCsrf(halaman.text), username: "admin", password: "admin123" });
    const sesudah = idSesi(res);
    expect(sebelum).toBeTruthy();
    expect(sesudah).toBeTruthy();
    expect(sesudah).not.toBe(sebelum);
  });

  it("cookie sesi HttpOnly dan SameSite=Lax", async () => {
    const res = await request(app).get("/login");
    const cookie = String((res.headers["set-cookie"] as unknown as string[])[0]);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it("akun yang dinonaktifkan kehilangan akses walau sesinya masih ada", async () => {
    const agen = request.agent(app);
    await masukSebagai(agen, "kasir1", "kasir123");
    expect((await agen.get("/kasir")).status).toBe(200);

    await prisma.user.update({ where: { username: "kasir1" }, data: { aktif: false } });
    const res = await agen.get("/kasir");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/login");
  });

  it("password disimpan sebagai hash, bukan teks biasa (NFR-SEC-01)", async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { username: "admin" } });
    expect(user.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(user.passwordHash).not.toContain("admin123");
  });
});
