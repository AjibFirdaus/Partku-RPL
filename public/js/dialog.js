// Dialog bawaan browser (<dialog>): buka, tutup, dan isi otomatis dari tombol pemicu.
// Fokus awal ditentukan atribut autofocus di dalam dialog (aksi merusak: fokus di Batal, R-14).
//
//   data-dialog-buka="id"   tombol pemicu
//   data-dialog-tutup       tombol di dalam dialog yang menutupnya
//   data-aksi-form="/url"   mengisi action form di dalam dialog
//   data-nilai-nama="x"     mengisi kolom name="nama"
//   data-teks-nama="x"      mengisi elemen [data-teks="nama"]
//   data-buka-saat-muat     dialog langsung terbuka (dipakai setelah galat validasi dari server)
(function () {
  'use strict';

  function buka(dialog) {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function isi(dialog, pemicu) {
    Object.keys(pemicu.dataset).forEach(function (kunci) {
      var nilai = pemicu.dataset[kunci];
      if (kunci === 'aksiForm') {
        var form = dialog.querySelector('form');
        if (form) form.setAttribute('action', nilai);
      } else if (kunci.indexOf('nilai') === 0 && kunci.length > 5) {
        var nama = kunci.charAt(5).toLowerCase() + kunci.slice(6);
        var kolom = dialog.querySelector('[name="' + nama + '"]');
        if (kolom) kolom.value = nilai;
      } else if (kunci.indexOf('teks') === 0 && kunci.length > 4) {
        var kunciTeks = kunci.charAt(4).toLowerCase() + kunci.slice(5);
        dialog.querySelectorAll('[data-teks="' + kunciTeks + '"]').forEach(function (el) { el.textContent = nilai; });
      }
    });
  }

  document.addEventListener('click', function (e) {
    var pemicu = e.target.closest('[data-dialog-buka]');
    if (pemicu) {
      var dialog = document.getElementById(pemicu.getAttribute('data-dialog-buka'));
      if (dialog) { isi(dialog, pemicu); buka(dialog); }
      return;
    }
    var tutup = e.target.closest('[data-dialog-tutup]');
    if (tutup) {
      var induk = tutup.closest('dialog');
      if (induk) induk.close();
      return;
    }
    // Klik di luar kotak dialog (pada latar) menutupnya.
    if (e.target.tagName === 'DIALOG') {
      var r = e.target.getBoundingClientRect();
      var diLuar = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (diLuar) e.target.close();
    }
  });

  document.querySelectorAll('dialog[data-buka-saat-muat]').forEach(buka);
})();
