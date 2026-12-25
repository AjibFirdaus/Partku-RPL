import { describe, expect, it } from "vitest";
import { statusStok } from "../../src/modules/shared/stock-status.js";

// BR-07 pada nilai batas (09-test-plan.md §10, ProductTest; TC-INV-08).
describe("statusStok", () => {
  it("Aman bila stok lebih dari stok minimum", () => {
    expect(statusStok(9, 8)).toBe("aman");
  });

  it("Menipis tepat di stok minimum", () => {
    expect(statusStok(8, 8)).toBe("menipis");
  });

  it("Menipis bila stok 1", () => {
    expect(statusStok(1, 8)).toBe("menipis");
  });

  it("Habis bila stok 0", () => {
    expect(statusStok(0, 8)).toBe("habis");
  });

  it("Habis walau stok minimum 0", () => {
    expect(statusStok(0, 0)).toBe("habis");
  });

  it("Aman bila stok minimum 0 dan stok ada", () => {
    expect(statusStok(5, 0)).toBe("aman");
  });
});
