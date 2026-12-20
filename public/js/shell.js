// Drawer menu samping di layar sempit dan tombol muat ulang di halaman galat.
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

  var muatUlang = document.querySelector('[data-reload]');
  if (muatUlang) muatUlang.addEventListener('click', function () { location.reload(); });
})();
