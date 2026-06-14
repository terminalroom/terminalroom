/* ============================================================
   ROOM — HERO "LIVE INTEL FEED"
   Panel kaca elegan bergaya jendela terminal di hero kanan:
   log intelijen mengetik sendiri (data live GeckoTerminal —
   pool baru pump.fun & koin trending; fallback baris kanned),
   + sparkline denyut pasar. Duotone hijau × ungu, rapi & ringan.
   ============================================================ */
(() => {
  'use strict';
  const host = document.getElementById('hero-intel');
  if (!host) return;

  const css = document.createElement('style');
  css.textContent =
    '@media(max-width:1023px){#hero-intel{display:none}}' +
    '#hero-intel .hi-panel{width:100%;max-width:560px;border:1px solid rgba(0,255,133,.28);border-radius:16px;' +
    'background:linear-gradient(165deg,rgba(0,255,133,.07) 0%,rgba(4,10,7,.88) 38%,rgba(153,69,255,.08) 130%);' +
    'box-shadow:0 24px 70px -28px rgba(0,255,133,.35),0 0 0 1px rgba(153,69,255,.12);backdrop-filter:blur(10px);overflow:hidden}' +
    '#hero-intel .hi-head{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid rgba(0,255,133,.16)}' +
    '#hero-intel .hi-dot{width:9px;height:9px;border-radius:50%}' +
    '#hero-intel .hi-title{margin-left:6px;font-size:10px;letter-spacing:.2em;color:#79a88f}' +
    '#hero-intel .hi-live{margin-left:auto;font-size:9px;letter-spacing:.22em;color:#00ff85}' +
    '#hero-intel .hi-live i{display:inline-block;width:6px;height:6px;border-radius:50%;background:#00ff85;margin-right:6px;' +
    'box-shadow:0 0 8px rgba(0,255,133,.9);animation:hiPulse 1.6s infinite}' +
    '@keyframes hiPulse{0%,100%{opacity:1}50%{opacity:.25}}' +
    '#hero-intel .hi-body{height:264px;padding:12px 16px;font-size:11.5px;line-height:1.9;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end}' +
    '#hero-intel .hi-line{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#8cbfa3;animation:hiIn .25s ease}' +
    '@keyframes hiIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '#hero-intel .hi-line .k{color:#59866e}' +
    '#hero-intel .hi-line .sym{color:#c4a3ff}' +
    '#hero-intel .hi-line .val{color:#00ff85}' +
    '#hero-intel .hi-line .warn{color:#ffb800}' +
    '#hero-intel .hi-caret{display:inline-block;width:7px;height:13px;background:#00ff85;vertical-align:-2px;margin-left:2px;animation:hiPulse 1s infinite}' +
    '#hero-intel .hi-foot{padding:10px 14px 12px;border-top:1px solid rgba(0,255,133,.14)}' +
    '#hero-intel .hi-foot-label{display:flex;justify-content:space-between;font-size:9px;letter-spacing:.22em;color:#59866e;margin-bottom:6px}' +
    '#hero-intel canvas{display:block;width:100%;height:44px}';
  document.head.appendChild(css);

  host.innerHTML =
    '<div class="hi-panel">' +
    '<div class="hi-head">' +
    '<span class="hi-dot" style="background:#ff3355"></span>' +
    '<span class="hi-dot" style="background:#ffb800"></span>' +
    '<span class="hi-dot" style="background:#00ff85"></span>' +
    '<span class="hi-title">~/room/intel</span>' +
    '<span class="hi-live"><i></i>LIVE</span></div>' +
    '<div class="hi-body" id="hi-body"></div>' +
    '<div class="hi-foot"><div class="hi-foot-label"><span>MARKET_PULSE</span><span id="hi-tick">—</span></div><canvas id="hi-spark"></canvas></div>' +
    '</div>';

  const body = document.getElementById('hi-body');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtUsd = (n) => {
    n = +n; if (!isFinite(n) || n <= 0) return '$0';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n.toFixed(2);
  };

  /* ---------- antrean baris log ---------- */
  let queue = [], qi = 0;
  const canned = [
    '<span class="k">BOOT</span>     room intelligence engine v0.1 <span class="val">ready</span>',
    '<span class="k">INDEX</span>    solana · pump.fun bonding curves <span class="val">synced</span>',
    '<span class="k">GATE</span>     hold <span class="val">1M $TROM</span> — full terminal access',
    '<span class="k">ENGINE</span>   exit_detector idle · <span class="val">no flags</span>',
    '<span class="k">LAUNCH</span>   <span class="sym">$TROM</span> — jun 17 · <span class="val">7 pm utc</span> · pump.fun'
  ];
  function buildQueue(trend, fresh) {
    const q = [];
    q.push(canned[0], canned[1]);
    const seen = new Set();
    (fresh || []).slice(0, 6).forEach((t) => {
      if (seen.has(t.sym)) return; seen.add(t.sym);
      q.push('<span class="k">DETECT</span>   <span class="sym">$' + esc(t.sym) + '</span> — fresh pool · <span class="val">' + esc(t.dex) + '</span>');
    });
    (trend || []).slice(0, 10).forEach((t, i) => {
      if (seen.has(t.sym)) return; seen.add(t.sym);
      const ch = +t.ch24 || 0;
      q.push('<span class="k">PULSE</span>    <span class="sym">$' + esc(t.sym) + '</span> trending #' + (i + 1) + ' · vol <span class="val">' + fmtUsd(t.vol) + '</span>');
      q.push('<span class="k">MOMENTUM</span> <span class="sym">$' + esc(t.sym) + '</span> ' + (ch >= 0 ? '<span class="val">+' : '<span class="warn">') + ch.toFixed(1) + '%</span> / 24h · mcap ' + fmtUsd(t.mcap));
    });
    q.push(canned[2], canned[3], canned[4]);
    return q;
  }

  async function loadData() {
    const jget = (u) => fetch(/api\.geckoterminal\.com/.test(u) ? 'proxy.php?url=' + encodeURIComponent(u) : u, { headers: { accept: 'application/json' } }).then((r) => { if (!r.ok) throw 0; return r.json(); });
    const parse = (j) => {
      const inc = new Map((j.included || []).map((t) => [t.id, t.attributes || {}]));
      return (j.data || []).map((p) => {
        const a = p.attributes || {}, bt = inc.get(p.relationships?.base_token?.data?.id) || {};
        return { sym: bt.symbol || '?', dex: p.relationships?.dex?.data?.id || 'solana', vol: +((a.volume_usd || {}).h24) || 0, mcap: +(a.market_cap_usd || a.fdv_usd) || 0, ch24: +((a.price_change_percentage || {}).h24) || 0 };
      });
    };
    try {
      const [tr, np] = await Promise.all([
        jget('https://api.geckoterminal.com/api/v2/networks/solana/trending_pools?include=base_token&page=1'),
        jget('https://api.geckoterminal.com/api/v2/networks/solana/new_pools?include=base_token&page=1')
      ]);
      queue = buildQueue(parse(tr), parse(np).filter((t) => /pump/.test(t.dex)));
    } catch (e) {
      queue = canned.concat(canned);
    }
  }

  /* ---------- pengetik baris ---------- */
  const MAX_LINES = 9;
  let typing = false;
  function nextLine() {
    if (typing || !queue.length || document.hidden) return;
    typing = true;
    const html = queue[qi % queue.length]; qi++;
    const div = document.createElement('div');
    div.className = 'hi-line';
    body.appendChild(div);
    while (body.children.length > MAX_LINES) body.removeChild(body.firstChild);
    /* ketik per karakter di atas teks polos, lalu ganti html berwarna */
    const plain = html.replace(/<[^>]*>/g, '');
    let i = 0;
    const t = setInterval(() => {
      i += 2;
      div.innerHTML = '<span class="k">&gt;</span> ' + esc(plain.slice(0, i)) + '<span class="hi-caret"></span>';
      if (i >= plain.length) {
        clearInterval(t);
        div.innerHTML = '<span class="k">&gt;</span> ' + html;
        typing = false;
      }
    }, 14);
  }
  setInterval(nextLine, 1500);

  /* ---------- sparkline denyut pasar ---------- */
  const cv = document.getElementById('hi-spark');
  const ctx = cv.getContext('2d');
  const N = 90, data = [];
  let v = 0.5;
  for (let i = 0; i < N; i++) { v = Math.min(.92, Math.max(.08, v + (Math.random() - .5) * .12)); data.push(v); }
  const tickEl = document.getElementById('hi-tick');
  function drawSpark() {
    if (document.hidden) return;
    v = Math.min(.92, Math.max(.08, v + (Math.random() - .5) * .12));
    data.push(v); data.shift();
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== w * 2) { cv.width = w * 2; cv.height = h * 2; }
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const grd = ctx.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, 'rgba(153,69,255,.9)'); grd.addColorStop(1, 'rgba(0,255,133,.95)');
    ctx.beginPath();
    data.forEach((y, i) => { const px = (i / (N - 1)) * w, py = h - y * (h - 6) - 3; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.strokeStyle = grd; ctx.lineWidth = 1.6; ctx.stroke();
    /* isi bawah garis, transparan halus */
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    const fill = ctx.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, 'rgba(0,255,133,.16)'); fill.addColorStop(1, 'rgba(0,255,133,0)');
    ctx.fillStyle = fill; ctx.fill();
    /* titik ujung */
    const lx = w, ly = h - data[N - 1] * (h - 6) - 3;
    ctx.beginPath(); ctx.arc(lx - 2, ly, 2.4, 0, 7); ctx.fillStyle = '#00ff85'; ctx.fill();
    if (tickEl) tickEl.textContent = (data[N - 1] >= data[N - 2] ? '▲ ' : '▼ ') + (data[N - 1] * 100).toFixed(1);
  }
  setInterval(drawSpark, 160);

  loadData();
  setInterval(loadData, 120000); // refresh isi feed tiap 2 menit
})();
