// Dialog penyesuaian stok (P07): selisih dihitung langsung, lalu konfirmasi dua langkah (FR-UI-02).
// Bila isian belum lengkap, formulir langsung dikirim supaya server menampilkan galat di bawah kolomnya.
(function () {
  'use strict';
  var form = document.querySelector('[data-penyesuaian]');
  if (!form) return;

  var langkahIsi = form.querySelector('[data-langkah="isi"]');
  var langkahKonfirmasi = form.querySelector('[data-langkah="konfirmasi"]');
  var stokSistem = parseInt(form.elements.stokSistem.value, 10);
  var stokBaru = form.elements.stokBaru;
  var alasan = form.elements.alasan;
  var tampilSelisih = form.querySelector('[data-selisih]');
  var teksKonfirmasi = form.querySelector('[data-konfirmasi-teks]');
  var lanjut = form.querySelector('[data-lanjut]');
  var kembali = form.querySelector('[data-kembali]');

  function format(d) { return (d > 0 ? '+' : d < 0 ? '\u2212' : '') + Math.abs(d); }

  function hitung() {
    var v = stokBaru.value.trim();
    if (!/^\d+$/.test(v)) { tampilSelisih.textContent = '-'; return null; }
    var d = parseInt(v, 10) - stokSistem;
    tampilSelisih.textContent = format(d);
    return d;
  }

  stokBaru.addEventListener('input', hitung);
  hitung();

  lanjut.addEventListener('click', function () {
    var d = hitung();
    if (d === null || d === 0 || alasan.value.trim() === '') { form.submit(); return; }
    teksKonfirmasi.textContent =
      'Stok berubah dari ' + stokSistem + ' menjadi ' + stokBaru.value.trim() + ' (selisih ' + format(d) + '). Lanjutkan?';
    langkahIsi.hidden = true;
    langkahKonfirmasi.hidden = false;
    kembali.focus();
  });

  // Batal di langkah konfirmasi kembali ke isian; tidak ada yang berubah (UC-06 alur 5a).
  kembali.addEventListener('click', function () {
    langkahKonfirmasi.hidden = true;
    langkahIsi.hidden = false;
    stokBaru.focus();
  });

  // Enter di kolom isian tidak boleh melewati konfirmasi.
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !langkahIsi.hidden && e.target.tagName === 'INPUT') {
      e.preventDefault();
      lanjut.click();
    }
  });
})();
