// Halaman Kasir (P12): pencarian langsung, keranjang, pembayaran. Logika hitung ada di kasir-inti.js.
// Alur keyboard (07 §7): fokus awal di kolom cari; panah memindah sorotan; Enter menambah barang yang tersorot dan
// mengembalikan fokus ke kolom cari; Ctrl+Enter menyimpan dan mencetak nota bila bayar cukup.
// Semua teks dari server disisipkan lewat textContent, tidak pernah innerHTML.
(function () {
  'use strict';

  var inti = window.PartKuKasirInti;
  var form = document.getElementById('form-kasir');
  if (!inti || !form) return;

  var opsi = window.PartKuKasirOpsi || {};
  var JEDA = typeof opsi.jeda === 'number' ? opsi.jeda : 200;

  var awal = JSON.parse(document.getElementById('data-kasir').textContent);
  var inputCari = document.getElementById('kasir-cari');
  var hasilEl = document.getElementById('kasir-hasil');
  var pesanEl = document.getElementById('kasir-pesan');
  var daftarEl = document.getElementById('kasir-item');
  var kosongEl = document.getElementById('kasir-kosong');
  var jumlahEl = document.getElementById('kasir-jumlah');
  var totalEl = document.getElementById('kasir-total');
  var bayarEl = document.getElementById('kasir-bayar');
  var labelKembaliEl = document.getElementById('kasir-label-kembali');
  var kembaliEl = document.getElementById('kasir-kembali');
  var alasanEl = document.getElementById('kasir-alasan');
  var simpanEl = document.getElementById('kasir-simpan');
  var batalEl = document.getElementById('kasir-batal');
  var isianEl = document.getElementById('kasir-isian');
  var spinnerEl = simpanEl.querySelector('.spinner');
  var labelSimpanEl = simpanEl.querySelector('[data-label]');

  var keranjang = awal.keranjang || [];
  var pesanBaris = {};
  var hasilCari = [];
  var queryHasil = '';
  var sorot = -1;
  var versi = 0;
  var penundaan = null;
  var sedangKirim = false;

  function el(tag, atribut, anak) {
    var e = document.createElement(tag);
    Object.keys(atribut || {}).forEach(function (k) {
      var v = atribut[k];
      if (k === 'kelas') e.className = v;
      else if (k === 'teks') e.textContent = v;
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    });
    (anak || []).forEach(function (a) {
      if (a) e.appendChild(typeof a === 'string' ? document.createTextNode(a) : a);
    });
    return e;
  }

  // ---------- Keranjang ----------

  function fokusKe(id, aksi) {
    var target = daftarEl.querySelector('li[data-id="' + id + '"] [data-aksi="' + aksi + '"]');
    if (target && !target.disabled) target.focus();
  }

  function thumbnail(url) {
    if (url) return el('img', { kelas: 'thumb', src: url, alt: '', width: '40', height: '40' });
    var kosong = el('span', { kelas: 'thumb thumb-kosong', 'aria-hidden': 'true' });
    var tpl = document.getElementById('tpl-thumb-kosong');
    if (tpl) kosong.appendChild(tpl.content.cloneNode(true));
    return kosong;
  }

  function renderKeranjang() {
    daftarEl.textContent = '';
    keranjang.forEach(function (item) {
      var masalah = inti.masalahItem(item) || pesanBaris[item.id] || '';
      var teks = el('div', { kelas: 'kasir-item-teks' }, [
        el('span', { kelas: 'kode', teks: item.sku }),
        ' ',
        el('span', { kelas: 'kasir-item-nama', teks: item.nama }),
        el('div', { kelas: 'cell-sub', teks: inti.rupiah(item.hargaJual) + ' per pcs' }),
        masalah ? el('div', { kelas: 'error', role: 'alert', teks: masalah }) : null
      ]);
      var info = el('div', { kelas: 'kasir-item-info' }, [thumbnail(item.gambar), teks]);
      var qty = el('div', { kelas: 'kasir-qty' }, [
        el('button', { type: 'button', kelas: 'btn btn-secondary', 'data-aksi': 'kurang', 'aria-label': 'Kurangi jumlah ' + item.nama, disabled: item.qty <= 1 }, ['\u2212']),
        el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', value: String(item.qty), 'data-aksi': 'ketik', 'aria-label': 'Jumlah ' + item.nama }),
        el('button', { type: 'button', kelas: 'btn btn-secondary', 'data-aksi': 'tambah', 'aria-label': 'Tambah jumlah ' + item.nama, disabled: item.qty >= item.stok || item.tersedia === false }, ['+'])
      ]);
      var subtotal = el('div', { kelas: 'num kasir-subtotal', teks: inti.rupiah(item.qty * item.hargaJual) });
      var hapus = el('button', { type: 'button', kelas: 'btn btn-ghost', 'data-aksi': 'hapus', 'aria-label': 'Hapus ' + item.nama + ' dari keranjang', teks: 'Hapus' });
      daftarEl.appendChild(el('li', { 'data-id': item.id }, [info, qty, subtotal, hapus]));
    });
  }

  function renderRingkasan() {
    var r = inti.ringkasan(keranjang, bayarEl.value);
    jumlahEl.textContent = '(' + r.jumlahItem + ' item)';
    kosongEl.hidden = keranjang.length > 0;
    totalEl.textContent = inti.rupiah(r.total);
    if (r.bayar !== null && r.kurang > 0) {
      labelKembaliEl.textContent = 'Kurang';
      kembaliEl.textContent = inti.rupiah(r.kurang);
      kembaliEl.classList.add('kasir-kurang');
    } else {
      labelKembaliEl.textContent = 'Kembalian';
      kembaliEl.textContent = inti.rupiah(r.kembalian);
      kembaliEl.classList.remove('kasir-kurang');
    }
    alasanEl.textContent = r.alasan;
    simpanEl.disabled = sedangKirim || !r.bisaSimpan;
  }

  function renderSemua() {
    renderKeranjang();
    renderRingkasan();
  }

  function tindakan(hasil, idFokus, aksiFokus) {
    keranjang = hasil.items;
    pesanBaris = {};
    if (hasil.pesan && idFokus != null) pesanBaris[idFokus] = hasil.pesan;
    renderSemua();
    if (idFokus != null && aksiFokus) fokusKe(idFokus, aksiFokus);
  }

  daftarEl.addEventListener('click', function (e) {
    var tombol = e.target.closest('[data-aksi]');
    if (!tombol || tombol.tagName !== 'BUTTON') return;
    var id = Number(tombol.closest('li').getAttribute('data-id'));
    var item = keranjang.filter(function (x) { return x.id === id; })[0];
    if (!item) return;
    var aksi = tombol.getAttribute('data-aksi');
    if (aksi === 'tambah') tindakan(inti.ubahJumlah(keranjang, id, item.qty + 1), id, 'tambah');
    else if (aksi === 'kurang') tindakan(inti.ubahJumlah(keranjang, id, item.qty - 1), id, 'kurang');
    else if (aksi === 'hapus') { tindakan({ items: inti.hapus(keranjang, id), pesan: '' }); inputCari.focus(); }
  });

  // Jumlah yang diketik: ditolak bila bukan bilangan bulat >= 1 atau melebihi stok; nilai kembali ke semula.
  daftarEl.addEventListener('change', function (e) {
    if (e.target.getAttribute('data-aksi') !== 'ketik') return;
    var id = Number(e.target.closest('li').getAttribute('data-id'));
    var teks = e.target.value.trim();
    var angka = /^\d+$/.test(teks) ? Number(teks) : NaN;
    tindakan(inti.ubahJumlah(keranjang, id, angka), id, 'ketik');
  });

  bayarEl.addEventListener('input', function () {
    var digit = bayarEl.value.replace(/\D/g, '').slice(0, 10);
    if (digit !== bayarEl.value) bayarEl.value = digit;
    renderRingkasan();
  });

  batalEl.addEventListener('click', function () {
    keranjang = [];
    pesanBaris = {};
    bayarEl.value = '';
    renderSemua();
    inputCari.focus();
  });

  // ---------- Pencarian ----------

  function tutupHasil() {
    hasilEl.hidden = true;
    hasilEl.textContent = '';
    hasilCari = [];
    queryHasil = '';
    sorot = -1;
    inputCari.setAttribute('aria-expanded', 'false');
    inputCari.removeAttribute('aria-activedescendant');
  }

  function perbaruiSorot() {
    var baris = hasilEl.querySelectorAll('li');
    baris.forEach(function (li, i) {
      var aktif = i === sorot;
      li.classList.toggle('is-sorot', aktif);
      li.setAttribute('aria-selected', aktif ? 'true' : 'false');
      if (aktif) {
        inputCari.setAttribute('aria-activedescendant', li.id);
        if (li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function barisHasil(b, i) {
    var habis = b.stok <= 0;
    var lencana = document.getElementById('tpl-badge-' + b.status);
    var spesifikasi = [b.merek, b.spesifikasi].filter(Boolean).join(', ');
    var aksi = el('div', { kelas: 'kasir-hasil-aksi' }, [
      el('div', {}, [lencana ? lencana.content.cloneNode(true) : null, ' ', el('span', { kelas: 'text-muted', teks: 'Stok ' + b.stok })]),
      el('div', { kelas: 'num', teks: inti.rupiah(b.hargaJual) }),
      el('button', { type: 'button', kelas: 'btn btn-secondary', 'data-tambah': i, disabled: habis, 'aria-label': 'Tambah ' + b.nama + ' ke keranjang' }, ['Tambah'])
    ]);
    return el('li', { id: 'hasil-' + i, role: 'option', 'aria-selected': 'false', 'data-index': i }, [
      el('div', { kelas: 'kasir-hasil-info' }, [
        thumbnail(b.gambar),
        el('div', { kelas: 'kasir-hasil-teks' }, [
          el('span', { kelas: 'kode', teks: b.sku }),
          ' ',
          el('span', { teks: b.nama }),
          el('div', { kelas: 'cell-sub', teks: spesifikasi })
        ])
      ]),
      aksi
    ]);
  }

  function tampilkanHasil(q, hasil) {
    hasilCari = hasil;
    queryHasil = q;
    sorot = hasil.length > 0 ? 0 : -1;
    hasilEl.textContent = '';
    if (hasil.length === 0) {
      hasilEl.hidden = true;
      inputCari.setAttribute('aria-expanded', 'false');
      pesanEl.textContent = "Barang untuk '" + q + "' tidak ditemukan. Coba kata lain, misalnya merek, kode, atau socket.";
      return;
    }
    hasil.forEach(function (b, i) { hasilEl.appendChild(barisHasil(b, i)); });
    hasilEl.hidden = false;
    inputCari.setAttribute('aria-expanded', 'true');
    pesanEl.textContent = 'Tekan Enter untuk menambahkan barang yang tersorot.';
    perbaruiSorot();
  }

  /** Mencari ke server. `tambahkanPertama`: dipakai saat Enter ditekan sebelum hasil tampil (misalnya pemindai SKU). */
  function cariSekarang(tambahkanPertama) {
    clearTimeout(penundaan);
    penundaan = null;
    var q = inputCari.value.trim();
    if (!q) { tutupHasil(); pesanEl.textContent = ''; return; }
    var saya = ++versi;
    pesanEl.textContent = 'Mencari...';
    fetch('/kasir/cari?q=' + encodeURIComponent(q), { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (res.redirected && res.url.indexOf('/login') !== -1) { window.location.href = res.url; return null; }
        if (!res.ok) throw new Error('status ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || saya !== versi) return;
        tampilkanHasil(q, data.hasil);
        if (tambahkanPertama && hasilCari.length > 0) tambahDariHasil(0);
      })
      .catch(function () {
        if (saya !== versi) return;
        hasilEl.hidden = true;
        pesanEl.textContent = 'Pencarian belum bisa dimuat. Periksa koneksi, lalu coba lagi.';
      });
  }

  function tambahDariHasil(indeks) {
    var b = hasilCari[indeks];
    if (!b) return;
    var hasil = inti.tambah(keranjang, b);
    keranjang = hasil.items;
    pesanBaris = {};
    if (hasil.pesan) {
      // Ditolak (Habis atau melebihi stok): tampil di bawah kolom cari, dan di barisnya bila barang sudah di keranjang.
      pesanEl.textContent = hasil.pesan;
      if (keranjang.some(function (x) { return x.id === b.id; })) pesanBaris[b.id] = hasil.pesan;
    }
    renderSemua();
    if (!hasil.pesan) { inputCari.value = ''; tutupHasil(); pesanEl.textContent = ''; }
    inputCari.focus();
  }

  inputCari.addEventListener('input', function () {
    clearTimeout(penundaan);
    penundaan = setTimeout(function () { cariSekarang(false); }, JEDA);
  });

  inputCari.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (hasilCari.length === 0) return;
      e.preventDefault();
      sorot = e.key === 'ArrowDown' ? Math.min(sorot + 1, hasilCari.length - 1) : Math.max(sorot - 1, 0);
      perbaruiSorot();
    } else if (e.key === 'Enter' && !(e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      var q = inputCari.value.trim();
      if (!q) return;
      if (q === queryHasil && sorot >= 0) tambahDariHasil(sorot);
      else cariSekarang(true);
    } else if (e.key === 'Escape') {
      inputCari.value = '';
      tutupHasil();
      pesanEl.textContent = '';
    }
  });

  hasilEl.addEventListener('click', function (e) {
    var li = e.target.closest('li');
    if (!li) return;
    var indeks = Number(li.getAttribute('data-index'));
    if (hasilCari[indeks] && hasilCari[indeks].stok > 0) tambahDariHasil(indeks);
    else if (hasilCari[indeks]) pesanEl.textContent = hasilCari[indeks].nama + ' habis.';
  });

  // ---------- Simpan ----------

  function aturKirim(sibuk) {
    sedangKirim = sibuk;
    if (sibuk) simpanEl.setAttribute('aria-busy', 'true'); else simpanEl.removeAttribute('aria-busy');
    spinnerEl.hidden = !sibuk;
    labelSimpanEl.textContent = sibuk ? 'Memproses' : 'Simpan dan cetak nota';
    renderRingkasan();
  }

  form.addEventListener('submit', function (e) {
    var r = inti.ringkasan(keranjang, bayarEl.value);
    if (!r.bisaSimpan || sedangKirim) { e.preventDefault(); return; }
    isianEl.textContent = '';
    keranjang.forEach(function (item) {
      isianEl.appendChild(el('input', { type: 'hidden', name: 'productId', value: String(item.id) }));
      isianEl.appendChild(el('input', { type: 'hidden', name: 'qty', value: String(item.qty) }));
    });
    aturKirim(true);
  });

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!simpanEl.disabled && form.requestSubmit) form.requestSubmit(simpanEl);
    }
  });

  window.addEventListener('pageshow', function (e) { if (e.persisted) aturKirim(false); });

  // ---------- Awal ----------
  bayarEl.value = awal.bayar || '';
  renderSemua();
  inputCari.focus();
})();
