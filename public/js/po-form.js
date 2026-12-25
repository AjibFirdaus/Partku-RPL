// Form PO (P10): tambah barang dari daftar, subtotal dan total langsung. Server tetap menghitung ulang.
(function () {
  'use strict';
  var form = document.getElementById('form-po');
  if (!form) return;
  var data = JSON.parse(document.getElementById('data-po').textContent);
  var cari = document.getElementById('po-cari');
  var pesan = document.getElementById('po-pesan');
  var tbody = document.getElementById('po-baris');
  var tpl = document.getElementById('po-tpl');
  var perId = {};

  function label(b) { return b.sku + ' - ' + b.nama; }
  function rupiah(n) { return 'Rp\u00A0' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function angka(v) { return /^\d+$/.test(v) ? Number(v) : 0; }

  data.barang.forEach(function (b) {
    perId[b.id] = b;
    var o = document.createElement('option');
    o.value = label(b);
    document.getElementById('po-pilihan').appendChild(o);
  });

  function hitung() {
    var total = 0;
    Array.prototype.forEach.call(tbody.rows, function (tr) {
      var sub = angka(tr.querySelector('[name="qty"]').value) * angka(tr.querySelector('[name="hargaBeli"]').value);
      tr.querySelector('[data-subtotal]').textContent = rupiah(sub);
      total += sub;
    });
    document.getElementById('po-total').textContent = rupiah(total);
    document.getElementById('po-kosong').hidden = tbody.rows.length > 0;
  }

  function tambahBaris(item) {
    var b = perId[item.productId];
    if (!b) return;
    var tr = tpl.content.firstElementChild.cloneNode(true);
    tr.querySelector('[data-sku]').textContent = b.sku;
    tr.querySelector('[data-nama]').textContent = b.nama;
    tr.querySelector('[name="productId"]').value = b.id;
    var qty = tr.querySelector('[name="qty"]');
    var harga = tr.querySelector('[name="hargaBeli"]');
    qty.value = item.qty;
    harga.value = item.hargaBeli;
    qty.setAttribute('aria-label', 'Jumlah ' + b.nama);
    harga.setAttribute('aria-label', 'Harga beli ' + b.nama);
    tr.querySelector('[data-hapus]').setAttribute('aria-label', 'Hapus ' + b.nama);
    tbody.appendChild(tr);
  }

  // Barang yang sama tidak ditambah dua kali: jumlahnya yang naik.
  function pilih() {
    var teks = cari.value.trim().toLowerCase();
    if (!teks) return;
    var cocok = data.barang.filter(function (b) {
      return label(b).toLowerCase() === teks || b.sku.toLowerCase() === teks;
    })[0];
    if (!cocok) { pesan.textContent = 'Barang tidak ditemukan. Pilih dari daftar.'; return; }
    var ada = tbody.querySelector('[name="productId"][value="' + cocok.id + '"]');
    if (ada) {
      var qty = ada.closest('tr').querySelector('[name="qty"]');
      qty.value = angka(qty.value) + 1;
    } else {
      tambahBaris({ productId: cocok.id, qty: 1, hargaBeli: cocok.hargaBeli });
    }
    cari.value = '';
    pesan.textContent = label(cocok) + ' ditambahkan.';
    hitung();
  }

  cari.addEventListener('change', pilih);
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
      e.preventDefault();
      if (e.target === cari) pilih();
    }
  });
  tbody.addEventListener('input', hitung);
  tbody.addEventListener('click', function (e) {
    if (!e.target.closest('[data-hapus]')) return;
    e.target.closest('tr').remove();
    hitung();
    cari.focus();
  });

  data.items.forEach(tambahBaris);
  hitung();
})();
