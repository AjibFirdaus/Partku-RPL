import fs from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";
import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { resetKirimSekali } from "../../src/modules/sales/kirim-sekali.js";
import { type Agen, jual, masukSebagai } from "../helpers/app.js";
import { buatBarang, buatKategori, buatPengguna, kosongkanBasisData } from "../helpers/db.js";

// Menjalankan kasir-inti.js dan kasir.js yang asli di jsdom terhadap halaman Kasir dan /kasir/cari yang asli.
// Ini satu-satunya cara menguji perilaku keyboard dan keranjang tanpa browser sungguhan.

const NBSP = "\u00A0";
const skrip = (nama: string) => fs.readFileSync(path.resolve(import.meta.dirname, `../../public/js/${nama}`), "utf8");

let app: ReturnType<typeof createApp>;
let kasir: Agen;
let kasirId: number;
let categoryId: number;
let fan: { id: number };
let tps: { id: number };
let cooler: { id: number };
const jendela: JSDOM[] = [];

type OpsiPasang = { jeda?: number; fetch?: (url: string) => Promise<unknown> };

function pasang(html: string, opsi: OpsiPasang = {}) {
  const dom = new JSDOM(html, { url: "http://localhost/kasir", runScripts: "outside-only", pretendToBeVisual: true });
  jendela.push(dom);
  const w = dom.window as any;
  w.PartKuKasirOpsi = { jeda: opsi.jeda ?? 0 };
  w.fetch =
    opsi.fetch ??
    (async (url: string) => {
      const r = await kasir.get(url);
      return { ok: r.status === 200, status: r.status, redirected: false, url, json: async () => r.body };
    });
  w.eval(skrip("kasir-inti.js"));
  w.eval(skrip("kasir.js"));
  const doc = w.document as Document;
  const q = <T extends Element = HTMLElement>(sel: string) => doc.querySelector(sel) as T;
  return { dom, w, doc, q };
}

async function bukaKasir(opsi: OpsiPasang = {}) {
  return pasang((await kasir.get("/kasir")).text, opsi);
}

type Halaman = ReturnType<typeof pasang>;

const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function sampai(kondisi: () => boolean, ms = 2000) {
  const batas = Date.now() + ms;
  while (!kondisi()) {
    if (Date.now() > batas) throw new Error("Kondisi tidak tercapai tepat waktu");
    await tunggu(10);
  }
}

function ketik(h: Halaman, el: HTMLInputElement, teks: string) {
  el.value = teks;
  el.dispatchEvent(new h.w.Event("input", { bubbles: true }));
}
function tekan(h: Halaman, target: Element, key: string, opsi: Record<string, unknown> = {}) {
  const e = new h.w.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...opsi });
  target.dispatchEvent(e);
  return e;
}
const baris = (h: Halaman) => Array.from(h.doc.querySelectorAll("#kasir-item > li")) as HTMLElement[];
const hasil = (h: Halaman) => Array.from(h.doc.querySelectorAll("#kasir-hasil > li")) as HTMLElement[];

async function cari(h: Halaman, kata: string) {
  ketik(h, h.q<HTMLInputElement>("#kasir-cari"), kata);
  await sampai(() => hasil(h).length > 0 || /tidak ditemukan|belum bisa/.test(h.q("#kasir-pesan").textContent ?? ""));
}
async function tambahDengan(h: Halaman, kata: string) {
  await cari(h, kata);
  tekan(h, h.q("#kasir-cari"), "Enter");
}

beforeEach(async () => {
  resetKirimSekali();
  app = createApp();
  await kosongkanBasisData();
  await buatPengguna({ username: "admin", password: "admin123", role: "admin" });
  kasirId = (await buatPengguna({ username: "kasir1", password: "kasir123", role: "kasir", nama: "Kasir 1" })).id;
  categoryId = (await buatKategori("Pendingin")).id;
  fan = await buatBarang({ categoryId, sku: "FAN-12-008", nama: "Fan casing 12 cm", merek: "Deepcool", spesifikasi: "12 cm, 3-pin", stok: 24, stokMinimum: 6, hargaJual: 40000 });
  tps = await buatBarang({ categoryId, sku: "TPS-4G-007", nama: "Thermal paste 4 g", merek: "Arctic", spesifikasi: "Universal", stok: 3, stokMinimum: 8, hargaJual: 32000 });
  cooler = await buatBarang({ categoryId, sku: "CLR-TW-006", nama: "CPU cooler tower", merek: "Deepcool", spesifikasi: "Socket AM4, AM5", stok: 0, stokMinimum: 2, hargaJual: 230000 });
  kasir = request.agent(app);
  await masukSebagai(kasir, "kasir1", "kasir123");
});

afterEach(() => {
  while (jendela.length) jendela.pop()!.window.close();
});

afterAll(async () => {
  await kosongkanBasisData();
  await prisma.$disconnect();
});

describe("pencarian dan keyboard (07 §7)", () => {
  it("fokus awal di kolom cari", async () => {
    const h = await bukaKasir();
    expect(h.doc.activeElement?.id).toBe("kasir-cari");
  });

  it("mengetik menampilkan hasil dengan stok dan harga; baris pertama tersorot", async () => {
    const h = await bukaKasir();
    await cari(h, "deepcool");
    const li = hasil(h);
    expect(li.map((x) => x.textContent)).toEqual([expect.stringContaining("CPU cooler tower"), expect.stringContaining("Fan casing 12 cm")]);
    expect(li[0]!.classList.contains("is-sorot")).toBe(true);
    expect(li[0]!.getAttribute("aria-selected")).toBe("true");
    expect(h.q("#kasir-cari").getAttribute("aria-activedescendant")).toBe(li[0]!.id);
    expect(li[1]!.textContent).toContain("Stok 24");
    expect(li[1]!.textContent).toContain(`Rp${NBSP}40.000`);
    expect(li[1]!.textContent).toContain("Aman");
    expect(h.q("#kasir-cari").getAttribute("aria-expanded")).toBe("true");
  });

  it("panah memindah sorotan dan Enter menambahkan barang yang tersorot, lalu fokus kembali ke kolom cari", async () => {
    const h = await bukaKasir();
    await cari(h, "deepcool");
    tekan(h, h.q("#kasir-cari"), "ArrowDown");
    expect(hasil(h)[1]!.classList.contains("is-sorot")).toBe(true);
    tekan(h, h.q("#kasir-cari"), "ArrowDown"); // batas bawah
    expect(hasil(h)[1]!.classList.contains("is-sorot")).toBe(true);
    tekan(h, h.q("#kasir-cari"), "ArrowUp");
    tekan(h, h.q("#kasir-cari"), "ArrowDown");
    tekan(h, h.q("#kasir-cari"), "Enter");

    expect(baris(h)).toHaveLength(1);
    expect(baris(h)[0]!.textContent).toContain("Fan casing 12 cm");
    expect(h.q<HTMLInputElement>("#kasir-cari").value).toBe("");
    expect(h.q("#kasir-hasil").hidden).toBe(true);
    expect(h.doc.activeElement?.id).toBe("kasir-cari");
    expect(h.q("#kasir-total").textContent).toBe(`Rp${NBSP}40.000`);
    expect(h.q("#kasir-jumlah").textContent).toBe("(1 item)");
  });

  it("Enter langsung sesudah mengetik SKU menambahkan barang tanpa menunggu jeda (pemindai)", async () => {
    const h = await bukaKasir({ jeda: 5000 });
    ketik(h, h.q<HTMLInputElement>("#kasir-cari"), "FAN-12-008");
    tekan(h, h.q("#kasir-cari"), "Enter");
    await sampai(() => baris(h).length === 1);
    expect(baris(h)[0]!.textContent).toContain("FAN-12-008");
  });

  it("barang Habis: tombol Tambah nonaktif dan Enter tidak menambahkan (TC-SAL-15)", async () => {
    const h = await bukaKasir();
    await cari(h, "cooler");
    const tombol = hasil(h)[0]!.querySelector("button") as HTMLButtonElement;
    expect(tombol.disabled).toBe(true);
    expect(hasil(h)[0]!.textContent).toContain("Habis");
    tekan(h, h.q("#kasir-cari"), "Enter");
    expect(baris(h)).toHaveLength(0);
    expect(h.q("#kasir-pesan").textContent).toBe("CPU cooler tower habis.");
  });

  it("klik pada baris hasil menambahkan barang", async () => {
    const h = await bukaKasir();
    await cari(h, "thermal");
    (hasil(h)[0] as HTMLElement).click();
    expect(baris(h)).toHaveLength(1);
  });

  it("tanpa hasil: pesan petunjuk; Escape mengosongkan kolom", async () => {
    const h = await bukaKasir();
    await cari(h, "zzz");
    expect(h.q("#kasir-pesan").textContent).toBe("Barang untuk 'zzz' tidak ditemukan. Coba kata lain, misalnya merek, kode, atau socket.");
    expect(hasil(h)).toHaveLength(0);
    tekan(h, h.q("#kasir-cari"), "Escape");
    expect(h.q<HTMLInputElement>("#kasir-cari").value).toBe("");
    expect(h.q("#kasir-pesan").textContent).toBe("");
  });

  it("pencarian gagal: pesan galat, bukan halaman rusak", async () => {
    const h = await bukaKasir({ fetch: () => Promise.reject(new Error("putus")) });
    await cari(h, "fan");
    expect(h.q("#kasir-pesan").textContent).toBe("Pencarian belum bisa dimuat. Periksa koneksi, lalu coba lagi.");
  });

  it("jawaban pencarian lama tidak menimpa pencarian terbaru", async () => {
    const h = await bukaKasir({
      fetch: async (url: string) => {
        const lambat = url.includes("q=fan");
        await tunggu(lambat ? 120 : 10);
        const hasilServer = lambat
          ? [{ id: 1, sku: "FAN-12-008", nama: "Fan casing 12 cm", merek: "Deepcool", spesifikasi: "", stok: 24, status: "aman", hargaJual: 40000, garansiBulan: 12 }]
          : [{ id: 2, sku: "TPS-4G-007", nama: "Thermal paste 4 g", merek: "Arctic", spesifikasi: "", stok: 3, status: "menipis", hargaJual: 32000, garansiBulan: 0 }];
        return { ok: true, status: 200, redirected: false, url, json: async () => ({ hasil: hasilServer }) };
      },
    });
    ketik(h, h.q<HTMLInputElement>("#kasir-cari"), "fan");
    await tunggu(20);
    ketik(h, h.q<HTMLInputElement>("#kasir-cari"), "tps");
    await tunggu(250);
    expect(hasil(h).map((x) => x.textContent)).toEqual([expect.stringContaining("Thermal paste 4 g")]);
  });

  it("nama barang berisi HTML tampil sebagai teks, bukan elemen", async () => {
    await buatBarang({ categoryId, sku: "XSS-001", nama: "<b>tebal</b><img src=x>", stok: 2, hargaJual: 1000 });
    const h = await bukaKasir();
    await cari(h, "xss-001");
    expect(h.q("#kasir-hasil").querySelector("b, img")).toBeNull();
    expect(hasil(h)[0]!.textContent).toContain("<b>tebal</b><img src=x>");
    tekan(h, h.q("#kasir-cari"), "Enter");
    expect(h.q("#kasir-item").querySelector("b, img")).toBeNull();
  });
});

describe("keranjang (FR-SAL-03, 04; TC-SAL-04, 07)", () => {
  it("tombol plus dan minus, nilai batas stok, dan subtotal", async () => {
    const h = await bukaKasir();
    await tambahDengan(h, "thermal"); // stok 3
    const row = () => baris(h)[0]!;
    const qty = () => row().querySelector<HTMLInputElement>('input[data-aksi="ketik"]')!;
    const btn = (aksi: string) => row().querySelector<HTMLButtonElement>(`button[data-aksi="${aksi}"]`)!;

    expect(qty().value).toBe("1");
    expect(btn("kurang").disabled).toBe(true);
    btn("tambah").click();
    btn("tambah").click();
    expect(qty().value).toBe("3");
    expect(btn("tambah").disabled).toBe(true); // batas stok tercapai
    expect(row().querySelector(".kasir-subtotal")!.textContent).toBe(`Rp${NBSP}96.000`);
    expect(h.q("#kasir-total").textContent).toBe(`Rp${NBSP}96.000`);
    btn("kurang").click();
    expect(qty().value).toBe("2");
  });

  it("jumlah diketik: melebihi stok atau tidak valid ditolak dan kembali ke nilai semula", async () => {
    const h = await bukaKasir();
    await tambahDengan(h, "thermal");
    const ubah = (v: string) => {
      const input = baris(h)[0]!.querySelector<HTMLInputElement>('input[data-aksi="ketik"]')!;
      input.value = v;
      input.dispatchEvent(new h.w.Event("change", { bubbles: true }));
    };
    ubah("4");
    expect(baris(h)[0]!.textContent).toContain("Stok tersisa 3.");
    expect(baris(h)[0]!.querySelector<HTMLInputElement>('input[data-aksi="ketik"]')!.value).toBe("1");
    for (const salah of ["0", "-1", "1.5", "abc", ""]) {
      ubah(salah);
      expect(baris(h)[0]!.textContent, salah).toContain("Jumlah harus berupa bilangan bulat, minimal 1.");
      expect(baris(h)[0]!.querySelector<HTMLInputElement>('input[data-aksi="ketik"]')!.value).toBe("1");
    }
    ubah("3");
    expect(baris(h)[0]!.querySelector<HTMLInputElement>('input[data-aksi="ketik"]')!.value).toBe("3");
    expect(baris(h)[0]!.querySelector(".error")).toBeNull();
  });

  it("menambah barang yang sama berulang menaikkan jumlah dan berhenti di stok", async () => {
    const h = await bukaKasir();
    for (let i = 0; i < 3; i++) await tambahDengan(h, "thermal");
    expect(baris(h)).toHaveLength(1);
    expect(baris(h)[0]!.querySelector<HTMLInputElement>('input[data-aksi="ketik"]')!.value).toBe("3");
    await tambahDengan(h, "thermal");
    expect(baris(h)[0]!.querySelector<HTMLInputElement>('input[data-aksi="ketik"]')!.value).toBe("3");
    expect(baris(h)[0]!.textContent).toContain("Stok tersisa 3.");
  });

  it("Hapus mengeluarkan baris dan mengembalikan fokus ke kolom cari; Batal mengosongkan semuanya", async () => {
    const h = await bukaKasir();
    await tambahDengan(h, "fan");
    await tambahDengan(h, "thermal");
    expect(baris(h)).toHaveLength(2);
    baris(h)[0]!.querySelector<HTMLButtonElement>('button[data-aksi="hapus"]')!.click();
    expect(baris(h)).toHaveLength(1);
    expect(h.doc.activeElement?.id).toBe("kasir-cari");

    ketik(h, h.q<HTMLInputElement>("#kasir-bayar"), "50000");
    h.q<HTMLButtonElement>("#kasir-batal").click();
    expect(baris(h)).toHaveLength(0);
    expect(h.q<HTMLInputElement>("#kasir-bayar").value).toBe("");
    expect(h.q("#kasir-kosong").hidden).toBe(false);
    expect(h.q("#kasir-total").textContent).toBe(`Rp${NBSP}0`);
  });
});

describe("pembayaran (BR-11, TC-SAL-05, 06)", () => {
  async function dua() {
    const h = await bukaKasir();
    await tambahDengan(h, "fan");
    baris(h)[0]!.querySelector<HTMLButtonElement>('button[data-aksi="tambah"]')!.click(); // total 80.000
    return h;
  }
  const bayar = (h: Halaman, teks: string) => ketik(h, h.q<HTMLInputElement>("#kasir-bayar"), teks);

  it("bayar kurang: teks 'Uang kurang', Simpan nonaktif; bayar pas dan lebih: kembalian tampil", async () => {
    const h = await dua();
    const simpan = h.q<HTMLButtonElement>("#kasir-simpan");
    expect(simpan.disabled).toBe(true);
    expect(h.q("#kasir-alasan").textContent).toBe("Isi jumlah bayar tunai.");

    bayar(h, "79999");
    expect(h.q("#kasir-alasan").textContent).toBe(`Uang kurang Rp${NBSP}1`);
    expect(h.q("#kasir-label-kembali").textContent).toBe("Kurang");
    expect(h.q("#kasir-kembali").textContent).toBe(`Rp${NBSP}1`);
    expect(simpan.disabled).toBe(true);

    bayar(h, "80000");
    expect(simpan.disabled).toBe(false);
    expect(h.q("#kasir-label-kembali").textContent).toBe("Kembalian");
    expect(h.q("#kasir-kembali").textContent).toBe(`Rp${NBSP}0`);

    bayar(h, "100000");
    expect(h.q("#kasir-kembali").textContent).toBe(`Rp${NBSP}20.000`);
    expect(h.q("#kasir-alasan").textContent).toBe("");
  });

  it("kolom bayar hanya menyimpan angka", async () => {
    const h = await dua();
    bayar(h, "Rp 100.000,-");
    expect(h.q<HTMLInputElement>("#kasir-bayar").value).toBe("100000");
    bayar(h, "123456789012345");
    expect(h.q<HTMLInputElement>("#kasir-bayar").value).toHaveLength(10);
  });

  it("Simpan membangun kiriman productId dan qty, mengunci tombol, dan tidak terkirim dua kali", async () => {
    const h = await dua();
    await tambahDengan(h, "thermal");
    bayar(h, "120000");
    const terkirim: { id: string[]; qty: string[]; bayar: string; token: string }[] = [];
    h.q("#form-kasir").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new h.w.FormData(h.q("#form-kasir"));
      terkirim.push({ id: f.getAll("productId") as string[], qty: f.getAll("qty") as string[], bayar: String(f.get("bayar")), token: String(f.get("tokenKirim")) });
    });
    const simpan = h.q<HTMLButtonElement>("#kasir-simpan");
    simpan.click();
    simpan.click();
    expect(terkirim).toHaveLength(1);
    expect(terkirim[0]).toMatchObject({ id: [String(fan.id), String(tps.id)], qty: ["2", "1"], bayar: "120000" });
    expect(terkirim[0]!.token).toMatch(/^[a-f0-9]{32}$/);
    expect(simpan.disabled).toBe(true);
    expect(simpan.getAttribute("aria-busy")).toBe("true");
    expect(simpan.textContent).toContain("Memproses");
  });

  it("kiriman kedua yang lolos dari tombol (requestSubmit) dibatalkan oleh handler form", async () => {
    const h = await dua();
    bayar(h, "80000");
    const form = h.q<HTMLFormElement>("#form-kasir");
    // Pendengar ini didaftarkan setelah kasir.js, jadi ia melihat apakah kasir.js sudah membatalkan kiriman.
    const dibatalkanKasirJs: boolean[] = [];
    form.addEventListener("submit", (e) => {
      dibatalkanKasirJs.push(e.defaultPrevented);
      e.preventDefault();
    });
    form.requestSubmit();
    form.requestSubmit();
    expect(dibatalkanKasirJs).toEqual([false, true]);
    expect(form.querySelectorAll('input[name="productId"]')).toHaveLength(1);
  });

  it("Ctrl+Enter menyimpan hanya bila bayar cukup", async () => {
    const h = await dua();
    let jumlah = 0;
    h.q("#form-kasir").addEventListener("submit", (e) => { e.preventDefault(); jumlah++; });
    bayar(h, "79999");
    tekan(h, h.doc.body, "Enter", { ctrlKey: true });
    expect(jumlah).toBe(0);
    bayar(h, "80000");
    tekan(h, h.doc.body, "Enter", { ctrlKey: true });
    expect(jumlah).toBe(1);
  });

  it("keranjang kosong: Simpan nonaktif dengan alasan", async () => {
    const h = await bukaKasir();
    bayar(h, "100000");
    expect(h.q<HTMLButtonElement>("#kasir-simpan").disabled).toBe(true);
    expect(h.q("#kasir-alasan").textContent).toBe("Keranjang masih kosong.");
  });
});

describe("keranjang diisi ulang setelah galat dari server", () => {
  it("stok kurang: baris bermasalah tampil, Simpan terkunci sampai jumlah diperbaiki", async () => {
    const galat = await jual(kasir, [[tps.id, 4]], "200000");
    expect(galat.status).toBe(409);
    const h = pasang(galat.text);

    expect(baris(h)).toHaveLength(1);
    expect(baris(h)[0]!.textContent).toContain("Thermal paste 4 g");
    expect(baris(h)[0]!.textContent).toContain("Stok tersisa 3.");
    expect(h.q<HTMLInputElement>("#kasir-bayar").value).toBe("200000");
    expect(h.q("#kasir-total").textContent).toBe(`Rp${NBSP}128.000`);
    expect(h.q<HTMLButtonElement>("#kasir-simpan").disabled).toBe(true);
    expect(h.q("#kasir-alasan").textContent).toBe("Perbaiki barang yang bermasalah di keranjang dulu.");
    expect(h.doc.body.textContent).toContain("Transaksi belum tersimpan. Stok Thermal paste 4 g tinggal 3. Ubah jumlahnya.");

    baris(h)[0]!.querySelector<HTMLButtonElement>('button[data-aksi="kurang"]')!.click();
    expect(h.q<HTMLButtonElement>("#kasir-simpan").disabled).toBe(false);
    expect(h.q("#kasir-total").textContent).toBe(`Rp${NBSP}96.000`);
  });

  it("barang yang dinonaktifkan: tidak bisa disimpan sampai dihapus dari keranjang", async () => {
    await prisma.product.update({ where: { id: fan.id }, data: { aktif: false } });
    const h = pasang((await jual(kasir, [[fan.id, 1]], "40000")).text);
    expect(baris(h)[0]!.textContent).toContain("Barang sudah dinonaktifkan. Hapus dari keranjang.");
    expect(h.q<HTMLButtonElement>("#kasir-simpan").disabled).toBe(true);
    baris(h)[0]!.querySelector<HTMLButtonElement>('button[data-aksi="hapus"]')!.click();
    expect(baris(h)).toHaveLength(0);
  });
});
