// Tombol tema Terang/Gelap (FR-UI-01, 06-design-system.md §9).
// Pilihan disimpan di localStorage ("partku-theme") dan menang atas pengaturan perangkat.
(function () {
  'use strict';
  var KUNCI = 'partku-theme';
  var root = document.documentElement;
  var tombol = document.getElementById('theme-toggle');
  if (!tombol) return;

  var gelapPerangkat = window.matchMedia('(prefers-color-scheme: dark)');
  var ikonGelap = tombol.querySelector('[data-theme-icon="gelap"]');
  var ikonTerang = tombol.querySelector('[data-theme-icon="terang"]');
  var label = tombol.querySelector('[data-theme-label]');

  function temaAktif() {
    return root.getAttribute('data-theme') || (gelapPerangkat.matches ? 'dark' : 'light');
  }

  // Label menyebut aksi: "Mode gelap" saat terang, "Mode terang" saat gelap.
  function perbarui() {
    var gelap = temaAktif() === 'dark';
    ikonGelap.hidden = gelap;
    ikonTerang.hidden = !gelap;
    label.textContent = gelap ? 'Mode terang' : 'Mode gelap';
  }

  tombol.addEventListener('click', function () {
    var berikutnya = temaAktif() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', berikutnya);
    try { localStorage.setItem(KUNCI, berikutnya); } catch (e) {}
    perbarui();
  });

  gelapPerangkat.addEventListener('change', perbarui);
  perbarui();
})();
