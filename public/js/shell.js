// Drawer menu samping di layar sempit, menu pengguna, dan tombol muat ulang di halaman galat.
(function () {
  'use strict';
  var sidebar = document.getElementById('sidebar');
  var backdrop = document.querySelector('.shell-backdrop');
  var tombol = document.querySelector('.drawer-toggle');

  if (sidebar && backdrop && tombol) {
    var buka = function () {
      sidebar.classList.add('is-open');
      backdrop.hidden = false;
      tombol.setAttribute('aria-expanded', 'true');
    };
    var tutup = function (kembalikanFokus) {
      sidebar.classList.remove('is-open');
      backdrop.hidden = true;
      tombol.setAttribute('aria-expanded', 'false');
      if (kembalikanFokus) tombol.focus();
    };

    tombol.addEventListener('click', function () {
      if (sidebar.classList.contains('is-open')) tutup(true); else buka();
    });
    backdrop.addEventListener('click', function () { tutup(true); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sidebar.classList.contains('is-open')) tutup(true);
    });
    sidebar.addEventListener('click', function (e) {
      if (e.target.closest('a')) tutup(false);
    });
  }

  // Menu pengguna (<details>): tutup saat klik di luar atau tekan Escape.
  var menuPengguna = document.querySelector('.user-menu');
  if (menuPengguna) {
    document.addEventListener('click', function (e) {
      if (menuPengguna.open && !menuPengguna.contains(e.target)) menuPengguna.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuPengguna.open) {
        menuPengguna.open = false;
        menuPengguna.querySelector('summary').focus();
      }
    });
  }

  // Toast hasil singkat: tertutup sendiri setelah 4 detik, kecuali galat yang harus dibaca.
  var toast = document.querySelector('[data-toast]');
  if (toast && !toast.classList.contains('alert-bad')) {
    setTimeout(function () { toast.remove(); }, 4000);
  }

  // Formulir filter yang langsung dikirim saat pilihan atau tanggal berubah.
  document.querySelectorAll('form[data-kirim-otomatis]').forEach(function (f) {
    f.addEventListener('change', function (e) {
      if (e.target.tagName === 'SELECT' || e.target.type === 'date') f.requestSubmit();
    });
  });

  var muatUlang = document.querySelector('[data-reload]');
  if (muatUlang) muatUlang.addEventListener('click', function () { location.reload(); });
})();
