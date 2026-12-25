import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { kodeTanggal } from "../../src/lib/format.js";
import { prisma } from "../../src/lib/prisma.js";
import { nomorBerikutnya } from "../../src/modules/shared/document-number.service.js";
import { JumlahTidakValidError } from "../../src/modules/shared/stock.service.js";
import {
  BarangTidakTersediaError,
  KeranjangKosongError,
  NilaiTerlaluBesarError,
  StokKurangError,
  UangKurangError,
  ambilPenjualan,
  cariUntukKasir,
  checkout,
  daftarPenjualan,
  muatKeranjang,
} from "../../src/modules/sales/sales.service.js";
import { buatBarang, buatKategori, buatPengguna, kosongkanBasisData } from "../helpers/db.js";

let kasirId: number;
let kasir2Id: number;
let categoryId: number;
let fan: { id: number };
let tps: { id: number };
let mouse: { id: number };
let pad: { id: number };

beforeEach(async () => {
  await kosongkanBasisData();
  kasirId = (await buatPengguna({ username: "kasir1", password: "kasir123", role: "kasir", nama: "Kasir 1" })).id;
  kasir2Id = (await buatPengguna({ username: "kasir2", password: "kasir123", role: "kasir", nama: "Kasir 2" })).id;
  categoryId = (await buatKategori("Aksesori")).id;
  fan = await buatBarang({ categoryId, sku: "FAN-12-008", nama: "Fan casing 12 cm", stok: 24, hargaJual: 40000, garansiBulan: 12 });
  tps = await buatBarang({ categoryId, sku: "TPS-4G-007", nama: "Thermal paste 4 g", stok: 3, stokMinimum: 8, hargaJual: 32000 });
  mouse = await buatBarang({ categoryId, sku: "MSE-OP-009", nama: "Mouse optik USB", stok: 18, hargaJual: 35000, garansiBulan: 12 });
  pad = await buatBarang({ categoryId, sku: "PAD-30-012", nama: "Mousepad 30 x 25 cm", stok: 15, hargaJual: 38000 });
});

afterAll(async () => {
  await kosongkanBasisData();
  await prisma.$disconnect();
});

const stokDi = async (id: number) => (await prisma.product.findUniqueOrThrow({ where: { id } })).stok;
const jumlahSale = () => prisma.sale.count();

describe("TC-SAL-01, 06 checkout menyimpan transaksi, mengurangi stok, mencatat mutasi", () => {
  it("jual 2 fan, bayar 100.000: total 80.000, kembalian 20.000, stok 24 menjadi 22", async () => {
    const hasil = await checkout({ items: [{ productId: fan.id, qty: 2 }], bayar: 100000, kasirId });
    expect(hasil).toMatchObject({ total: 80000, bayar: 100000, kembalian: 20000 });
    expect(hasil.nomor).toBe(`TRX-${kodeTanggal(new Date())}-0001`);

    expect(await stokDi(fan.id)).toBe(22);
    const sale = await ambilPenjualan(hasil.id);
    expect(sale).toMatchObject({ status: "selesai", total: 80000, bayar: 100000, kembalian: 20000, kasirId });
    expect(sale!.items).toMatchObject([
      { productId: fan.id, skuSnapshot: "FAN-12-008", namaSnapshot: "Fan casing 12 cm", garansiBulanSnapshot: 12, qty: 2, hargaJual: 40000, subtotal: 80000 },
    ]);
    expect(await prisma.stockMovement.findMany({ where: { productId: fan.id } })).toMatchObject([
      { jenis: "penjualan", perubahan: -2, stokSebelum: 24, stokSesudah: 22, refTipe: "sale", refId: hasil.id, userId: kasirId },
    ]);
  });

  it("total 108.000 dan bayar 120.000 menghasilkan kembalian 12.000 untuk beberapa barang", async () => {
    const hasil = await checkout({
      items: [{ productId: mouse.id, qty: 2 }, { productId: pad.id, qty: 1 }],
      bayar: 120000,
      kasirId,
    });
    expect(hasil).toMatchObject({ total: 108000, kembalian: 12000 });
    expect((await ambilPenjualan(hasil.id))!.items).toHaveLength(2);
    expect(await stokDi(mouse.id)).toBe(16);
    expect(await stokDi(pad.id)).toBe(14);
  });

  it("baris nota mengikuti urutan keranjang, bukan urutan id barang", async () => {
    const hasil = await checkout({ items: [{ productId: pad.id, qty: 1 }, { productId: fan.id, qty: 1 }, { productId: mouse.id, qty: 1 }], bayar: 200000, kasirId });
    const sale = await ambilPenjualan(hasil.id);
    expect(sale!.items.map((i) => i.productId)).toEqual([pad.id, fan.id, mouse.id]);
  });

  it("barang yang sama di dua baris digabung menjadi satu baris", async () => {
    const hasil = await checkout({ items: [{ productId: fan.id, qty: 1 }, { productId: fan.id, qty: 2 }], bayar: 120000, kasirId });
    const sale = await ambilPenjualan(hasil.id);
    expect(sale!.items).toHaveLength(1);
    expect(sale!.items[0]).toMatchObject({ qty: 3, subtotal: 120000 });
    expect(await stokDi(fan.id)).toBe(21);
  });
});

describe("TC-SAL-02, 03 batas stok (BR-01)", () => {
  it("menjual tepat sebanyak stok berhasil dan stok menjadi 0", async () => {
    await checkout({ items: [{ productId: tps.id, qty: 3 }], bayar: 96000, kasirId });
    expect(await stokDi(tps.id)).toBe(0);
  });

  it("melebihi stok ditolak dengan sisa stok, tanpa menyimpan apa pun", async () => {
    const hasil = checkout({ items: [{ productId: tps.id, qty: 4 }], bayar: 200000, kasirId });
    await expect(hasil).rejects.toThrow(StokKurangError);
    await expect(hasil).rejects.toMatchObject({ masalah: [{ productId: tps.id, nama: "Thermal paste 4 g", sisa: 3 }] });
    expect(await stokDi(tps.id)).toBe(3);
    expect(await jumlahSale()).toBe(0);
    expect(await prisma.stockMovement.count()).toBe(0);
    expect(await prisma.documentCounter.count()).toBe(0);
  });

  it("semua barang yang kurang dilaporkan sekaligus", async () => {
    const hasil = checkout({ items: [{ productId: tps.id, qty: 5 }, { productId: mouse.id, qty: 99 }], bayar: 9999999, kasirId });
    await expect(hasil).rejects.toMatchObject({
      masalah: [{ nama: "Thermal paste 4 g", sisa: 3 }, { nama: "Mouse optik USB", sisa: 18 }],
    });
  });
});

describe("TC-SAL-04 jumlah tidak valid (BR-12)", () => {
  it.each([0, -1, 1.5, Number.NaN])("jumlah %s ditolak", async (qty) => {
    await expect(checkout({ items: [{ productId: fan.id, qty }], bayar: 100000, kasirId })).rejects.toThrow(JumlahTidakValidError);
    expect(await stokDi(fan.id)).toBe(24);
  });

  it("keranjang kosong ditolak", async () => {
    await expect(checkout({ items: [], bayar: 0, kasirId })).rejects.toThrow(KeranjangKosongError);
  });

  it("jumlah bayar negatif, desimal, atau melebihi batas ditolak", async () => {
    for (const bayar of [-1, 1.5, 2_000_000_001]) {
      await expect(checkout({ items: [{ productId: fan.id, qty: 1 }], bayar, kasirId })).rejects.toThrow(JumlahTidakValidError);
    }
  });
});

describe("TC-SAL-05 pembayaran tunai (BR-11)", () => {
  it("bayar kurang Rp 1 ditolak, bayar pas diterima dengan kembalian 0", async () => {
    const kurang = checkout({ items: [{ productId: fan.id, qty: 2 }], bayar: 79999, kasirId });
    await expect(kurang).rejects.toThrow(UangKurangError);
    await expect(kurang).rejects.toMatchObject({ kurang: 1, total: 80000 });
    expect(await jumlahSale()).toBe(0);
    expect(await stokDi(fan.id)).toBe(24);

    const pas = await checkout({ items: [{ productId: fan.id, qty: 2 }], bayar: 80000, kasirId });
    expect(pas.kembalian).toBe(0);
  });
});

describe("barang tidak tersedia dan batas nilai", () => {
  it("barang nonaktif atau tidak ada ditolak", async () => {
    const mati = await buatBarang({ categoryId, sku: "MATI-001", nama: "Barang mati", stok: 5, aktif: false });
    await expect(checkout({ items: [{ productId: mati.id, qty: 1 }], bayar: 100000, kasirId })).rejects.toMatchObject({
      constructor: BarangTidakTersediaError,
      daftar: [{ productId: mati.id, nama: "Barang mati" }],
    });
    await expect(checkout({ items: [{ productId: 999999, qty: 1 }], bayar: 100000, kasirId })).rejects.toThrow(BarangTidakTersediaError);
    expect(await stokDi(mati.id)).toBe(5);
  });

  it("subtotal atau total melebihi Rp 2.000.000.000 ditolak (BR-12)", async () => {
    const mahal = await buatBarang({ categoryId, sku: "MHL-001", stok: 5, hargaJual: 1_500_000_000 });
    await expect(checkout({ items: [{ productId: mahal.id, qty: 2 }], bayar: 2_000_000_000, kasirId })).rejects.toThrow(NilaiTerlaluBesarError);
    await expect(
      checkout({ items: [{ productId: mahal.id, qty: 1 }, { productId: fan.id, qty: 13_000 }], bayar: 2_000_000_000, kasirId }),
    ).rejects.toThrow();
    expect(await jumlahSale()).toBe(0);
  });
});

describe("TC-SAL-08, 17 snapshot (BR-04)", () => {
  it("nama, harga, dan masa garansi di transaksi lama tidak berubah saat data barang diubah", async () => {
    const cpu = await buatBarang({ categoryId, sku: "CPU-R5-001", nama: "Processor Ryzen 5 5600", stok: 8, hargaJual: 1_550_000, garansiBulan: 36 });
    const kabel = await buatBarang({ categoryId, sku: "KBL-SA-011", nama: "Kabel SATA III 50 cm", stok: 30, hargaJual: 15000, garansiBulan: 0 });
    const hasil = await checkout({ items: [{ productId: cpu.id, qty: 1 }, { productId: kabel.id, qty: 1 }], bayar: 1_600_000, kasirId });

    await prisma.product.update({ where: { id: cpu.id }, data: { nama: "Processor Ryzen 5 5600X", hargaJual: 1_700_000, garansiBulan: 24 } });

    const sale = await ambilPenjualan(hasil.id);
    const itemCpu = sale!.items.find((i) => i.productId === cpu.id)!;
    expect(itemCpu).toMatchObject({ namaSnapshot: "Processor Ryzen 5 5600", hargaJual: 1_550_000, garansiBulanSnapshot: 36 });
    expect(sale!.items.find((i) => i.productId === kabel.id)).toMatchObject({ garansiBulanSnapshot: 0 });
    expect(sale!.total).toBe(1_565_000);
  });
});

describe("TC-SAL-09 atomik: kegagalan di tengah membatalkan semuanya", () => {
  it("galat saat menyimpan item kedua mengembalikan stok, mutasi, transaksi, dan nomor", async () => {
    const boom = await buatBarang({ categoryId, sku: "BOOM-001", nama: "Barang uji galat", stok: 5, hargaJual: 10000 });
    await prisma.$executeRawUnsafe(`
      CREATE FUNCTION tolak_item_uji() RETURNS trigger AS $$
      BEGIN
        IF NEW."skuSnapshot" = 'BOOM-001' THEN RAISE EXCEPTION 'galat uji di item kedua'; END IF;
        RETURN NEW;
      END; $$ LANGUAGE plpgsql`);
    await prisma.$executeRawUnsafe(`CREATE TRIGGER tolak_item_uji BEFORE INSERT ON sale_items FOR EACH ROW EXECUTE FUNCTION tolak_item_uji()`);
    try {
      // fan lebih dulu (id lebih kecil), BOOM-001 kedua
      await expect(
        checkout({ items: [{ productId: fan.id, qty: 2 }, { productId: boom.id, qty: 1 }], bayar: 1_000_000, kasirId }),
      ).rejects.toThrow(/galat uji/);
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER tolak_item_uji ON sale_items`);
      await prisma.$executeRawUnsafe(`DROP FUNCTION tolak_item_uji()`);
    }
    expect(await jumlahSale()).toBe(0);
    expect(await prisma.saleItem.count()).toBe(0);
    expect(await prisma.stockMovement.count()).toBe(0);
    expect(await stokDi(fan.id)).toBe(24);
    expect(await stokDi(boom.id)).toBe(5);
    expect(await prisma.documentCounter.count()).toBe(0);
  });
});

describe("TC-SAL-10 nomor transaksi (BR-08)", () => {
  it("berurut per hari mulai 0001, kembali ke 0001 di hari berikutnya", async () => {
    const hari1 = new Date("2026-12-30T03:00:00Z");
    const hari2 = new Date("2026-12-31T03:00:00Z");
    const nomor = async (sekarang: Date) =>
      (await checkout({ items: [{ productId: pad.id, qty: 1 }], bayar: 38000, kasirId, sekarang })).nomor;

    expect(await nomor(hari1)).toBe("TRX-20261230-0001");
    expect(await nomor(hari1)).toBe("TRX-20261230-0002");
    expect(await nomor(hari1)).toBe("TRX-20261230-0003");
    expect(await nomor(hari2)).toBe("TRX-20261231-0001");
  });

  it("hari mengikuti WIB, bukan UTC", async () => {
    const hasil = await checkout({ items: [{ productId: pad.id, qty: 1 }], bayar: 38000, kasirId, sekarang: new Date("2026-12-30T17:30:00Z") });
    expect(hasil.nomor).toBe("TRX-20261231-0001");
  });

  it("transaksi yang gagal tidak menghabiskan nomor", async () => {
    const sekarang = new Date("2026-12-30T03:00:00Z");
    await expect(checkout({ items: [{ productId: tps.id, qty: 9 }], bayar: 999999, kasirId, sekarang })).rejects.toThrow(StokKurangError);
    const hasil = await checkout({ items: [{ productId: pad.id, qty: 1 }], bayar: 38000, kasirId, sekarang });
    expect(hasil.nomor).toBe("TRX-20261230-0001");
  });

  it("nomor PO memakai penghitung terpisah", async () => {
    const sekarang = new Date("2026-12-30T03:00:00Z");
    await checkout({ items: [{ productId: pad.id, qty: 1 }], bayar: 38000, kasirId, sekarang });
    const po = await prisma.$transaction((tx) => nomorBerikutnya(tx, "PO", sekarang));
    expect(po).toBe("PO-20261230-0001");
  });
});

describe("konkurensi (NFR-QUAL-03, TC-NFR-08, TC-NFR-13)", () => {
  it("dua kasir menjual barang berstok 1 bersamaan: satu berhasil, satu ditolak, stok tidak negatif", async () => {
    const satu = await buatBarang({ categoryId, sku: "SATU-001", stok: 1, hargaJual: 10000 });
    const hasil = await Promise.allSettled([
      checkout({ items: [{ productId: satu.id, qty: 1 }], bayar: 10000, kasirId }),
      checkout({ items: [{ productId: satu.id, qty: 1 }], bayar: 10000, kasirId: kasir2Id }),
    ]);
    expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);
    const ditolak = hasil.filter((h): h is PromiseRejectedResult => h.status === "rejected");
    expect(ditolak).toHaveLength(1);
    expect(ditolak[0]!.reason).toBeInstanceOf(StokKurangError);
    expect(await stokDi(satu.id)).toBe(0);
    expect(await jumlahSale()).toBe(1);
    expect(await prisma.stockMovement.count({ where: { productId: satu.id } })).toBe(1);
  });

  it("dua puluh kasir menjual barang berbeda bersamaan: semua berhasil, nomor unik dan berurutan", async () => {
    const barang = await Promise.all(
      Array.from({ length: 20 }, (_, i) => buatBarang({ categoryId, sku: `PAR-${String(i).padStart(3, "0")}`, stok: 5, hargaJual: 1000 })),
    );
    const hasil = await Promise.all(
      barang.map((b, i) => checkout({ items: [{ productId: b.id, qty: 1 }], bayar: 1000, kasirId: i % 2 ? kasirId : kasir2Id })),
    );
    const nomor = hasil.map((h) => h.nomor);
    expect(new Set(nomor).size).toBe(20);
    const urut = nomor.map((n) => Number(n.slice(-4))).sort((a, b) => a - b);
    expect(urut).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    for (const b of barang) expect(await stokDi(b.id)).toBe(4);
  });

  it("sepuluh kasir menjual barang yang sama bersamaan atas stok 10: semua berhasil, stok 0", async () => {
    const satu = await buatBarang({ categoryId, sku: "SAMA-001", stok: 10, hargaJual: 1000 });
    const hasil = await Promise.all(Array.from({ length: 10 }, () => checkout({ items: [{ productId: satu.id, qty: 1 }], bayar: 1000, kasirId })));
    expect(new Set(hasil.map((h) => h.nomor)).size).toBe(10);
    expect(await stokDi(satu.id)).toBe(0);
  });

  it("dua transaksi dengan barang yang sama di urutan berbeda tidak saling mengunci (deadlock)", async () => {
    const a = await buatBarang({ categoryId, sku: "DLK-A", stok: 50, hargaJual: 1000 });
    const b = await buatBarang({ categoryId, sku: "DLK-B", stok: 50, hargaJual: 1000 });
    const hasil = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        checkout({ items: i % 2 ? [{ productId: a.id, qty: 1 }, { productId: b.id, qty: 1 }] : [{ productId: b.id, qty: 1 }, { productId: a.id, qty: 1 }], bayar: 2000, kasirId }),
      ),
    );
    expect(hasil).toHaveLength(10);
    expect(await stokDi(a.id)).toBe(40);
    expect(await stokDi(b.id)).toBe(40);
  });
});

describe("cariUntukKasir (FR-SAL-01)", () => {
  it("hanya barang aktif, tanpa harga beli, SKU persis tampil paling atas", async () => {
    await buatBarang({ categoryId, sku: "FAN-12-009", nama: "Fan casing 14 cm", hargaBeli: 77777, aktif: false });
    await buatBarang({ categoryId, sku: "FAN-12-0081", nama: "Aaa Fan serupa", stok: 1 });
    await prisma.product.update({ where: { id: fan.id }, data: { gambar: "/uploads/products/fan.jpg" } });
    const hasil = await cariUntukKasir("fan-12-008");
    // "Aaa Fan serupa" lebih dulu menurut nama, tetapi SKU yang persis sama selalu di atas.
    expect(hasil.map((h) => h.sku)).toEqual(["FAN-12-008", "FAN-12-0081"]);
    expect(hasil[0]).not.toHaveProperty("hargaBeli");
    expect(hasil[0]).toMatchObject({ nama: "Fan casing 12 cm", stok: 24, hargaJual: 40000, garansiBulan: 12, gambar: "/uploads/products/fan.jpg" });

    const mirip = await cariUntukKasir("fan-12");
    expect(mirip.map((h) => h.sku)).not.toContain("FAN-12-009");
    const unggul = await cariUntukKasir("FAN-12-008");
    expect(unggul[0]!.sku).toBe("FAN-12-008");
  });

  it("kata kosong tidak mengembalikan apa pun, wildcard dicari apa adanya, hasil dibatasi", async () => {
    expect(await cariUntukKasir("   ")).toEqual([]);
    expect(await cariUntukKasir("%")).toEqual([]);
    for (let i = 0; i < 12; i++) await buatBarang({ categoryId, sku: `MSS-${i}`, nama: `Mouse seri ${i}` });
    expect(await cariUntukKasir("mouse seri")).toHaveLength(10);
  });

  it("muatKeranjang memberi harga dan stok terbaru serta penanda ketersediaan", async () => {
    await prisma.product.update({ where: { id: fan.id }, data: { gambar: "/uploads/products/fan.jpg" } });
    await prisma.product.update({ where: { id: mouse.id }, data: { aktif: false } });
    const isi = await muatKeranjang([{ productId: fan.id, qty: 2 }, { productId: mouse.id, qty: 1 }, { productId: 999999, qty: 1 }]);
    expect(isi).toMatchObject([
      { id: fan.id, qty: 2, stok: 24, hargaJual: 40000, tersedia: true, gambar: "/uploads/products/fan.jpg" },
      { id: mouse.id, qty: 1, tersedia: false, gambar: null },
    ]);
  });
});

describe("daftarPenjualan (FR-SAL-09, BR-15, BR-09)", () => {
  it("Kasir hanya melihat transaksinya sendiri, Void tidak dihitung, rentang hari WIB", async () => {
    const hari = new Date("2026-12-30T03:00:00Z");
    const jual = (id: number, sekarang: Date) => checkout({ items: [{ productId: pad.id, qty: 1 }], bayar: 38000, kasirId: id, sekarang });
    const a = await jual(kasirId, hari);
    await jual(kasirId, hari);
    await jual(kasir2Id, hari);
    await jual(kasirId, new Date("2026-12-31T03:00:00Z"));
    await prisma.sale.update({ where: { id: a.id }, data: { status: "void" } });

    const rentang = { dari: new Date("2026-12-29T17:00:00Z"), sampai: new Date("2026-12-30T17:00:00Z"), halaman: 1 };
    const semua = await daftarPenjualan(rentang);
    expect(semua.info.total).toBe(3);
    expect(semua.totalSelesai).toBe(76000);

    const milikKasir1 = await daftarPenjualan({ ...rentang, kasirId: kasir2Id }, kasirId);
    expect(milikKasir1.info.total).toBe(2);
    expect(milikKasir1.items.every((s) => s.kasir.nama === "Kasir 1")).toBe(true);

    const adminFilter = await daftarPenjualan({ ...rentang, kasirId: kasir2Id });
    expect(adminFilter.info.total).toBe(1);
    const voidSaja = await daftarPenjualan({ ...rentang, status: "void" });
    expect(voidSaja.items.map((s) => s.nomor)).toEqual([a.nomor]);
    expect((await daftarPenjualan(rentang)).items[0]!._count.items).toBe(1);
  });
});
