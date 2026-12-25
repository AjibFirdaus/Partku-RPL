import { access, readdir, unlink } from "node:fs/promises";
import path from "node:path";
import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { bacaFilterBarang } from "../../src/modules/inventory/inventory.schema.js";
import { ambilBarang, daftarBarang } from "../../src/modules/inventory/inventory.service.js";
import { type Agen, adaSku, ambilCsrf, kirimForm, masukSebagai } from "../helpers/app.js";
import { buatBarang, buatKategori, buatPengguna, kosongkanBasisData } from "../helpers/db.js";

let app: ReturnType<typeof createApp>;
let admin: Agen;
let kasir: Agen;
let adminId: number;
let kategoriPendingin: number;
let kategoriAksesori: number;

beforeEach(async () => {
  app = createApp();
  await kosongkanBasisData();
  adminId = (await buatPengguna({ username: "admin", password: "admin123", role: "admin", nama: "Admin Toko" })).id;
  await buatPengguna({ username: "kasir1", password: "kasir123", role: "kasir", nama: "Kasir 1" });
  kategoriPendingin = (await buatKategori("Pendingin")).id;
  kategoriAksesori = (await buatKategori("Aksesori")).id;
  admin = request.agent(app);
  kasir = request.agent(app);
  await masukSebagai(admin, "admin", "admin123");
  await masukSebagai(kasir, "kasir1", "kasir123");
});

const DIREKTORI_UNGGAH = path.resolve(import.meta.dirname, "../../public/uploads/products");
const berkasUji: string[] = [];
const lokasiBerkas = (url: string) => path.join(DIREKTORI_UNGGAH, path.basename(url));
const catatBerkas = (url: string | null | undefined) => {
  if (url) berkasUji.push(lokasiBerkas(url));
  return url;
};
const JPG_SAH = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from("gambar-uji")]);
const PNG_SAH = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("gambar-uji")]);

afterEach(async () => {
  for (const berkas of berkasUji.splice(0)) await unlink(berkas).catch(() => undefined);
});

afterAll(async () => {
  await kosongkanBasisData();
  await prisma.$disconnect();
});

const barangValid = (o: Record<string, string> = {}) => ({
  sku: "fan-12-008",
  nama: "Fan casing 12 cm",
  categoryId: String(kategoriPendingin),
  merek: "Deepcool",
  spesifikasi: "12 cm, 3-pin",
  lokasiRak: "D-01",
  garansiBulan: "12",
  hargaBeli: "28000",
  hargaJual: "40000",
  stokAwal: "10",
  stokMinimum: "6",
  ...o,
});

const cariSku = (sku: string) => prisma.product.findUnique({ where: { sku } });

async function kirimFormMultipart(
  agen: Agen,
  url: string,
  data: Record<string, string>,
  berkas?: { isi: Buffer; nama: string; tipe: string },
  halamanToken = "/barang",
) {
  const token = ambilCsrf((await agen.get(halamanToken)).text);
  const req = agen.post(url).field("_csrf", token);
  for (const [k, v] of Object.entries(data)) req.field(k, v);
  if (berkas) req.attach("gambar", berkas.isi, { filename: berkas.nama, contentType: berkas.tipe });
  return req;
}

describe("TC-INV-01 tambah barang (FR-INV-02)", () => {
  it("menyimpan barang, menormalkan SKU ke huruf besar, dan mencatat mutasi stok awal", async () => {
    const res = await kirimForm(admin, "/barang", barangValid());
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/barang");

    const b = await cariSku("FAN-12-008");
    expect(b).toMatchObject({ nama: "Fan casing 12 cm", stok: 10, aktif: true, garansiBulan: 12, hargaJual: 40000, lokasiRak: "D-01" });
    const mutasi = await prisma.stockMovement.findMany({ where: { productId: b!.id } });
    expect(mutasi).toMatchObject([{ jenis: "stok_awal", perubahan: 10, stokSebelum: 0, stokSesudah: 10, userId: adminId }]);

    const daftar = await admin.get("/barang");
    expect(daftar.text).toContain("Barang disimpan.");
    expect(adaSku(daftar.text, "FAN-12-008")).toBe(true);
  });

  it("stok awal 0 tidak membuat mutasi", async () => {
    await kirimForm(admin, "/barang", barangValid({ stokAwal: "0" }));
    const b = await cariSku("FAN-12-008");
    expect(b?.stok).toBe(0);
    expect(await prisma.stockMovement.count({ where: { productId: b!.id } })).toBe(0);
  });

  it("kolom opsional boleh kosong dan disimpan sebagai kosong", async () => {
    await kirimForm(admin, "/barang", barangValid({ spesifikasi: "", lokasiRak: "" }));
    expect(await cariSku("FAN-12-008")).toMatchObject({ spesifikasi: null, lokasiRak: null });
  });

  it("kategori yang tidak ada ditolak", async () => {
    const res = await kirimForm(admin, "/barang", barangValid({ categoryId: "99999" }));
    expect(res.status).toBe(400);
    expect(res.text).toContain("Kategori tidak ditemukan. Pilih kategori dari daftar.");
  });

  it("tanpa kategori, form tambah menunjuk ke halaman kategori", async () => {
    await prisma.category.deleteMany();
    const res = await admin.get("/barang/tambah");
    expect(res.status).toBe(200);
    expect(res.text).toContain("Belum ada kategori. Buat kategori dulu sebelum menambah barang.");
    expect(res.text).not.toContain('name="sku"');
  });
});

describe("TC-INV-02 SKU kembar (BR-06)", () => {
  it("SKU yang sama tanpa membedakan huruf besar-kecil ditolak, isian lain tidak hilang", async () => {
    await buatBarang({ categoryId: kategoriPendingin, sku: "FAN-12-008" });
    const res = await kirimForm(admin, "/barang", barangValid({ sku: "fan-12-008", nama: "Fan kedua" }));
    expect(res.status).toBe(400);
    expect(res.text).toContain("SKU FAN-12-008 sudah dipakai barang lain. Gunakan kode yang berbeda.");
    expect(res.text).toContain('id="e-f-sku"');
    expect(res.text).toContain('value="Fan kedua"');
    expect(await prisma.product.count()).toBe(1);
  });
});

describe("TC-INV-03 validasi angka dan kolom wajib (BR-12)", () => {
  it("setiap kolom yang salah mendapat pesan di bawah kolomnya", async () => {
    const res = await kirimForm(
      admin,
      "/barang",
      barangValid({ nama: "", hargaJual: "", hargaBeli: "-100", stokMinimum: "2,5", garansiBulan: "-1", stokAwal: "abc", merek: "" }),
    );
    expect(res.status).toBe(400);
    for (const pesan of [
      "Nama barang wajib diisi.",
      "Harga jual wajib diisi.",
      "Harga beli harus berupa bilangan bulat, minimal 0.",
      "Stok minimum harus berupa bilangan bulat, minimal 0.",
      "Masa garansi harus berupa bilangan bulat, minimal 0.",
      "Stok awal harus berupa bilangan bulat, minimal 0.",
      "Merek wajib diisi.",
    ]) {
      expect(res.text, pesan).toContain(pesan);
    }
    expect(await prisma.product.count()).toBe(0);
  });

  it("batas atas uang dan panjang SKU", async () => {
    const res = await kirimForm(admin, "/barang", barangValid({ hargaJual: "2000000001", sku: "X".repeat(31) }));
    expect(res.text).toContain("Harga jual paling besar Rp 2.000.000.000.");
    expect(res.text).toContain("SKU maksimal 30 karakter. Perpendek kodenya.");
  });

  it("nilai batas atas uang dan SKU 30 karakter diterima", async () => {
    const res = await kirimForm(admin, "/barang", barangValid({ hargaJual: "2000000000", sku: "X".repeat(30), stokAwal: "0" }));
    expect(res.status).toBe(302);
  });

  it("harga jual di bawah harga beli tetap diterima (hanya peringatan di form)", async () => {
    const res = await kirimForm(admin, "/barang", barangValid({ hargaBeli: "50000", hargaJual: "40000" }));
    expect(res.status).toBe(302);
    expect((await admin.get("/barang/tambah")).text).toContain("Harga jual lebih kecil dari harga beli");
  });
});

describe("TC-INV-04 ubah barang tidak mengubah stok (FR-INV-04)", () => {
  it("data berubah, stok dan mutasi tetap walau kiriman memuat kolom stok", async () => {
    await kirimForm(admin, "/barang", barangValid());
    const b = (await cariSku("FAN-12-008"))!;

    const form = await admin.get(`/barang/${b.id}/ubah`);
    expect(form.text).toContain("Stok saat ini");
    expect(form.text).not.toContain('name="stokAwal"');
    expect(form.text).toContain('value="FAN-12-008"');

    const res = await kirimForm(admin, `/barang/${b.id}/ubah`, {
      ...barangValid({ sku: "FAN-12-008", nama: "Fan casing 14 cm", hargaJual: "45000", categoryId: String(kategoriAksesori) }),
      stok: "999",
      stokAwal: "999",
    });
    expect(res.status).toBe(302);
    const sesudah = (await cariSku("FAN-12-008"))!;
    expect(sesudah).toMatchObject({ nama: "Fan casing 14 cm", hargaJual: 45000, categoryId: kategoriAksesori, stok: 10 });
    expect(await prisma.stockMovement.count({ where: { productId: b.id } })).toBe(1);
  });

  it("mengubah SKU menjadi SKU barang lain ditolak, mempertahankan SKU sendiri diterima", async () => {
    const a = await buatBarang({ categoryId: kategoriPendingin, sku: "AAA-001" });
    await buatBarang({ categoryId: kategoriPendingin, sku: "BBB-002" });
    const kembar = await kirimForm(admin, `/barang/${a.id}/ubah`, barangValid({ sku: "bbb-002", stokAwal: "0" }));
    expect(kembar.status).toBe(400);
    expect(kembar.text).toContain("SKU BBB-002 sudah dipakai barang lain.");
    const sendiri = await kirimForm(admin, `/barang/${a.id}/ubah`, barangValid({ sku: "aaa-001" }));
    expect(sendiri.status).toBe(302);
  });
});

describe("gambar barang (product image)", () => {
  it("menambah barang dengan gambar JPG: berkas tersimpan dan tampil di daftar, detail, dan Kasir", async () => {
    const res = await kirimFormMultipart(admin, "/barang", barangValid(), { isi: JPG_SAH, nama: "fan.jpg", tipe: "image/jpeg" });
    expect(res.status).toBe(302);
    const b = (await cariSku("FAN-12-008"))!;
    expect(b.gambar).toMatch(/^\/uploads\/products\/[0-9a-f-]{36}\.jpg$/);
    catatBerkas(b.gambar);
    await expect(access(lokasiBerkas(b.gambar!))).resolves.toBeUndefined();

    const daftar = (await admin.get("/barang")).text;
    expect(daftar).toContain(`src="${b.gambar}"`);
    const detail = (await admin.get(`/barang/${b.id}`)).text;
    expect(detail).toContain(`alt="Gambar Fan casing 12 cm"`);

    expect((await kasir.get("/barang")).text).toContain(`src="${b.gambar}"`);
    expect((await kasir.get(`/barang/${b.id}`)).text).toContain(`alt="Gambar Fan casing 12 cm"`);
    const cari = await kasir.get("/kasir/cari").query({ q: "fan-12-008" });
    expect(cari.status).toBe(200);
    expect(cari.body.hasil[0]).toMatchObject({ sku: "FAN-12-008", gambar: b.gambar });
    expect(cari.body.hasil[0]).not.toHaveProperty("hargaBeli");
  });

  it("mengganti gambar menghapus berkas lama, tanpa berkas mempertahankan gambar, centang hapus menghapusnya", async () => {
    await kirimFormMultipart(admin, "/barang", barangValid(), { isi: JPG_SAH, nama: "fan.jpg", tipe: "image/jpeg" });
    const b = (await cariSku("FAN-12-008"))!;
    const lama = lokasiBerkas(catatBerkas(b.gambar)!);
    const halamanUbah = `/barang/${b.id}/ubah`;

    const ganti = await kirimFormMultipart(
      admin,
      halamanUbah,
      barangValid({ stokAwal: "0" }),
      { isi: PNG_SAH, nama: "fan.png", tipe: "image/png" },
      halamanUbah,
    );
    expect(ganti.status).toBe(302);
    const sesudahGanti = (await cariSku("FAN-12-008"))!;
    expect(sesudahGanti.gambar).not.toBe(b.gambar);
    expect(sesudahGanti.gambar).toMatch(/\.png$/);
    catatBerkas(sesudahGanti.gambar);
    await expect(access(lama)).rejects.toThrow();
    await expect(access(lokasiBerkas(sesudahGanti.gambar!))).resolves.toBeUndefined();

    const tetap = await kirimFormMultipart(admin, halamanUbah, barangValid({ stokAwal: "0", nama: "Fan tetap" }), undefined, halamanUbah);
    expect(tetap.status).toBe(302);
    expect((await cariSku("FAN-12-008"))!.gambar).toBe(sesudahGanti.gambar);

    const hapus = await kirimFormMultipart(
      admin,
      halamanUbah,
      { ...barangValid({ stokAwal: "0" }), hapusGambar: "1" },
      undefined,
      halamanUbah,
    );
    expect(hapus.status).toBe(302);
    const kosong = (await cariSku("FAN-12-008"))!;
    expect(kosong.gambar).toBeNull();
    await expect(access(lokasiBerkas(sesudahGanti.gambar!))).rejects.toThrow();
  });

  it("berkas bukan gambar, terlalu besar, atau tanpa CSRF ditolak tanpa meninggalkan barang atau berkas", async () => {
    const sebelum = await readdir(DIREKTORI_UNGGAH).catch(() => [] as string[]);

    const bukan = await kirimFormMultipart(admin, "/barang", barangValid(), {
      isi: Buffer.from("bukan gambar"),
      nama: "palsu.jpg",
      tipe: "image/jpeg",
    });
    expect(bukan.status).toBe(400);
    expect(bukan.text).toContain("Gambar harus berupa JPG, PNG, atau WebP. Pilih berkas lain.");

    const besar = Buffer.alloc(2 * 1024 * 1024 + 1);
    besar.set([0xff, 0xd8, 0xff], 0);
    const terlalu = await kirimFormMultipart(admin, "/barang", barangValid(), { isi: besar, nama: "besar.jpg", tipe: "image/jpeg" });
    expect(terlalu.status).toBe(400);
    expect(terlalu.text).toContain("Ukuran gambar maksimal 2 MB. Perkecil berkasnya lalu unggah lagi.");

    const tanpaToken = await admin.post("/barang").field("nama", "Tanpa token").attach("gambar", JPG_SAH, {
      filename: "fan.jpg",
      contentType: "image/jpeg",
    });
    expect(tanpaToken.status).toBe(403);

    expect(await prisma.product.count()).toBe(0);
    const sesudah = await readdir(DIREKTORI_UNGGAH).catch(() => [] as string[]);
    expect(sesudah.filter((n) => !sebelum.includes(n))).toEqual([]);
  });

  it("gambar pengganti yang tidak valid tidak menghapus gambar lama", async () => {
    await kirimFormMultipart(admin, "/barang", barangValid(), { isi: JPG_SAH, nama: "fan.jpg", tipe: "image/jpeg" });
    const b = (await cariSku("FAN-12-008"))!;
    const lama = lokasiBerkas(catatBerkas(b.gambar)!);
    const halamanUbah = `/barang/${b.id}/ubah`;

    const res = await kirimFormMultipart(
      admin,
      halamanUbah,
      barangValid({ stokAwal: "0" }),
      { isi: Buffer.from("rusak"), nama: "rusak.png", tipe: "image/png" },
      halamanUbah,
    );
    expect(res.status).toBe(400);
    expect((await cariSku("FAN-12-008"))!.gambar).toBe(b.gambar);
    await expect(access(lama)).resolves.toBeUndefined();
  });
});

describe("TC-INV-05 nonaktifkan barang (FR-INV-05, BR-05)", () => {
  it("barang nonaktif tetap tampil dengan badge Nonaktif dan dapat difilter", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "MSE-OP-009", stok: 18 });
    const res = await kirimForm(admin, `/barang/${b.id}/status`, { aktif: "0" });
    expect(res.status).toBe(302);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: b.id } })).aktif).toBe(false);

    // Pesan hasil singkat tampil sekali, di halaman pertama sesudah aksi.
    const detail = await admin.get(`/barang/${b.id}`);
    expect(detail.text).toContain("Barang dinonaktifkan.");
    expect(detail.text).toContain(">Aktifkan<");
    expect(detail.text).not.toContain("data-dialog-buka=\"dialog-sesuaikan\"");
    expect((await admin.get(`/barang/${b.id}`)).text).not.toContain("Barang dinonaktifkan.");

    const daftar = await admin.get("/barang");
    expect(adaSku(daftar.text, "MSE-OP-009")).toBe(true);
    expect(daftar.text).toContain("badge-inactive");
    expect(daftar.text).toContain("Nonaktif");
    expect(adaSku((await admin.get("/barang?status=nonaktif")).text, "MSE-OP-009")).toBe(true);
  });

  it("barang dapat diaktifkan kembali", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "MSE-OP-009", aktif: false });
    await kirimForm(admin, `/barang/${b.id}/status`, { aktif: "1" });
    expect((await prisma.product.findUniqueOrThrow({ where: { id: b.id } })).aktif).toBe(true);
  });

  it("barang nonaktif tidak bisa disesuaikan stoknya", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "MSE-OP-009", stok: 18, aktif: false });
    const res = await kirimForm(admin, `/barang/${b.id}/penyesuaian`, { stokSistem: "18", stokBaru: "10", alasan: "hitung ulang" });
    expect(res.status).toBe(302);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: b.id } })).stok).toBe(18);
    expect(await prisma.stockMovement.count({ where: { productId: b.id } })).toBe(0);
    expect((await admin.get(`/barang/${b.id}`)).text).toContain("Barang nonaktif. Aktifkan dulu sebelum menyesuaikan stok.");
  });
});

describe("TC-INV-06 barang tidak dihapus (NFR-SAFE-01)", () => {
  it("tidak ada rute hapus barang", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "FAN-12-008", stok: 5 });
    expect((await kirimForm(admin, `/barang/${b.id}/hapus`, {})).status).toBe(404);
    expect([403, 404]).toContain((await admin.delete(`/barang/${b.id}`)).status);
    expect(await cariSku("FAN-12-008")).not.toBeNull();
  });
});

describe("TC-INV-07 pencarian dan filter (FR-INV-06)", () => {
  beforeEach(async () => {
    await buatBarang({ categoryId: kategoriAksesori, sku: "CPU-R5-001", nama: "Processor Ryzen 5 5600", merek: "AMD", spesifikasi: "Socket AM4, 6 core 12 thread", stok: 8, stokMinimum: 3 });
    await buatBarang({ categoryId: kategoriPendingin, sku: "CLR-TW-006", nama: "CPU cooler tower", merek: "Deepcool", spesifikasi: "Socket AM4, AM5, LGA1700", stok: 0, stokMinimum: 2 });
    await buatBarang({ categoryId: kategoriAksesori, sku: "RAM-D4-003", nama: "RAM DDR4 16 GB", merek: "Kingston", spesifikasi: "DDR4, 3200 MHz", stok: 14, stokMinimum: 5 });
    await buatBarang({ categoryId: kategoriPendingin, sku: "TPS-4G-007", nama: "Thermal paste 4 g", merek: "Arctic", spesifikasi: "Universal", stok: 3, stokMinimum: 8 });
    await buatBarang({ categoryId: kategoriAksesori, sku: "SSD-NV-004", nama: "SSD NVMe 512 GB", merek: "WD", spesifikasi: "M.2 NVMe, PCIe 3.0", stok: 20, stokMinimum: 6 });
  });

  const hasilCari = async (query: string) => (await admin.get(`/barang${query}`)).text;

  it("mencari spesifikasi tanpa membedakan huruf besar-kecil", async () => {
    for (const q of ["am4", "AM4"]) {
      const html = await hasilCari(`?q=${q}`);
      expect(adaSku(html, "CPU-R5-001"), q).toBe(true);
      expect(adaSku(html, "CLR-TW-006"), q).toBe(true);
      expect(adaSku(html, "RAM-D4-003"), q).toBe(false);
    }
  });

  it("mencari merek, sebagian SKU, dan nama", async () => {
    expect(adaSku(await hasilCari("?q=kingston"), "RAM-D4-003")).toBe(true);
    expect(adaSku(await hasilCari("?q=tps-4"), "TPS-4G-007")).toBe(true);
    const ssd = await hasilCari("?q=ssd");
    expect(adaSku(ssd, "SSD-NV-004")).toBe(true);
    expect(adaSku(ssd, "CPU-R5-001")).toBe(false);
  });

  it("beberapa kata harus cocok semuanya", async () => {
    const html = await hasilCari("?q=ryzen%20am4");
    expect(adaSku(html, "CPU-R5-001")).toBe(true);
    expect(adaSku(html, "CLR-TW-006")).toBe(false);
  });

  it("filter kategori dan status stok dapat digabung dengan pencarian", async () => {
    const pendingin = await hasilCari(`?kategori=${kategoriPendingin}`);
    expect(adaSku(pendingin, "CLR-TW-006")).toBe(true);
    expect(adaSku(pendingin, "TPS-4G-007")).toBe(true);
    expect(adaSku(pendingin, "CPU-R5-001")).toBe(false);

    const menipis = await hasilCari("?status=menipis");
    expect(adaSku(menipis, "TPS-4G-007")).toBe(true);
    expect(adaSku(menipis, "CLR-TW-006")).toBe(false);
    expect(adaSku(menipis, "CPU-R5-001")).toBe(false);

    const habis = await hasilCari("?status=habis");
    expect(adaSku(habis, "CLR-TW-006")).toBe(true);
    expect(adaSku(habis, "TPS-4G-007")).toBe(false);

    const aman = await hasilCari("?status=aman");
    expect(adaSku(aman, "CPU-R5-001")).toBe(true);
    expect(adaSku(aman, "TPS-4G-007")).toBe(false);
    expect(adaSku(aman, "CLR-TW-006")).toBe(false);

    const gabungan = await hasilCari(`?q=am4&kategori=${kategoriPendingin}&status=habis`);
    expect(adaSku(gabungan, "CLR-TW-006")).toBe(true);
    expect(adaSku(gabungan, "CPU-R5-001")).toBe(false);
  });

  it("pencarian tanpa hasil menampilkan petunjuk, dan teks aneh tidak merusak halaman", async () => {
    const res = await admin.get("/barang?q=ddr5");
    expect(res.text).toContain("Barang untuk 'ddr5' tidak ditemukan. Coba kata lain, misalnya merek atau kode.");
    const injeksi = await admin.get("/barang").query({ q: "' OR 1=1 --" });
    expect(injeksi.status).toBe(200);
    expect(injeksi.text).toContain("tidak ditemukan");
    const wildcard = await admin.get("/barang").query({ q: "%" });
    expect(wildcard.text).toContain("tidak ditemukan");
  });

  it("karakter % dan _ dicari apa adanya, bukan sebagai wildcard", async () => {
    await buatBarang({ categoryId: kategoriAksesori, sku: "KBL-001", nama: "Kabel diskon 50% murah" });
    await buatBarang({ categoryId: kategoriAksesori, sku: "KBL-002", nama: "Kabel_serat optik" });
    const persen = (await admin.get("/barang").query({ q: "50%" })).text;
    expect(adaSku(persen, "KBL-001")).toBe(true);
    expect(adaSku(persen, "KBL-002")).toBe(false);
    const garisBawah = (await admin.get("/barang").query({ q: "_" })).text;
    expect(adaSku(garisBawah, "KBL-002")).toBe(true);
    expect(adaSku(garisBawah, "KBL-001")).toBe(false);
    expect(adaSku(garisBawah, "CPU-R5-001")).toBe(false);
    expect((await admin.get("/barang").query({ q: "\\" })).status).toBe(200);
  });

  it("nilai filter yang tidak dikenal diabaikan", async () => {
    const res = await admin.get("/barang?status=ngawur&urut=ngawur&arah=ngawur&hal=abc&kategori=abc");
    expect(res.status).toBe(200);
    expect(adaSku(res.text, "CPU-R5-001")).toBe(true);
  });
});

describe("daftar: urutan dan paginasi (06 §7)", () => {
  it("20 baris per halaman dengan ringkasan jumlah", async () => {
    await prisma.product.createMany({
      data: Array.from({ length: 25 }, (_, i) => ({
        sku: `BRG-${String(i + 1).padStart(3, "0")}`,
        nama: `Barang ${String(i + 1).padStart(3, "0")}`,
        categoryId: kategoriAksesori,
        merek: "Generik",
        hargaBeli: 1000,
        hargaJual: 2000,
        stok: i + 1,
      })),
    });
    const hal1 = await admin.get("/barang");
    expect(hal1.text.match(/aria-label="Lihat /g)).toHaveLength(20);
    expect(hal1.text).toContain("Menampilkan 1–20 dari 25");
    expect(hal1.text).toContain('href="/barang?hal=2"');

    const hal2 = await admin.get("/barang?hal=2");
    expect(hal2.text.match(/aria-label="Lihat /g)).toHaveLength(5);
    expect(hal2.text).toContain("Menampilkan 21–25 dari 25");

    const lewat = await admin.get("/barang?hal=99");
    expect(lewat.text).toContain("Menampilkan 21–25 dari 25");

    const urutStok = (await admin.get("/barang?urut=stok&arah=desc")).text;
    expect(urutStok.indexOf("BRG-025")).toBeGreaterThan(-1);
    expect(urutStok.indexOf("BRG-025")).toBeLessThan(urutStok.indexOf("BRG-024"));
    expect(urutStok).toContain('aria-sort="descending"');
  });

  it("daftar kosong menampilkan langkah berikutnya", async () => {
    const admin_ = await admin.get("/barang");
    expect(admin_.text).toContain("Belum ada barang. Tambahkan barang pertama untuk mulai mencatat stok.");
    expect(admin_.text).toContain('href="/barang/tambah"');
    const kasir_ = await kasir.get("/barang");
    expect(kasir_.text).toContain("Belum ada barang.");
    expect(kasir_.text).not.toContain('href="/barang/tambah"');
  });
});

describe("TC-INV-08 status stok pada nilai batas (BR-07)", () => {
  it.each([
    [9, "badge-ok", "Aman"],
    [8, "badge-warn", "Menipis"],
    [1, "badge-warn", "Menipis"],
    [0, "badge-bad", "Habis"],
  ])("stok %i dengan minimum 8 berstatus %s", async (stok, kelas, label) => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: `STK-${stok}`, stok, stokMinimum: 8 });
    const html = (await admin.get(`/barang/${b.id}`)).text;
    expect(html).toContain(`badge ${kelas}`);
    expect(html).toContain(label);
  });
});

describe("TC-INV-09, 10, 13 penyesuaian stok (FR-INV-09)", () => {
  it("menyesuaikan stok dari 24 ke 22: stok berubah dan mutasi tercatat dengan alasan", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "FAN-12-008", stok: 24 });
    const res = await kirimForm(admin, `/barang/${b.id}/penyesuaian`, { stokSistem: "24", stokBaru: "22", alasan: "Rusak saat bongkar" }, `/barang/${b.id}`);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(`/barang/${b.id}`);

    expect((await prisma.product.findUniqueOrThrow({ where: { id: b.id } })).stok).toBe(22);
    expect(await prisma.stockMovement.findMany({ where: { productId: b.id } })).toMatchObject([
      { jenis: "penyesuaian", perubahan: -2, stokSebelum: 24, stokSesudah: 22, catatan: "Rusak saat bongkar", userId: adminId },
    ]);
    const detail = await admin.get(`/barang/${b.id}`);
    expect(detail.text).toContain("Stok disesuaikan.");
    expect(detail.text).toContain("Rusak saat bongkar");
  });

  it("tanpa alasan, stok negatif, atau selisih nol ditolak dengan pesan dan dialog terbuka lagi", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "FAN-12-008", stok: 24 });
    const kirim = (data: Record<string, string>) => kirimForm(admin, `/barang/${b.id}/penyesuaian`, data, `/barang/${b.id}`);

    const tanpaAlasan = await kirim({ stokSistem: "24", stokBaru: "22", alasan: "  " });
    expect(tanpaAlasan.status).toBe(400);
    expect(tanpaAlasan.text).toContain("Alasan wajib diisi. Tulis penyebab selisihnya, misalnya rusak saat bongkar.");
    expect(tanpaAlasan.text).toContain("data-buka-saat-muat");
    expect(tanpaAlasan.text).toContain('value="22"');

    const negatif = await kirim({ stokSistem: "24", stokBaru: "-1", alasan: "x" });
    expect(negatif.status).toBe(400);
    expect(negatif.text).toContain("Stok hasil hitung harus berupa bilangan bulat, minimal 0.");

    const sama = await kirim({ stokSistem: "24", stokBaru: "24", alasan: "x" });
    expect(sama.status).toBe(400);
    expect(sama.text).toContain("Stok hasil hitung sama dengan stok di sistem.");

    expect((await prisma.product.findUniqueOrThrow({ where: { id: b.id } })).stok).toBe(24);
    expect(await prisma.stockMovement.count({ where: { productId: b.id } })).toBe(0);
  });

  it("menolak penyesuaian bila stok sudah berubah sejak dialog dibuka", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "FAN-12-008", stok: 20 });
    const res = await kirimForm(admin, `/barang/${b.id}/penyesuaian`, { stokSistem: "24", stokBaru: "22", alasan: "hitung ulang" }, `/barang/${b.id}`);
    expect(res.status).toBe(409);
    expect(res.text).toContain("Stok barang berubah menjadi 20 sejak halaman dibuka. Hitung ulang, lalu coba lagi.");
    expect((await prisma.product.findUniqueOrThrow({ where: { id: b.id } })).stok).toBe(20);
    expect(await prisma.stockMovement.count({ where: { productId: b.id } })).toBe(0);
  });

  it("?sesuaikan=1 membuka dialog langsung (tautan dari form ubah)", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "FAN-12-008", stok: 24 });
    expect((await admin.get(`/barang/${b.id}?sesuaikan=1`)).text).toContain("data-buka-saat-muat");
    expect((await admin.get(`/barang/${b.id}`)).text).not.toContain("data-buka-saat-muat");
  });
});

describe("TC-INV-12 riwayat mutasi (FR-INV-08)", () => {
  it("terbaru di atas, perubahan bertanda + atau −, dan keadaan kosong", async () => {
    await kirimForm(admin, "/barang", barangValid());
    const b = (await cariSku("FAN-12-008"))!;
    await kirimForm(admin, `/barang/${b.id}/penyesuaian`, { stokSistem: "10", stokBaru: "8", alasan: "Hitung ulang" }, `/barang/${b.id}`);

    const html = (await admin.get(`/barang/${b.id}`)).text;
    expect(html).toContain(">+10<");
    expect(html).toContain(">−2<");
    expect(html.indexOf("Penyesuaian")).toBeLessThan(html.indexOf("Stok awal"));
    expect(html).toContain("Admin Toko");

    const kosong = await buatBarang({ categoryId: kategoriPendingin, sku: "KOS-001", stok: 0 });
    expect((await admin.get(`/barang/${kosong.id}`)).text).toContain("Belum ada perubahan stok untuk barang ini.");
  });
});

describe("TC-INV-11 kategori (FR-INV-01, BR-14)", () => {
  it("menambah, menolak nama kembar tanpa membedakan huruf, dan mengubah nama", async () => {
    expect((await kirimForm(admin, "/kategori", { nama: "Memori" }, "/kategori")).status).toBe(302);
    expect(await prisma.category.findFirst({ where: { nama: "Memori" } })).not.toBeNull();

    const kembar = await kirimForm(admin, "/kategori", { nama: "memori" }, "/kategori");
    expect(kembar.status).toBe(400);
    expect(kembar.text).toContain("Kategori memori sudah ada. Gunakan nama yang berbeda.");
    expect(kembar.text).toContain("data-buka-saat-muat");

    const kosong = await kirimForm(admin, "/kategori", { nama: "  " }, "/kategori");
    expect(kosong.text).toContain("Nama kategori wajib diisi.");

    const memori = (await prisma.category.findFirst({ where: { nama: "Memori" } }))!;
    expect((await kirimForm(admin, `/kategori/${memori.id}/ubah`, { nama: "Memori RAM" }, "/kategori")).status).toBe(302);
    expect((await prisma.category.findUniqueOrThrow({ where: { id: memori.id } })).nama).toBe("Memori RAM");
    const bentrok = await kirimForm(admin, `/kategori/${memori.id}/ubah`, { nama: "pendingin" }, "/kategori");
    expect(bentrok.status).toBe(400);
  });

  it("kategori yang dipakai barang tidak bisa dihapus; kategori kosong bisa", async () => {
    await buatBarang({ categoryId: kategoriPendingin, sku: "FAN-12-008" });
    const ditolak = await kirimForm(admin, `/kategori/${kategoriPendingin}/hapus`, {}, "/kategori");
    expect(ditolak.status).toBe(302);
    expect(await prisma.category.findUnique({ where: { id: kategoriPendingin } })).not.toBeNull();

    const halaman = await admin.get("/kategori");
    expect(halaman.text).toContain("Kategori belum bisa dihapus: dipakai 1 barang.");
    expect(halaman.text).toContain("Dipakai 1 barang");

    const diterima = await kirimForm(admin, `/kategori/${kategoriAksesori}/hapus`, {}, "/kategori");
    expect(diterima.status).toBe(302);
    expect(await prisma.category.findUnique({ where: { id: kategoriAksesori } })).toBeNull();
    expect((await admin.get("/kategori")).text).toContain("Kategori dihapus.");
  });

  it("jumlah barang per kategori tampil", async () => {
    await buatBarang({ categoryId: kategoriPendingin, sku: "AAA-001" });
    await buatBarang({ categoryId: kategoriPendingin, sku: "BBB-002" });
    const html = (await admin.get("/kategori")).text;
    expect(html).toMatch(/Pendingin<\/td>\s*<td class="num">2</);
  });
});

describe("TC-INV-14 Kasir hanya melihat (08 P03)", () => {
  it("Kasir tidak menerima harga beli, tombol tambah, atau aksi ubah", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "FAN-12-008", stok: 5, hargaBeli: 123456, hargaJual: 170000 });

    const daftar = await kasir.get("/barang");
    expect(daftar.status).toBe(200);
    expect(adaSku(daftar.text, "FAN-12-008")).toBe(true);
    expect(daftar.text).toContain("Rp\u00A0170.000");
    expect(daftar.text).not.toContain("Harga beli");
    expect(daftar.text).not.toContain("123.456");
    expect(daftar.text).not.toContain("Tambah barang");
    expect(daftar.text).not.toContain("/ubah");

    const detail = await kasir.get(`/barang/${b.id}`);
    expect(detail.status).toBe(200);
    expect(detail.text).not.toContain("Harga beli");
    expect(detail.text).not.toContain("123.456");
    for (const terlarang of ["Sesuaikan stok", "Nonaktifkan", ">Ubah<", "dialog-sesuaikan"]) {
      expect(detail.text, terlarang).not.toContain(terlarang);
    }

    const adminDetail = await admin.get(`/barang/${b.id}`);
    expect(adminDetail.text).toContain("Harga beli");
    expect(adminDetail.text).toContain("123.456");
    expect((await admin.get("/barang")).text).toContain("123.456");
  });

  it("service tidak mengambil harga beli dari basis data untuk Kasir (lapisan pertama, di bawah template)", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "FAN-12-008", hargaBeli: 123456 });
    const filter = bacaFilterBarang({});

    const untukKasir = await daftarBarang(filter, false);
    expect(untukKasir.items).toHaveLength(1);
    expect(untukKasir.items[0]).not.toHaveProperty("hargaBeli");
    expect(await ambilBarang(b.id, false)).not.toHaveProperty("hargaBeli");

    const untukAdmin = await daftarBarang(filter, true);
    expect(untukAdmin.items[0]).toHaveProperty("hargaBeli", 123456);
    expect(await ambilBarang(b.id, true)).toHaveProperty("hargaBeli", 123456);
  });

  it("semua aksi perubahan ditolak 403 untuk Kasir dan tidak mengubah data", async () => {
    const b = await buatBarang({ categoryId: kategoriPendingin, sku: "FAN-12-008", stok: 5 });
    expect((await kasir.get("/barang/tambah")).status).toBe(403);
    expect((await kasir.get(`/barang/${b.id}/ubah`)).status).toBe(403);
    expect((await kasir.get("/kategori")).status).toBe(403);
    expect((await kirimForm(kasir, "/barang", barangValid({ sku: "BARU-1" }), "/kasir")).status).toBe(403);
    expect((await kirimForm(kasir, `/barang/${b.id}/ubah`, barangValid({ nama: "Diubah Kasir" }), "/kasir")).status).toBe(403);
    expect((await kirimForm(kasir, `/barang/${b.id}/status`, { aktif: "0" }, "/kasir")).status).toBe(403);
    expect((await kirimForm(kasir, `/barang/${b.id}/penyesuaian`, { stokSistem: "5", stokBaru: "0", alasan: "x" }, "/kasir")).status).toBe(403);
    expect((await kirimForm(kasir, "/kategori", { nama: "Baru" }, "/kasir")).status).toBe(403);

    const sesudah = await prisma.product.findUniqueOrThrow({ where: { id: b.id } });
    expect(sesudah).toMatchObject({ nama: `Barang FAN-12-008`, stok: 5, aktif: true });
    expect(await cariSku("BARU-1")).toBeNull();
    expect(await prisma.category.findFirst({ where: { nama: "Baru" } })).toBeNull();
  });
});

describe("keamanan dan galat halaman", () => {
  it("kirim tanpa token CSRF ditolak dan tidak menyimpan apa pun (NFR-SEC-03)", async () => {
    const res = await admin.post("/barang").type("form").send(barangValid());
    expect(res.status).toBe(403);
    expect(await prisma.product.count()).toBe(0);
  });

  it("nama berisi skrip tampil sebagai teks, tidak dieksekusi (TC-NFR-05c)", async () => {
    const res = await kirimForm(admin, "/barang", barangValid({ nama: "<script>alert(1)</script>" }));
    expect(res.status).toBe(302);
    const html = (await admin.get("/barang")).text;
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>alert(1)</script>");
  });

  it("barang yang tidak ada atau :id bukan angka memberi 404", async () => {
    for (const alamat of ["/barang/99999", "/barang/abc", "/barang/99999/ubah", "/barang/1.5"]) {
      expect((await admin.get(alamat)).status, alamat).toBe(404);
    }
    expect((await kirimForm(admin, "/barang/99999/status", { aktif: "0" })).status).toBe(404);
  });

  it("tamu diarahkan ke login", async () => {
    for (const alamat of ["/barang", "/barang/1", "/kategori"]) {
      expect((await request(app).get(alamat)).headers.location, alamat).toBe("/login");
    }
  });
});
