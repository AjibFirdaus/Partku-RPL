/** Galat validasi per kolom: kunci = nama kolom formulir, nilai = pesan yang menyebut cara memperbaiki (R-18). */
export class GalatValidasi extends Error {
  constructor(public readonly bidang: Record<string, string>) {
    super(Object.values(bidang)[0] ?? "Data tidak valid.");
    this.name = "GalatValidasi";
  }
}

/** Kode galat Prisma (misalnya P2002 = nilai unik kembar), tanpa memuat kelas galatnya. */
export function kodePrisma(e: unknown): string | undefined {
  if (typeof e === "object" && e !== null && "code" in e && typeof (e as { code: unknown }).code === "string") {
    return (e as { code: string }).code;
  }
  return undefined;
}
