// Pencegahan kirim ganda (FR-SAL-06, TC-SAL-16): setiap form Kasir membawa token sekali pakai. Kiriman kedua dengan
// token yang sama, baik bersamaan (klik dua kali) maupun sesudahnya (muat ulang), mendapat hasil kiriman pertama
// (transaksi yang sama) dan tidak membuat transaksi baru. Kiriman yang gagal tidak menghabiskan token, jadi Kasir
// bisa memperbaiki keranjang dan mengirim lagi dengan form yang sama.
//
// Disimpan di memori proses (bukan sesi) karena kiriman bersamaan dari satu sesi sama-sama membaca sesi sebelum
// salah satunya sempat menyimpan; satu proses Node melayani toko, jadi peta ini cukup. Token dikunci per pengguna.

const TTL_MS = 10 * 60 * 1000;
const hasil = new Map<string, { janji: Promise<number>; kadaluarsa: number }>();

function bersihkan(sekarang: number): void {
  if (hasil.size < 500) return;
  for (const [kunci, v] of hasil) if (v.kadaluarsa < sekarang) hasil.delete(kunci);
}

/** Menjalankan `kerja` satu kali per kunci; pemanggil berikutnya dengan kunci sama menunggu hasil yang sama. */
export function jalankanSekali(kunci: string, kerja: () => Promise<number>): Promise<number> {
  const sekarang = Date.now();
  bersihkan(sekarang);
  const ada = hasil.get(kunci);
  if (ada && ada.kadaluarsa >= sekarang) return ada.janji;

  const janji = kerja();
  hasil.set(kunci, { janji, kadaluarsa: sekarang + TTL_MS });
  janji.catch(() => {
    if (hasil.get(kunci)?.janji === janji) hasil.delete(kunci);
  });
  return janji;
}

/** Hanya untuk uji. */
export function resetKirimSekali(): void {
  hasil.clear();
}
