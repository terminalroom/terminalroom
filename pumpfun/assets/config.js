/* ============================================================
   ROOM — KONFIGURASI SITUS
   ------------------------------------------------------------
   >>> CUKUP EDIT 2 BARIS DI BAWAH SAAT LAUNCH <<<

   1) CA      : tempel Contract Address $TROM di antara tanda kutip.
                Kosong = otomatis tampil "COMING SOON" di semua tempat.
   2) BUY_URL : link tombol Buy. Kosongkan saja → otomatis jadi
                https://pump.fun/coin/<CA> begitu CA diisi.
                (atau isi manual kalau mau link lain)

   Setelah diganti, SELURUH situs ikut update otomatis:
   CA di footer + section token + popup support, dan semua tombol Buy.
   ============================================================ */
window.ROOM_CFG = {

  CA:      '',            // <-- TEMPEL CONTRACT ADDRESS $TROM DI SINI
  BUY_URL: '',            // <-- kosongkan = auto pump.fun/coin/<CA>

  // ---- lanjutan (jarang diubah) ----
  AI_ENDPOINT:   'api.php',   // proxy AI Anthropic (key di config.php server)
  COINGECKO_KEY: '',
  HELIUS_KEY:    ''
};

/* ---- penerap otomatis: jangan diubah ---- */
(function () {
  var c = window.ROOM_CFG;
  var ca = (c.CA || '').trim();
  c.CA_TEXT = ca || 'COMING SOON';
  c.BUY = (c.BUY_URL || '').trim() || (ca ? 'https://pump.fun/coin/' + ca : 'https://pump.fun');

  function apply() {
    document.querySelectorAll('[data-ca]').forEach(function (el) { el.textContent = c.CA_TEXT; });
    document.querySelectorAll('[data-buy]').forEach(function (a) { a.setAttribute('href', c.BUY); });
    document.querySelectorAll('[data-ca-copy]').forEach(function (b) {
      if (b._wired) return; b._wired = 1;
      b.addEventListener('click', function () {
        if (navigator.clipboard) navigator.clipboard.writeText(c.CA_TEXT);
        var t = b.textContent; b.textContent = 'COPIED';
        setTimeout(function () { b.textContent = t; }, 1200);
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
  window.ROOM_APPLY_CFG = apply;   // dipanggil ulang utk elemen yang dibuat dinamis
})();
