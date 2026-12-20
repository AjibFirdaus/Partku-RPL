import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import nunjucks from "nunjucks";

// Satu set ikon: Lucide (06 §5, R-07). Ikon dibaca dari paket lucide-static, 20 px, tebal garis 1,75.
const require = createRequire(import.meta.url);

function cariFolderIkon(): string {
  try {
    return path.join(path.dirname(require.resolve("lucide-static/package.json")), "icons");
  } catch {
    return path.join(process.cwd(), "node_modules", "lucide-static", "icons");
  }
}

const folder = cariFolderIkon();
const cache = new Map<string, string>();

export function icon(nama: string, ukuran = 20): nunjucks.runtime.SafeString {
  const kunci = `${nama}:${ukuran}`;
  let svg = cache.get(kunci);
  if (!svg) {
    const berkas = path.join(folder, `${nama}.svg`);
    if (!/^[a-z0-9-]+$/.test(nama) || !fs.existsSync(berkas)) {
      throw new Error(`Ikon Lucide tidak ditemukan: ${nama}`);
    }
    svg = fs
      .readFileSync(berkas, "utf8")
      .replace(/<!--[\s\S]*?-->\s*/g, "")
      .replace(
        /<svg[^>]*>/,
        `<svg xmlns="http://www.w3.org/2000/svg" width="${ukuran}" height="${ukuran}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="icon" aria-hidden="true" focusable="false">`,
      )
      .trim();
    cache.set(kunci, svg);
  }
  return new nunjucks.runtime.SafeString(svg);
}
