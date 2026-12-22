// Halaman login: tombol tampilkan password dan keadaan memproses pada tombol Masuk (P01).
(function () {
  'use strict';
  var form = document.getElementById('form-login');
  if (!form) return;

  var tombol = document.getElementById('tombol-masuk');
  var spinner = tombol.querySelector('.spinner');
  var labelMasuk = tombol.querySelector('[data-label]');
  var kolom = document.getElementById('password');
  var lihat = document.getElementById('lihat-password');
  var ikonLihat = lihat.querySelector('[data-ikon="lihat"]');
  var ikonSembunyi = lihat.querySelector('[data-ikon="sembunyi"]');
  var labelLihat = lihat.querySelector('[data-label]');

  lihat.addEventListener('click', function () {
    var tampil = kolom.type === 'password';
    kolom.type = tampil ? 'text' : 'password';
    lihat.setAttribute('aria-pressed', String(tampil));
    ikonLihat.hidden = tampil;
    ikonSembunyi.hidden = !tampil;
    labelLihat.textContent = tampil ? 'Sembunyikan' : 'Tampilkan';
  });

  // Mencegah kirim ganda; tombol kembali ke keadaan semula bila halaman dipulihkan dari cache browser.
  function atur(memproses) {
    tombol.disabled = memproses;
    if (memproses) tombol.setAttribute('aria-busy', 'true'); else tombol.removeAttribute('aria-busy');
    spinner.hidden = !memproses;
    labelMasuk.textContent = memproses ? 'Memproses' : 'Masuk';
  }
  form.addEventListener('submit', function () { atur(true); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) atur(false); });
})();
