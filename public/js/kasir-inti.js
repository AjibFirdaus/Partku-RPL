// Logika keranjang Kasir tanpa DOM: dipakai kasir.js dan diuji langsung di Vitest.
// Semua fungsi tidak mengubah masukan; mengembalikan keranjang baru.
(function (akar, pabrik) {
  'use strict';
  var api = pabrik();
  if (typeof module === 'object' && module !== null && typeof module.exports === 'object') {
    module.exports = api;
  } else {
    akar.PartKuKasirInti = api;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var MAKS_UANG = 2000000000;

  function titik(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  /** "Rp 1.250.000" dengan spasi tak terputus (NFR-INT-04). */
  function rupiah(n) {
    return 'Rp\u00A0' + titik(n);
  }

  function cari(items, id) {
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }

  function salin(items, ubah) {
    return items.map(function (x) { return ubah(Object.assign({}, x)); });
  }

  /** Masalah pada satu baris keranjang: barang nonaktif atau jumlah melebihi stok (FR-SAL-02). */
  function masalahItem(item) {
    if (item.tersedia === false) return 'Barang sudah dinonaktifkan. Hapus dari keranjang.';
    if (item.qty > item.stok) return 'Stok tersisa ' + item.stok + '.';
    return '';
  }

  /** Menambah satu unit barang dari hasil pencarian. Barang Habis atau melebihi stok ditolak dengan pesan. */
  function tambah(items, barang) {
    if (barang.stok <= 0) return { items: items, pesan: barang.nama + ' habis.' };
    var ada = cari(items, barang.id);
    if (ada) {
      if (ada.qty + 1 > ada.stok) return { items: items, pesan: 'Stok tersisa ' + ada.stok + '.' };
      return { items: salin(items, function (x) { if (x.id === barang.id) x.qty += 1; return x; }), pesan: '' };
    }
    var baru = {
      id: barang.id, sku: barang.sku, nama: barang.nama, gambar: barang.gambar || null, hargaJual: barang.hargaJual,
      stok: barang.stok, garansiBulan: barang.garansiBulan || 0, tersedia: true, qty: 1
    };
    return { items: items.concat([baru]), pesan: '' };
  }

  /** Mengubah jumlah satu baris. Jumlah tidak valid atau melebihi stok ditolak; keranjang tetap seperti semula. */
  function ubahJumlah(items, id, qty) {
    var item = cari(items, id);
    if (!item) return { items: items, pesan: '' };
    if (typeof qty !== 'number' || !isFinite(qty) || Math.floor(qty) !== qty || qty < 1) {
      return { items: items, pesan: 'Jumlah harus berupa bilangan bulat, minimal 1.' };
    }
    if (qty > item.stok) return { items: items, pesan: 'Stok tersisa ' + item.stok + '.' };
    return { items: salin(items, function (x) { if (x.id === id) x.qty = qty; return x; }), pesan: '' };
  }

  function hapus(items, id) {
    return items.filter(function (x) { return x.id !== id; });
  }

  function total(items) {
    var t = 0;
    for (var i = 0; i < items.length; i++) t += items[i].qty * items[i].hargaJual;
    return t;
  }

  /** Ringkasan pembayaran: total, kembalian, dan apakah Simpan boleh ditekan (BR-11), lengkap dengan alasannya. */
  function ringkasan(items, bayarTeks) {
    var t = total(items);
    var digit = String(bayarTeks == null ? '' : bayarTeks).replace(/\D/g, '');
    var bayar = digit === '' ? null : (digit.length > 10 ? MAKS_UANG + 1 : Number(digit));
    var adaMasalah = items.some(function (x) { return masalahItem(x) !== ''; });
    var kurang = bayar !== null && bayar < t ? t - bayar : 0;
    var kembalian = bayar !== null && bayar >= t ? bayar - t : 0;

    var alasan = '';
    if (items.length === 0) alasan = 'Keranjang masih kosong.';
    else if (adaMasalah) alasan = 'Perbaiki barang yang bermasalah di keranjang dulu.';
    else if (t > MAKS_UANG) alasan = 'Total melebihi Rp\u00A02.000.000.000. Kurangi jumlah barang.';
    else if (bayar === null) alasan = 'Isi jumlah bayar tunai.';
    else if (bayar > MAKS_UANG) alasan = 'Jumlah bayar paling besar Rp\u00A02.000.000.000.';
    else if (kurang > 0) alasan = 'Uang kurang ' + rupiah(kurang);

    return {
      total: t, jumlahItem: items.length, bayar: bayar, kurang: kurang, kembalian: kembalian,
      adaMasalah: adaMasalah, bisaSimpan: alasan === '', alasan: alasan
    };
  }

  return {
    MAKS_UANG: MAKS_UANG, titik: titik, rupiah: rupiah, masalahItem: masalahItem,
    tambah: tambah, ubahJumlah: ubahJumlah, hapus: hapus, total: total, ringkasan: ringkasan
  };
});
