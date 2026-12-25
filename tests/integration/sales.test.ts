import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { env } from "../../src/config/env.js";
import { prisma } from "../../src/lib/prisma.js";
import { resetKirimSekali } from "../../src/modules/sales/kirim-sekali.js";
import { checkout } from "../../src/modules/sales/sales.service.js";
import { type Agen, ambilCsrf, ambilDataKasir, ambilTokenKirim, jual, masukSebagai } from "../helpers/app.js";
import { buatBarang, buatKategori, buatPengguna, kosongkanBasisData } from "../helpers/db.js";

let app: ReturnType<typeof createApp>;
let admin: Agen;
let kasir: Agen;
let kasir2: Agen;
let adminId: number;
let kasirId: number;
let kasir2Id: number;
let categoryId: number;
let fan: { id: number };
let tps: { id: number };
let cooler: { id: number };

const NBSP = "\u00A0";

beforeEach(async () => {
  resetKirimSekali();
  app = createApp();
  await kosongkanBasisData();
  adminId = (await buatPengguna({ username: "admin", password: "admin123", role: "admin", nama: "Admin Toko" })).id;
  kasirId = (await buatPengguna({ username: "kasir1", password: "kasir123", role: "kasir", nama: "Kasir 1" })).id;
  kasir2Id = (await buatPengguna({ username: "kasir2", password: "kasir123", role: "kasir", nama: "Kasir 2" })).id;
  categoryId = (await buatKategori("Pendingin")).id;
  fan = await buatBarang({ categoryId, sku: "FAN-12-008", nama: "Fan casing 12 cm", merek: "Deepcool", spesifikasi: "12 cm, 3-pin", stok: 24, stokMinimum: 6, hargaBeli: 28000, hargaJual: 40000, garansiBulan: 12 });
  tps = await buatBarang({ categoryId, sku: "TPS-4G-007", nama: "Thermal paste 4 g", merek: "Arctic", spesifikasi: "Universal", stok: 3, stokMinimum: 8, hargaJual: 32000 });
  cooler = await buatBarang({ categoryId, sku: "CLR-TW-006", nama: "CPU cooler tower", merek: "Deepcool", spesifikasi: "Socket AM4, AM5", stok: 0, stokMinimum: 2, hargaJual: 230000, garansiBulan: 12 });
  admin = request.agent(app);
  kasir = request.agent(app);
  kasir2 = request.agent(app);
  await masukSebagai(admin, "admin", "admin123");
  await masukSebagai(kasir, "kasir1", "kasir123");
  await masukSebagai(kasir2, "kasir2", "kasir123");
});

afterAll(async () => {
  await kosongkanBasisData();
  await prisma.$disconnect();
});

const stokDi = async (id: number) => (await prisma.product.findUniqueOrThrow({ where: { id } })).stok;

describe("halaman Kasir (P12)", () => {
  it("dibuka Admin dan Kasir, memuat pencarian, keranjang, token kirim, dan satu tombol utama", async () => {
    for (const agen of [admin, kasir]) {
      const res = await agen.get("/kasir");
      expect(res.status).toBe(200);
      expect(res.text).toContain('id="kasir-cari"');
      expect(res.text).toContain("Cari barang lalu tambahkan ke keranjang.");
      expect(res.text).toContain("Simpan dan cetak nota");
      expect(res.text).toContain("Halaman Kasir memerlukan JavaScript");
      expect(ambilTokenKirim(res.text)).toHaveLength(32);
      expect(res.text.match(/btn btn-primary/g)).toHaveLength(1);
      expect(ambilDataKasir(res.text)).toEqual({ keranjang: [], bayar: "" });
    }
  });

  it("tiap pembukaan halaman memberi token baru", async () => {
    const a = ambilTokenKirim((await kasir.get("/kasir")).text);
    const b = ambilTokenKirim((await kasir.get("/kasir")).text);
    expect(a).not.toBe(b);
  });

  it("tamu diarahkan ke login", async () => {
    expect((await request(app).get("/kasir")).headers.location).toBe("/login");
    expect((await request(app).get("/kasir/cari?q=fan")).headers.location).toBe("/login");
  });
});

describe("pencarian Kasir /kasir/cari (FR-SAL-01)", () => {
  it("mengembalikan barang aktif dengan stok dan status, tanpa harga beli", async () => {
    await buatBarang({ categoryId, sku: "MATI-001", nama: "Fan mati", aktif: false });
    const res = await kasir.get("/kasir/cari").query({ q: "fan" });
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body.hasil.map((h: { sku: string }) => h.sku)).toEqual(["FAN-12-008"]);
    expect(res.body.hasil[0]).toMatchObject({ nama: "Fan casing 12 cm", stok: 24, status: "aman", hargaJual: 40000, garansiBulan: 12 });
    expect(JSON.stringify(res.body)).not.toContain("hargaBeli");
    expect(JSON.stringify(res.body)).not.toContain("28000");
  });

  it("mencari spesifikasi dan menandai Habis dan Menipis", async () => {
    const am4 = await kasir.get("/kasir/cari").query({ q: "am4" });
    expect(am4.body.hasil).toMatchObject([{ sku: "CLR-TW-006", stok: 0, status: "habis" }]);
    const paste = await kasir.get("/kasir/cari").query({ q: "thermal" });
    expect(paste.body.hasil[0]).toMatchObject({ status: "menipis" });
  });

  it("kata kosong, wildcard, dan teks aneh tidak merusak pencarian", async () => {
    expect((await kasir.get("/kasir/cari")).body.hasil).toEqual([]);
    expect((await kasir.get("/kasir/cari").query({ q: "%" })).body.hasil).toEqual([]);
    expect((await kasir.get("/kasir/cari").query({ q: "' OR 1=1 --" })).status).toBe(200);
  });
});

describe("TC-SAL-01, 06 simpan transaksi dan nota (FR-SAL-06, 08)", () => {
  it("menyimpan, mengalihkan ke nota, dan nota memuat snapshot, total, kembalian, dan garansi", async () => {
    const res = await jual(kasir, [[fan.id, 2], [tps.id, 1]], "120000");
    expect(res.status).toBe(302);
    const sale = await prisma.sale.findFirstOrThrow({ include: { items: true } });
    expect(res.headers.location).toBe(`/penjualan/${sale.id}?cetak=1`);
    expect(sale).toMatchObject({ total: 112000, bayar: 120000, kembalian: 8000, kasirId, status: "selesai" });
    expect(await stokDi(fan.id)).toBe(22);
    expect(await stokDi(tps.id)).toBe(2);

    const nota = await kasir.get(res.headers.location);
    expect(nota.status).toBe(200);
    expect(nota.text).toContain(env.STORE_NAME);
    expect(nota.text).toContain(sale.nomor);
    expect(nota.text).toContain("Kasir: Kasir 1");
    expect(nota.text).toContain("Fan casing 12 cm");
    expect(nota.text).toContain("2 x 40.000");
    expect(nota.text).toContain("<span>80.000</span>");
    expect(nota.text).toContain("Garansi 12 bulan");
    expect(nota.text.match(/Garansi \d+ bulan/g)).toHaveLength(1); // thermal paste tanpa garansi
    expect(nota.text).toContain("<span>Total</span><span>112.000</span>");
    expect(nota.text).toContain("<span>Tunai</span><span>120.000</span>");
    expect(nota.text).toContain("<span>Kembali</span><span>8.000</span>");
    expect(nota.text).toContain("Simpan nota ini sebagai bukti");
    expect(nota.text).toContain("data-cetak-otomatis");
  });

  it("nota dibuka tanpa cetak otomatis dari riwayat, dan nota memakai snapshot walau barang berubah", async () => {
    await jual(kasir, [[fan.id, 1]], "40000");
    const sale = await prisma.sale.findFirstOrThrow();
    await prisma.product.update({ where: { id: fan.id }, data: { nama: "Nama baru", hargaJual: 99999, garansiBulan: 6 } });
    const nota = await kasir.get(`/penjualan/${sale.id}`);
    expect(nota.text).not.toContain("data-cetak-otomatis");
    expect(nota.text).toContain("Fan casing 12 cm");
    expect(nota.text).not.toContain("Nama baru");
    expect(nota.text).toContain("Garansi 12 bulan");
  });

  it("nama barang berisi HTML tampil sebagai teks di nota", async () => {
    const jahat = await buatBarang({ categoryId, sku: "XSS-001", nama: "<img src=x onerror=alert(1)>", stok: 3, hargaJual: 1000 });
    await jual(kasir, [[jahat.id, 1]], "1000");
    const sale = await prisma.sale.findFirstOrThrow();
    const nota = await kasir.get(`/penjualan/${sale.id}`);
    expect(nota.text).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(nota.text).not.toContain("<img src=x");
  });

  it("transaksi Void menampilkan peringatan dan tidak mencetak otomatis", async () => {
    await jual(admin, [[fan.id, 1]], "40000");
    const sale = await prisma.sale.findFirstOrThrow();
    await prisma.sale.update({ where: { id: sale.id }, data: { status: "void", alasanVoid: "salah input jumlah", voidOleh: adminId, voidPada: new Date() } });
    const nota = await admin.get(`/penjualan/${sale.id}?cetak=1`);
    expect(nota.text).toContain("Transaksi dibatalkan oleh Admin Toko pada");
    expect(nota.text).toContain("Alasan: salah input jumlah.");
    expect(nota.text).not.toContain("data-cetak-otomatis");
  });
});

describe("TC-SAL-03, 05 galat saat simpan: keranjang tetap, pesan menyebut cara memperbaiki", () => {
  it("stok kurang: 409 dengan pesan P12, keranjang diisi ulang dari server, token tetap", async () => {
    const halaman = await kasir.get("/kasir");
    const token = ambilTokenKirim(halaman.text);
    const res = await jual(kasir, [[tps.id, 4]], "200000", { token });
    expect(res.status).toBe(409);
    expect(res.text).toContain("Transaksi belum tersimpan. Stok Thermal paste 4 g tinggal 3. Ubah jumlahnya.");
    expect(ambilTokenKirim(res.text)).toBe(token);
    const data = ambilDataKasir(res.text);
    expect(data.bayar).toBe("200000");
    expect(data.keranjang).toMatchObject([{ id: tps.id, qty: 4, stok: 3, hargaJual: 32000, tersedia: true }]);
    expect(await prisma.sale.count()).toBe(0);
    expect(await stokDi(tps.id)).toBe(3);
  });

  it("barang habis di keranjang: pesan menyebut habis", async () => {
    const res = await jual(kasir, [[cooler.id, 1]], "999999");
    expect(res.status).toBe(409);
    expect(res.text).toContain("Stok CPU cooler tower habis. Ubah jumlahnya.");
  });

  it("barang yang dinonaktifkan sejak ditambahkan: pesan dan penanda tidak tersedia", async () => {
    await prisma.product.update({ where: { id: fan.id }, data: { aktif: false } });
    const res = await jual(kasir, [[fan.id, 1]], "40000");
    expect(res.status).toBe(409);
    expect(res.text).toContain("Fan casing 12 cm sudah dinonaktifkan. Hapus dari keranjang.");
    expect(ambilDataKasir(res.text).keranjang[0]).toMatchObject({ id: fan.id, tersedia: false });
  });

  it("bayar kurang Rp 1 ditolak dan menyebut kekurangan", async () => {
    const res = await jual(kasir, [[fan.id, 2]], "79999");
    expect(res.status).toBe(400);
    expect(res.text).toContain(`Uang kurang Rp${NBSP}1.`);
    expect(await prisma.sale.count()).toBe(0);
    expect((await jual(kasir, [[fan.id, 2]], "80000")).status).toBe(302);
  });

  it("jumlah 0, negatif, desimal, atau huruf ditolak", async () => {
    for (const qty of ["0", "-1", "1.5", "abc", ""]) {
      const res = await kasir.post("/kasir").type("form").send(
        new URLSearchParams({
          _csrf: ambilCsrf((await kasir.get("/kasir")).text),
          tokenKirim: "a".repeat(32),
          bayar: "100000",
          productId: String(fan.id),
          qty,
        }).toString(),
      );
      expect(res.status, qty).toBe(400);
      expect(res.text, qty).toContain("Jumlah harus berupa bilangan bulat, minimal 1.");
    }
    expect(await prisma.sale.count()).toBe(0);
  });

  it("keranjang kosong, bayar kosong, dan token rusak ditolak", async () => {
    const kosong = await jual(kasir, [], "1000");
    expect(kosong.status).toBe(400);
    expect(kosong.text).toContain("Keranjang masih kosong. Cari barang lalu tambahkan ke keranjang.");

    const tanpaBayar = await jual(kasir, [[fan.id, 1]], "");
    expect(tanpaBayar.status).toBe(400);
    expect(tanpaBayar.text).toContain("Jumlah bayar wajib diisi.");

    const tokenRusak = await jual(kasir, [[fan.id, 1]], "40000", { token: "xyz" });
    expect(tokenRusak.status).toBe(400);
    expect(tokenRusak.text).toContain("Halaman Kasir sudah kedaluwarsa. Muat ulang halaman, lalu coba lagi.");
    expect(await prisma.sale.count()).toBe(0);
  });

  it("nama barang berisi </script> tidak keluar dari blok data (XSS)", async () => {
    const jahat = await buatBarang({ categoryId, sku: "JHT-001", nama: "</script><script>alert(1)</script>", stok: 1, hargaJual: 1000 });
    const res = await jual(kasir, [[jahat.id, 5]], "99999");
    expect(res.status).toBe(409);
    expect(res.text).not.toContain("</script><script>alert(1)");
    expect(ambilDataKasir(res.text).keranjang[0].nama).toBe("</script><script>alert(1)</script>");
  });

  it("tanpa token CSRF ditolak 403 dan tidak menyimpan apa pun (NFR-SEC-03)", async () => {
    const res = await jual(kasir, [[fan.id, 1]], "40000", { tanpaCsrf: true });
    expect(res.status).toBe(403);
    expect(await prisma.sale.count()).toBe(0);
    expect(await stokDi(fan.id)).toBe(24);
  });
});

describe("TC-SAL-16 kirim ganda", () => {
  it("dua kiriman bersamaan dengan token sama menghasilkan satu transaksi dan nota yang sama", async () => {
    const halaman = await kasir.get("/kasir");
    const params = new URLSearchParams({
      _csrf: ambilCsrf(halaman.text),
      tokenKirim: ambilTokenKirim(halaman.text),
      bayar: "80000",
      productId: String(fan.id),
      qty: "2",
    }).toString();
    const [a, b] = await Promise.all([kasir.post("/kasir").type("form").send(params), kasir.post("/kasir").type("form").send(params)]);
    expect([a.status, b.status]).toEqual([302, 302]);
    expect(a.headers.location).toBe(b.headers.location);
    expect(await prisma.sale.count()).toBe(1);
    expect(await stokDi(fan.id)).toBe(22);
    expect(await prisma.stockMovement.count({ where: { productId: fan.id } })).toBe(1);

    // Kirim ulang sesudahnya (tombol muat ulang): tetap nota yang sama, stok tidak berkurang lagi.
    const ulang = await kasir.post("/kasir").type("form").send(params);
    expect(ulang.status).toBe(302);
    expect(ulang.headers.location).toBe(a.headers.location);
    expect(await prisma.sale.count()).toBe(1);
    expect(await stokDi(fan.id)).toBe(22);
  });

  it("kiriman yang gagal tidak menghabiskan token: setelah keranjang diperbaiki, token yang sama berhasil", async () => {
    const token = ambilTokenKirim((await kasir.get("/kasir")).text);
    expect((await jual(kasir, [[tps.id, 4]], "200000", { token })).status).toBe(409);
    const ulang = await jual(kasir, [[tps.id, 3]], "200000", { token });
    expect(ulang.status).toBe(302);
    expect(await prisma.sale.count()).toBe(1);
    expect(await stokDi(tps.id)).toBe(0);
  });

  it("token tidak dibagi antar pengguna", async () => {
    const token = "b".repeat(32);
    const a = await jual(kasir, [[fan.id, 1]], "40000", { token });
    const b = await jual(kasir2, [[fan.id, 1]], "40000", { token });
    expect(a.headers.location).not.toBe(b.headers.location);
    expect(await prisma.sale.count()).toBe(2);
  });
});

describe("riwayat mutasi barang menunjuk ke nota (FR-INV-08)", () => {
  it("Admin mendapat tautan ke nota; Kasir hanya melihat nomor transaksi", async () => {
    const hasil = await checkout({ items: [{ productId: fan.id, qty: 2 }], bayar: 80000, kasirId });
    const admin_ = await admin.get(`/barang/${fan.id}`);
    expect(admin_.text).toContain(`<a href="/penjualan/${hasil.id}"><span class="kode">${hasil.nomor}</span></a>`);
    const kasir_ = await kasir.get(`/barang/${fan.id}`);
    expect(kasir_.text).toContain(`<span class="kode">${hasil.nomor}</span>`);
    expect(kasir_.text).not.toContain(`href="/penjualan/${hasil.id}"`);
  });
});

describe("TC-SAL-12 riwayat dan cakupan data per peran (FR-SAL-09, BR-15)", () => {
  async function dataUji() {
    const j = (kasirUid: number, qty = 1) => checkout({ items: [{ productId: fan.id, qty }], bayar: 100000 * qty, kasirId: kasirUid });
    const a = await j(kasirId);
    const b = await j(kasirId);
    const c = await j(kasir2Id);
    return { a, b, c };
  }

  it("Kasir hanya melihat transaksinya sendiri; alamat transaksi milik orang lain 403; Admin melihat semua", async () => {
    const { a, c } = await dataUji();

    const milik = await kasir.get("/penjualan");
    expect(milik.status).toBe(200);
    expect(milik.text).toContain(a.nomor);
    expect(milik.text).not.toContain(c.nomor);
    expect(milik.text).not.toContain(">Kasir</th>");

    const dicoba = await kasir.get(`/penjualan/${c.id}`);
    expect(dicoba.status).toBe(403);
    expect(dicoba.text).not.toContain(c.nomor);
    expect((await kasir.get(`/penjualan/${a.id}`)).status).toBe(200);

    // Kasir tidak bisa memakai filter kasir untuk melihat milik orang lain.
    const nakal = await kasir.get("/penjualan").query({ kasir: String(kasir2Id) });
    expect(nakal.text).toContain(a.nomor);
    expect(nakal.text).not.toContain(c.nomor);

    const semua = await admin.get("/penjualan");
    for (const nomor of [a.nomor, c.nomor]) expect(semua.text).toContain(nomor);
    expect(semua.text).toContain(">Kasir</th>");
    expect((await admin.get(`/penjualan/${c.id}`)).status).toBe(200);
  });

  it("Admin dapat menyaring kasir dan status", async () => {
    const { a, b, c } = await dataUji();
    await prisma.sale.update({ where: { id: b.id }, data: { status: "void" } });
    const kasir2Saja = await admin.get("/penjualan").query({ kasir: String(kasir2Id) });
    expect(kasir2Saja.text).toContain(c.nomor);
    expect(kasir2Saja.text).not.toContain(a.nomor);
    const voidSaja = await admin.get("/penjualan").query({ status: "void" });
    expect(voidSaja.text).toContain(b.nomor);
    expect(voidSaja.text).not.toContain(a.nomor);
  });

  it("total transaksi Selesai tidak menghitung Void (BR-09)", async () => {
    const { b } = await dataUji();
    expect((await admin.get("/penjualan")).text).toContain(`Total transaksi Selesai: <strong>Rp${NBSP}120.000</strong>`);
    await prisma.sale.update({ where: { id: b.id }, data: { status: "void" } });
    expect((await admin.get("/penjualan")).text).toContain(`Total transaksi Selesai: <strong>Rp${NBSP}80.000</strong>`);
  });

  it("filter tanggal: bawaan hari ini, tanggal lain kosong, tanggal rusak kembali ke hari ini", async () => {
    const { a } = await dataUji();
    expect((await admin.get("/penjualan")).text).toContain(a.nomor);
    const lain = await admin.get("/penjualan").query({ tanggal: "2020-01-01" });
    expect(lain.text).toContain("Belum ada transaksi pada tanggal ini.");
    expect(lain.text).toContain('value="2020-01-01"');
    const rusak = await admin.get("/penjualan").query({ tanggal: "bukan-tanggal" });
    expect(rusak.text).toContain(a.nomor);
    expect((await admin.get("/penjualan").query({ tanggal: "2026-02-31" })).status).toBe(200);
  });

  it("20 transaksi per halaman", async () => {
    await prisma.product.update({ where: { id: fan.id }, data: { stok: 100 } });
    for (let i = 0; i < 25; i++) await checkout({ items: [{ productId: fan.id, qty: 1 }], bayar: 40000, kasirId });
    const hal1 = await admin.get("/penjualan");
    expect(hal1.text.match(/aria-label="Buka transaksi /g)).toHaveLength(20);
    expect(hal1.text).toContain("Menampilkan 1–20 dari 25");
    expect((await admin.get("/penjualan?hal=2")).text.match(/aria-label="Buka transaksi /g)).toHaveLength(5);
  });

  it("nota yang tidak ada atau :id bukan angka memberi 404; tamu diarahkan ke login", async () => {
    expect((await admin.get("/penjualan/99999")).status).toBe(404);
    expect((await admin.get("/penjualan/abc")).status).toBe(404);
    expect((await request(app).get("/penjualan")).headers.location).toBe("/login");
  });
});
