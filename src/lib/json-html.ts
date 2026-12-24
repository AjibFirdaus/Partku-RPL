/**
 * JSON untuk ditanam di <script type="application/json">. Karakter < > & dan pemisah baris Unicode di-escape supaya
 * nama barang berisi "</script>" tidak bisa keluar dari blok data (XSS). Hanya hasil fungsi ini yang boleh memakai filter safe.
 */
export function jsonUntukHtml(nilai: unknown): string {
  return JSON.stringify(nilai)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
