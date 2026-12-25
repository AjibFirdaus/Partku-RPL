import { expect, test } from "vitest";
import { bacaFilterRiwayat } from "../../src/modules/sales/sales.schema.js";

test("tanggal rusak kembali ke hari ini", () => {
  for (const tanggal of ["2026-13-01", "2026-02-30", "abc"]) {
    expect(bacaFilterRiwayat({ tanggal }, "2026-12-24").tanggal).toBe("2026-12-24");
  }
});