import request from "supertest";

export type Agen = ReturnType<typeof request.agent>;

export function ambilCsrf(html: string): string {
  const cocok = /name="_csrf" value="([^"]+)"/.exec(html);
  if (!cocok) throw new Error("Token CSRF tidak ditemukan di halaman");
  return cocok[1]!;
}

/** Membuka form login, lalu mengirim username dan password dengan token CSRF yang sah. */
export async function masukSebagai(agen: Agen, username: string, password: string) {
  const halaman = await agen.get("/login");
  return agen.post("/login").type("form").send({ _csrf: ambilCsrf(halaman.text), username, password });
}

/** Teks pesan dari komponen alert di halaman. */
export function pesanAlert(html: string): string | undefined {
  return /role="alert">[\s\S]*?<span>(.*?)<\/span>/.exec(html)?.[1];
}

export function idSesi(res: { headers: Record<string, unknown> }): string | undefined {
  const cookies = res.headers["set-cookie"];
  const daftar = Array.isArray(cookies) ? cookies : [];
  for (const c of daftar) {
    const cocok = /^partku\.sid=([^;]+)/.exec(String(c));
    if (cocok) return cocok[1];
  }
  return undefined;
}

/** Mengirim form POST dengan token CSRF yang diambil dari halaman yang sedang dibuka agen. */
export async function kirimForm(agen: Agen, url: string, data: Record<string, string>, halamanToken = "/barang") {
  const token = ambilCsrf((await agen.get(halamanToken)).text);
  return agen.post(url).type("form").send({ _csrf: token, ...data });
}

/** Apakah SKU tampil sebagai label SKU di halaman (kolom tabel atau detail). */
export function adaSku(html: string, sku: string): boolean {
  return html.includes(`<span class="kode">${sku}</span>`);
}

/** Token kirim sekali pakai dari halaman Kasir. */
export function ambilTokenKirim(html: string): string {
  const cocok = /name="tokenKirim" value="([a-f0-9]{32})"/.exec(html);
  if (!cocok) throw new Error("Token kirim tidak ditemukan di halaman Kasir");
  return cocok[1]!;
}

/** Isi blok data Kasir (keranjang yang diisi ulang oleh server). */
export function ambilDataKasir(html: string): { keranjang: any[]; bayar: string } {
  const cocok = /<script type="application\/json" id="data-kasir">([\s\S]*?)<\/script>/.exec(html);
  if (!cocok) throw new Error("Blok data Kasir tidak ditemukan");
  return JSON.parse(cocok[1]!);
}

/** Mengirim transaksi lewat form Kasir: productId dan qty berulang, seperti yang dibuat kasir.js. */
export async function jual(
  agen: Agen,
  items: [number, number][],
  bayar: string,
  opsi: { token?: string; tanpaCsrf?: boolean } = {},
) {
  const halaman = await agen.get("/kasir");
  const params = new URLSearchParams();
  if (!opsi.tanpaCsrf) params.append("_csrf", ambilCsrf(halaman.text));
  params.append("tokenKirim", opsi.token ?? ambilTokenKirim(halaman.text));
  params.append("bayar", bayar);
  for (const [id, qty] of items) {
    params.append("productId", String(id));
    params.append("qty", String(qty));
  }
  return agen.post("/kasir").type("form").send(params.toString());
}
