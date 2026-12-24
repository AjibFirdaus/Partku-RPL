// Form barang: peringatan (bukan galat) bila harga jual lebih kecil dari harga beli (08 P04),
// dan pratinjau gambar barang sebelum diunggah.
(function () {
  'use strict';
  var beli = document.getElementById('f-hargaBeli');
  var jual = document.getElementById('f-hargaJual');
  var peringatan = document.querySelector('[data-peringatan-harga]');
  if (beli && jual && peringatan) {
    var periksa = function () {
      var b = parseInt(beli.value, 10);
      var j = parseInt(jual.value, 10);
      peringatan.hidden = !(b >= 0 && j >= 0 && j < b);
    };
    beli.addEventListener('input', periksa);
    jual.addEventListener('input', periksa);
    periksa();
  }

  var gambar = document.getElementById('f-gambar');
  if (!gambar) return;
  var wadah = document.querySelector('[data-gambar-wadah]');
  var pratinjau = document.querySelector('[data-gambar-pratinjau]');
  var info = document.querySelector('[data-gambar-info]');
  var galat = document.getElementById('e-gambar');
  var BATAS = 2 * 1024 * 1024;
  var TIPE = ['image/jpeg', 'image/png', 'image/webp'];

  function pesan(teks) {
    if (!info) return;
    info.textContent = teks;
    info.hidden = !teks;
  }

  gambar.addEventListener('change', function () {
    var berkas = gambar.files && gambar.files[0];
    if (!berkas) return;
    if (TIPE.indexOf(berkas.type) === -1) {
      pesan('Gambar harus berupa JPG, PNG, atau WebP. Pilih berkas lain.');
      gambar.value = '';
      return;
    }
    if (berkas.size > BATAS) {
      pesan('Ukuran gambar maksimal 2 MB. Perkecil berkasnya lalu unggah lagi.');
      gambar.value = '';
      return;
    }
    pesan('');
    if (galat) galat.textContent = '';
    if (!wadah || !pratinjau || !window.FileReader) return;
    var pembaca = new FileReader();
    pembaca.onload = function () {
      pratinjau.src = String(pembaca.result);
      wadah.hidden = false;
    };
    pembaca.readAsDataURL(berkas);
  });
})();
