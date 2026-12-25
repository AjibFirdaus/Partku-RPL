import { describe, expect, it } from "vitest";
import { angka, kodeTanggal, rentangHariWib, rupiah, tanggal, tanggalIso, tanggalJam } from "../../src/lib/format.js";

describe("format tampilan (NFR-INT-04)", () => {
  it("uang memakai titik ribuan dan spasi tak terputus setelah Rp", () => {
    expect(rupiah(1250000)).toBe("Rp\u00A01.250.000");
    expect(rupiah(0)).toBe("Rp\u00A00");
  });

  it("jumlah stok memakai titik ribuan", () => {
    expect(angka(24)).toBe("24");
    expect(angka(1000)).toBe("1.000");
  });

  it("tanggal tampil dalam WIB", () => {
    expect(tanggal("2026-12-30T07:00:00Z")).toBe("30 Des 2026");
  });

  it("tanggal ikut berganti saat UTC sudah lewat tengah malam WIB", () => {
    expect(tanggal("2026-12-30T17:30:00Z")).toBe("31 Des 2026");
  });

  it("tanggal dan jam memakai titik dan jam 24", () => {
    expect(tanggalJam("2026-12-30T07:05:00Z")).toBe("30 Des 2026, 14.05");
    expect(tanggalJam("2026-12-30T17:30:00Z")).toBe("31 Des 2026, 00.30");
  });

  it("kode tanggal untuk nomor dokumen memakai hari WIB (BR-08)", () => {
    expect(kodeTanggal("2026-12-30T07:00:00Z")).toBe("20261230");
    expect(kodeTanggal("2026-12-30T17:30:00Z")).toBe("20261231");
    expect(kodeTanggal("2027-01-05T00:00:00Z")).toBe("20270105");
    expect(tanggalIso("2026-12-30T17:30:00Z")).toBe("2026-12-31");
  });

  it("rentang satu hari WIB berawal tengah malam WIB", () => {
    const { dari, sampai } = rentangHariWib("2026-12-31");
    expect(dari.toISOString()).toBe("2026-12-30T17:00:00.000Z");
    expect(sampai.toISOString()).toBe("2026-12-31T17:00:00.000Z");
  });
});
