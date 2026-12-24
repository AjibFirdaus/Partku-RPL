// Form barang: peringatan (bukan galat) bila harga jual lebih kecil dari harga beli (08 P04).
(function () {
  'use strict';
  var beli = document.getElementById('f-hargaBeli');
  var jual = document.getElementById('f-hargaJual');
  var peringatan = document.querySelector('[data-peringatan-harga]');
  if (!beli || !jual || !peringatan) return;

  function periksa() {
    var b = parseInt(beli.value, 10);
    var j = parseInt(jual.value, 10);
    peringatan.hidden = !(b >= 0 && j >= 0 && j < b);
  }
  beli.addEventListener('input', periksa);
  jual.addEventListener('input', periksa);
  periksa();
})();
