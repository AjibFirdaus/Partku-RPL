// Daftar barang: pencarian dan filter jalan saat mengetik (jeda 300 ms) tanpa memuat ulang seluruh halaman.
// Tanpa JavaScript, formulir tetap bekerja lewat tombol Cari.
(function () {
  'use strict';
  var form = document.getElementById('form-cari');
  var hasil = document.getElementById('hasil');
  if (!form || !hasil) return;

  var jeda = null;
  var versi = 0;

  function alamat() {
    var params = new URLSearchParams(new FormData(form));
    var kosong = [];
    params.forEach(function (nilai, kunci) { if (nilai === '') kosong.push(kunci); });
    kosong.forEach(function (kunci) { params.delete(kunci); });
    var s = params.toString();
    return form.getAttribute('action') + (s ? '?' + s : '');
  }

  function tampilkanGalat(url) {
    hasil.innerHTML =
      '<div class="empty-state"><p>Daftar belum bisa dimuat. Periksa koneksi, lalu coba lagi.</p>' +
      '<button type="button" class="btn btn-secondary" data-coba-lagi>Coba lagi</button></div>';
    hasil.querySelector('[data-coba-lagi]').addEventListener('click', function () { muat(url); });
  }

  function muat(url) {
    var saya = ++versi;
    hasil.setAttribute('aria-busy', 'true');
    hasil.classList.add('is-loading');
    fetch(url, { headers: { 'X-Requested-With': 'fetch' }, credentials: 'same-origin' })
      .then(function (res) {
        if (res.redirected && res.url.indexOf('/login') !== -1) { window.location.href = res.url; return null; }
        if (!res.ok) throw new Error('status ' + res.status);
        return res.text();
      })
      .then(function (html) {
        if (html === null || saya !== versi) return;
        var baru = new DOMParser().parseFromString(html, 'text/html').getElementById('hasil');
        if (!baru) throw new Error('format');
        hasil.innerHTML = baru.innerHTML;
        window.history.replaceState(null, '', url);
      })
      .catch(function () { if (saya === versi) tampilkanGalat(url); })
      .then(function () {
        if (saya !== versi) return;
        hasil.removeAttribute('aria-busy');
        hasil.classList.remove('is-loading');
      });
  }

  function tundaMuat() {
    clearTimeout(jeda);
    jeda = setTimeout(function () { muat(alamat()); }, 300);
  }

  form.addEventListener('input', function (e) { if (e.target.name === 'q') tundaMuat(); });
  form.addEventListener('change', function (e) { if (e.target.tagName === 'SELECT') { clearTimeout(jeda); muat(alamat()); } });
  form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(jeda); muat(alamat()); });
})();
