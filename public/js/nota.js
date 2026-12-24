// Nota (P14): tombol Cetak nota, dan cetak otomatis sekali setelah transaksi disimpan ("Simpan dan cetak nota").
(function () {
  'use strict';
  document.querySelectorAll('[data-cetak]').forEach(function (tombol) {
    tombol.addEventListener('click', function () { window.print(); });
  });

  var nota = document.querySelector('[data-cetak-otomatis]');
  if (nota) {
    // Alamat dibersihkan lebih dulu supaya memuat ulang halaman tidak membuka dialog cetak lagi.
    window.history.replaceState(null, '', window.location.pathname);
    setTimeout(function () { window.print(); }, 150);
  }
})();
