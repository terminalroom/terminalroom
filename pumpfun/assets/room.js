/* ============================================================
   ROOM // TERMINAL ENGINE
   - module nav, Phantom wallet, SUPPORT_DEV
   - live pump.fun data: hub feed (3 tabs), token analysis,
     battle, skeptic, exit detector, dex radar, pulse engine
   - AI notes via api.php (Anthropic) with heuristic fallback
   Data: GeckoTerminal + DexScreener (free, no key)
   Keys (optional): assets/config.js + config.php
   ============================================================ */
(() => {
  'use strict';

  const CFG = Object.assign({ AI_ENDPOINT: 'api.php', COINGECKO_KEY: '', HELIUS_KEY: '' }, window.ROOM_CFG || {});

  const GREEN = '#00ff85', AMBER = '#ffb800', RED = '#ff3355';
  const FALLBACK_IMG = 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2032%2032%22%3E%3Crect%20width%3D%2232%22%20height%3D%2232%22%20fill%3D%22%23000%22%2F%3E%3Ctext%20x%3D%2216%22%20y%3D%2222%22%20font-family%3D%22JetBrains%20Mono%2Cmonospace%22%20font-size%3D%2222%22%20text-anchor%3D%22middle%22%20fill%3D%22%2300ff85%22%3E%26gt%3B%3C%2Ftext%3E%3C%2Fsvg%3E';

  const MODULE_PAGE = {
    hub: 'console.html',
    token_analysis: 'console-token-analysis.html',
    dex_radar: 'console-dex-radar.html',
    battle: 'console-battle.html',
    skeptic: 'console-skeptic.html',
    pulse_check: 'console-pulse.html',
    traction: 'https://terminalroom.xyz/docs.html#traction-overview',
    exit_detector: 'console-exit-detector.html'
  };

  /* ---------------- utils ---------------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const fmtUsd = (n) => {
    n = +n;
    if (!isFinite(n) || n <= 0) return '$0';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n.toFixed(2);
  };
  const fmtPrice = (p) => {
    p = +p;
    if (!isFinite(p) || p <= 0) return '$—';
    if (p < 0.001) return '$' + p.toExponential(3);
    if (p < 1) return '$' + p.toFixed(5);
    return '$' + p.toFixed(p < 100 ? 3 : 2);
  };
  const pctHtml = (v) => {
    const n = +v || 0;
    return '<span class="tabular-nums" style="color:' + (n >= 0 ? GREEN : '#ff6677') + '">' + (n > 0 ? '+' : '') + n.toFixed(2) + '%</span>';
  };
  const shortAddr = (a) => a ? a.slice(0, 4) + '…' + a.slice(-4) : '—';
  const relTime = (t) => {
    const s = Math.max(1, Math.floor((Date.now() - t) / 1000));
    if (s < 60) return s + 's';
    if (s < 3600) return Math.floor(s / 60) + 'm';
    if (s < 86400) return Math.floor(s / 3600) + 'h';
    return Math.floor(s / 86400) + 'd';
  };
  const ageStr = (days) => {
    if (!isFinite(days)) return '—';
    if (days < 1) return Math.max(1, Math.round(days * 24)) + 'h';
    if (days < 60) return Math.round(days) + 'd';
    return Math.round(days / 30) + 'mo';
  };
  const isMint = (s) => /^[1-9A-HJ-NP-Za-km-z]{30,48}$/.test((s || '').trim());
  const scoreColor = (s) => s >= 70 ? GREEN : s >= 45 ? AMBER : RED;
  const barHtml = (s) => {
    const n = clamp(Math.round(s / 10), 0, 10);
    return '<span style="color:' + scoreColor(s) + '">' + '█'.repeat(n) + '░'.repeat(10 - n) + '</span>';
  };
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const imgTag = (src, cls) => '<img alt="" class="' + cls + '" loading="lazy" src="' + esc(src || FALLBACK_IMG) + '" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMG + '\'">';

  /* ---------------- UI atoms (original design language) ---------------- */
  const C = {
    panel: 'border border-[#1a1a1a] bg-[#050505]',
    panelG: 'border border-[#2e1a4a] bg-[#08050e]',
    panelR: 'border border-[#3a1a22] bg-[#0a0507]',
    label: 'text-[10px] tracking-[0.22em] text-[#666]',
    input: 'w-full border border-[#222] bg-black px-3 py-2 font-mono text-[12px] text-[#eee] outline-none focus:border-[#9945ff] placeholder:text-[#444]',
    btnP: 'border border-[#2e1a4a] bg-[#150a26] px-3 py-1.5 text-[10px] tracking-[0.22em] text-[#9945ff] hover:bg-[#1d0f38] whitespace-nowrap',
    btnG: 'border border-[#222] px-3 py-1.5 text-[10px] tracking-[0.22em] text-[#ccc] hover:border-[#444] whitespace-nowrap',
    row: 'grid gap-2 border-b border-[#111] px-3 py-2 text-[11px] last:border-0',
    feedHead: 'flex items-center justify-between border-b border-[#1a1a1a] px-3 py-2'
  };
  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const statusLine = (msg, color) => '<div class="px-3 py-3 font-mono text-[11px] tracking-[0.14em]" style="color:' + (color || '#888') + '">&gt; ' + esc(msg) + '</div>';

  /* ---------------- data layer ---------------- */
  const jget = async (url) => {
    // GeckoTerminal lacks CORS headers → route via same-origin proxy.php.
    // DexScreener has Access-Control-Allow-Origin:* so it stays direct.
    const u = /api\.geckoterminal\.com/.test(url) ? 'proxy.php?url=' + encodeURIComponent(url) : url;
    const r = await fetch(u, { headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error(url + ' -> ' + r.status);
    return r.json();
  };

  function gtPoolToToken(p, inc) {
    const a = p.attributes || {};
    const btId = p.relationships?.base_token?.data?.id || '';
    const bt = inc.get(btId) || {};
    const addr = bt.address || btId.replace(/^solana_/, '');
    if (!addr) return null;
    return {
      addr,
      sym: bt.symbol || '?',
      name: bt.name || bt.symbol || '',
      img: bt.image_url && !/missing/.test(bt.image_url) ? bt.image_url : null,
      price: +a.base_token_price_usd || 0,
      mcap: +(a.market_cap_usd || a.fdv_usd) || 0,
      vol: +((a.volume_usd || {}).h24) || 0,
      liq: +a.reserve_in_usd || 0,
      ch1: +((a.price_change_percentage || {}).h1) || 0,
      ch24: +((a.price_change_percentage || {}).h24) || 0,
      ageDays: a.pool_created_at ? (Date.now() - new Date(a.pool_created_at).getTime()) / 864e5 : NaN,
      dex: p.relationships?.dex?.data?.id || '',
      pool: a.address || ''
    };
  }
  async function gtList(path, pages) {
    const out = new Map();
    for (const page of pages) {
      const j = await jget('https://api.geckoterminal.com/api/v2' + path + (path.includes('?') ? '&' : '?') + 'include=base_token&page=' + page);
      const inc = new Map((j.included || []).map((t) => [t.id, t.attributes || {}]));
      for (const p of j.data || []) {
        const t = gtPoolToToken(p, inc);
        if (t && !out.has(t.addr)) out.set(t.addr, t);
      }
    }
    return [...out.values()];
  }
  const gtTrending = async () => {
    const arr = await gtList('/networks/solana/trending_pools', [1, 2]);
    const pump = arr.filter((t) => /pump/.test(t.dex)), rest = arr.filter((t) => !/pump/.test(t.dex));
    return pump.concat(rest).slice(0, 30);
  };
  const gtGraduates = () => gtList('/networks/solana/dexes/pumpswap/pools?sort=h24_volume_usd_desc', [1]).then((a) => a.slice(0, 24));
  const gtNewPools = () => gtList('/networks/solana/new_pools', [1, 2]).then((a) => a.slice(0, 40));

  function pairToBundle(p) {
    const tx = (k) => (p.txns || {})[k] || { buys: 0, sells: 0 };
    return {
      addr: p.baseToken?.address || '',
      sym: p.baseToken?.symbol || '?',
      name: p.baseToken?.name || '',
      img: p.info?.imageUrl || null,
      price: +p.priceUsd || 0,
      mcap: +(p.marketCap || p.fdv) || 0,
      liq: +((p.liquidity || {}).usd) || 0,
      vol: +((p.volume || {}).h24) || 0,
      vol1: +((p.volume || {}).h1) || 0,
      ch5m: +((p.priceChange || {}).m5) || 0,
      ch1: +((p.priceChange || {}).h1) || 0,
      ch6: +((p.priceChange || {}).h6) || 0,
      ch24: +((p.priceChange || {}).h24) || 0,
      b24: tx('h24').buys, s24: tx('h24').sells,
      b1: tx('h1').buys, s1: tx('h1').sells,
      ageDays: p.pairCreatedAt ? (Date.now() - p.pairCreatedAt) / 864e5 : NaN,
      dex: p.dexId || '',
      url: p.url || ('https://dexscreener.com/solana/' + (p.baseToken?.address || '')),
      websites: (p.info?.websites || []).map((w) => w.url),
      socials: (p.info?.socials || []).map((s) => s.type || s.platform || '')
    };
  }
  async function dsBundles(mints) {
    if (!mints.length) return new Map();
    const out = new Map();
    for (let i = 0; i < mints.length; i += 30) {
      const chunk = mints.slice(i, i + 30);
      const pairs = await jget('https://api.dexscreener.com/tokens/v1/solana/' + chunk.join(','));
      for (const p of pairs || []) {
        const b = pairToBundle(p);
        if (!b.addr) continue;
        const prev = out.get(b.addr);
        if (!prev || b.liq > prev.liq) out.set(b.addr, b);
      }
    }
    return out;
  }
  const dsBundle = async (mint) => (await dsBundles([mint])).get(mint) || null;
  async function dsSearch(q) {
    const j = await jget('https://api.dexscreener.com/latest/dex/search?q=' + encodeURIComponent(q));
    const sol = (j.pairs || []).filter((p) => p.chainId === 'solana');
    sol.sort((a, b) => (+((b.liquidity || {}).usd) || 0) - (+((a.liquidity || {}).usd) || 0));
    return sol.length ? pairToBundle(sol[0]) : null;
  }
  async function dsBoosts() {
    try {
      const j = await jget('https://api.dexscreener.com/token-boosts/latest/v1');
      return (Array.isArray(j) ? j : []).filter((b) => b.chainId === 'solana');
    } catch (e) { return []; }
  }

  /* ---------------- scoring engine ---------------- */
  function scoreBundle(b) {
    const liqRatio = b.mcap > 0 ? b.liq / b.mcap : 0;
    const volRatio = b.mcap > 0 ? b.vol / b.mcap : 0;
    const tx24 = b.b24 + b.s24;
    const buyShare = tx24 > 0 ? b.b24 / tx24 : 0.5;
    const graduated = /pumpswap|raydium|meteora|orca/.test(b.dex);
    const pumpMint = /pump$/.test(b.addr);

    const deployer = clamp(20 + 40 * Math.min(1, (b.ageDays || 0) / 30) + (graduated ? 40 : 15), 0, 100);
    const contract = clamp((pumpMint ? 70 : 55) + (graduated ? 15 : 0) + ((b.ageDays || 0) > 7 ? 15 : 0), 0, 100);
    const liquidity = clamp(40 * Math.min(1, Math.log10(b.liq / 1e3 + 1) / 3) + 60 * Math.min(1, liqRatio / 0.12), 0, 100);
    const market = clamp(45 * Math.min(1, volRatio) + 30 * Math.min(1, tx24 / 1500) + 25 * (1 - Math.abs(0.5 - buyShare) * 2), 0, 100);
    const social = clamp(30 * Math.min(2, b.websites.length) / 2 + 70 * Math.min(2, b.socials.length) / 2, 0, 100);

    const total = Math.round(deployer * 0.2 + contract * 0.2 + liquidity * 0.25 + market * 0.25 + social * 0.1);
    const verdict = total >= 70 ? ['SIGNAL_STRONG', GREEN] : total >= 55 ? ['NEUTRAL_WATCH', AMBER] : total >= 40 ? ['CAUTION', AMBER] : ['HIGH_RISK', RED];
    return { deployer: Math.round(deployer), contract: Math.round(contract), liquidity: Math.round(liquidity), market: Math.round(market), social: Math.round(social), total, verdict };
  }

  function exitFlags(b) {
    const flags = [];
    const liqRatio = b.mcap > 0 ? b.liq / b.mcap : 1;
    if (b.liq > 0 && liqRatio < 0.02) flags.push(['LP_THIN', 'HIGH']);
    if (b.s1 > 10 && b.s1 > b.b1 * 1.5) flags.push(['SELL_PRESSURE_1H', 'MEDIUM']);
    if (b.ch5m < -8) flags.push(['DUMP_5M', 'HIGH']);
    if (b.ch24 < -30) flags.push(['DRAWDOWN_24H', 'MEDIUM']);
    if (b.vol1 * 24 > b.vol * 3 && b.ch1 < 0) flags.push(['DISTRIBUTION_SPIKE', 'MEDIUM']);
    if ((b.ageDays || 0) < 1) flags.push(['FRESH_TOKEN', 'LOW']);
    return flags;
  }
  const sevChip = (sev) => {
    const map = { LOW: ['#2a2a10', '#cccc66', '#5a5a24'], MEDIUM: ['#2a200a', AMBER, '#5a4418'], HIGH: ['#2a0a10', RED, '#5a1824'] };
    const m = map[sev] || map.LOW;
    return '<span class="inline-block px-1.5 py-0.5 text-[9px] tracking-[0.18em]" style="background:' + m[0] + ';color:' + m[1] + ';border:1px solid ' + m[2] + '">' + sev + '</span>';
  };

  /* ---------------- AI layer (api.php -> Anthropic) ---------------- */
  let aiAvailable = null;
  async function aiText(system, user, maxTokens) {
    if (aiAvailable === false) return null;
    try {
      const r = await fetch(CFG.AI_ENDPOINT, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ system, user, max_tokens: maxTokens || 600 })
      });
      if (!r.ok) throw new Error('ai ' + r.status);
      const j = await r.json();
      if (!j.ok || !j.text) throw new Error(j.error || 'ai empty');
      aiAvailable = true;
      return j.text;
    } catch (e) { aiAvailable = false; return null; }
  }
  const aiBlock = (text, offlineNote) => {
    if (text) return '<pre class="whitespace-pre-wrap break-words p-3 font-mono text-[11px] leading-relaxed text-[#b9a0e8]">' + esc(text) + '</pre>';
    return statusLine(offlineNote || 'AI_OFFLINE — heuristic mode (isi ANTHROPIC_API_KEY di config.php saat deploy)', '#666');
  };

  /* ---------------- SUPPORT_DEVELOPMENT popup ---------------- */
  function openSupportModal() {
    if (document.getElementById('room-support-modal')) return;
    const row = (k, v, color) => '<div class="flex items-center justify-between gap-3 border-b border-[#111] px-3 py-2 text-[11px] last:border-0"><span class="' + C.label + '">' + k + '</span><span class="text-right tabular-nums tracking-[0.06em]" style="color:' + (color || '#eee') + '">' + v + '</span></div>';
    const overlay = el(
      '<div id="room-support-modal" role="dialog" aria-modal="true" class="fixed inset-0 z-[2147483000] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">' +
      '<div class="my-auto max-h-[90vh] w-full max-w-md overflow-y-auto border border-[#2e1a4a] bg-[#050505] p-5 font-mono text-[12px] leading-relaxed text-[#ccc] shadow-2xl">' +
      '<div class="flex items-baseline justify-between border-b border-[#111] pb-2"><div class="text-[10px] tracking-[0.22em] text-[#9945ff]">[SUPPORT_DEVELOPMENT]</div><button data-close class="text-[#666] hover:text-[#ccc]" aria-label="Close">✕</button></div>' +
      '<p class="mt-3">The engine is built and maintained by a small team. The best way to support development is simple — <span class="text-[#9945ff]">buy and hold $TROM</span> on pump.fun. Holding 1M unlocks the full terminal.</p>' +
      '<div class="mt-4 border border-[#141414] bg-black">' +
      '<div class="' + C.feedHead + '"><span class="text-[10px] tracking-[0.22em] text-[#9945ff]">[ $TROM — TOKENOMICS ]</span><span class="' + C.label + '">NETWORK: <span class="text-[#9945ff]">SOLANA</span></span></div>' +
      row('TICKER', '$TROM', GREEN) +
      row('CONTRACT_ADDRESS', (window.ROOM_CFG && window.ROOM_CFG.CA_TEXT) || 'COMING SOON', AMBER) +
      row('LAUNCH', 'JUN 17 — 7 PM UTC', GREEN) +
      row('LAUNCHPAD', 'PUMP.FUN — FAIR LAUNCH') +
      row('TOTAL_SUPPLY', '1,000,000,000') +
      row('DEV_ALLOCATION', '5%') +
      row('TAX', '0%') +
      row('ACCESS', 'HOLD 1M $TROM (0.1%)') +
      '</div>' +
      '<div class="mt-2 text-[10px] tracking-[0.14em] text-[#666]">&gt; BUY OPENS PUMP.FUN — $TROM GOES LIVE JUN 17, 7 PM UTC.</div>' +
      '<div class="mt-4 flex flex-wrap justify-end gap-2"><a id="room-buy" href="' + ((window.ROOM_CFG && window.ROOM_CFG.BUY) || 'https://pump.fun') + '" target="_blank" rel="noopener noreferrer" class="' + C.btnP + '">[ BUY_$TROM — PUMP.FUN ]</a><a href="https://terminalroom.xyz/tokenomics.html" class="' + C.btnG + '">[ TOKENOMICS ]</a><button data-close class="' + C.btnG + '">[ CANCEL ]</button></div>' +
      '</div></div>');
    const close = () => {
      overlay.remove();
      if (/console-support\.html$/.test(location.pathname)) location.href = 'console.html';
    };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } });
    document.body.appendChild(overlay);
  }

  /* ---------------- nav / wallet / support button ---------------- */
  document.querySelectorAll('button, a').forEach((node) => {
    const label = (node.textContent || '').replace(/[●✓◉○]/g, ' ').replace(/\s+/g, ' ').trim();
    const m = label.match(/^\/?([a-z_]+)$/);
    if (m && MODULE_PAGE[m[1]] && node.tagName === 'BUTTON') {
      node.style.cursor = 'pointer';
      node.addEventListener('click', () => { location.href = MODULE_PAGE[m[1]]; });
      return;
    }
    if (/SUPPORT_DEV/.test(label) && node.tagName === 'BUTTON') {
      node.addEventListener('click', openSupportModal);
      return;
    }
    if (/CONNECT_WALLET|^\[ CONNECT \]$/.test(label) && node.tagName === 'BUTTON') {
      node.addEventListener('click', async () => {
        const provider = window.phantom?.solana || window.solana;
        if (!provider || !provider.connect) { window.open('https://phantom.app/', '_blank'); return; }
        try {
          const res = await provider.connect();
          const pk = (res?.publicKey || provider.publicKey).toString();
          const short = '[ ' + pk.slice(0, 4) + '…' + pk.slice(-4) + ' ]';
          const spans = node.querySelectorAll('span');
          if (spans.length) spans.forEach((s) => { s.textContent = short; });
          else node.textContent = short;
        } catch (e) { /* rejected */ }
      });
    }
  });

  /* ---------------- module mount helper ---------------- */
  function mountModule(crumb, title, sub, desc) {
    const main = document.querySelector('div.flex.min-w-0.flex-1.flex-col');
    if (!main) return null;
    [...main.children].forEach((ch) => { if (!ch.classList.contains('sticky')) ch.style.display = 'none'; });
    const root = el(
      '<div class="mx-auto w-full max-w-[1200px] px-4 py-8 fade-in">' +
      '<div class="' + C.label + '">~/room/' + crumb + '$ <span class="text-[#9945ff]">' + title + '</span>' + (sub ? ' · ' + sub : '') + '</div>' +
      (desc ? '<p class="mt-3 max-w-3xl text-[12px] leading-relaxed text-[#888]">' + desc + '</p>' : '') +
      '<div data-slot="body" class="mt-6 space-y-6"></div>' +
      '</div>'
    );
    main.appendChild(root);
    return root.querySelector('[data-slot=body]');
  }

  const tokenHeaderHtml = (b) => (
    '<div class="flex flex-wrap items-center gap-3 px-4 pt-4">' +
    imgTag(b.img, 'h-10 w-10 rounded border border-[#222] object-cover') +
    '<div class="min-w-0"><div class="text-[15px] font-bold tracking-[0.04em] text-[#eee]">' + esc(b.sym) + '</div>' +
    '<div class="truncate text-[10px] text-[#666]">' + esc(b.name) + '</div></div>' +
    '<button type="button" data-copy="' + esc(b.addr) + '" class="pf-copy ml-auto flex items-center gap-2 border border-[#141414] bg-[#080808] px-2 py-1 text-[10px] text-[#888] hover:border-[#2a2a2a] hover:text-[#ccc]">' +
    '<span class="font-mono tabular-nums">' + shortAddr(b.addr) + '</span><span class="text-[9px] tracking-[0.22em] text-[#555]">COPY</span></button></div>'
  );
  const tokenLinksHtml = (b) => (
    '<div class="flex flex-wrap gap-2 px-4 pb-4">' +
    (/pump$/.test(b.addr) ? '<a target="_blank" rel="noopener noreferrer" href="https://pump.fun/coin/' + esc(b.addr) + '" class="' + C.btnP + '">[ PUMP.FUN ]</a>' : '') +
    '<a target="_blank" rel="noopener noreferrer" href="' + esc(b.url) + '" class="' + C.btnG + '">[ DEX ]</a>' +
    '<a target="_blank" rel="noopener noreferrer" href="https://solscan.io/token/' + esc(b.addr) + '" class="' + C.btnG + '">[ SOLSCAN ]</a></div>'
  );
  const statGridHtml = (b) => {
    const cell = (k, v) => '<div class="border border-[#141414] bg-black p-2"><div class="' + C.label + '">' + k + '</div><div class="mt-1 text-[12px] tabular-nums text-[#eee]">' + v + '</div></div>';
    return '<div class="grid grid-cols-2 gap-2 px-4 pb-4 sm:grid-cols-4">' +
      cell('PRICE', fmtPrice(b.price)) + cell('MCAP', fmtUsd(b.mcap)) + cell('LIQUIDITY', fmtUsd(b.liq)) + cell('VOL_24H', fmtUsd(b.vol)) +
      cell('1H', pctHtml(b.ch1)) + cell('24H', pctHtml(b.ch24)) + cell('AGE', ageStr(b.ageDays)) + cell('DEX', '<span class="text-[#9945ff]">' + esc(b.dex || '—') + '</span>') +
      cell('BUYS_24H', String(b.b24)) + cell('SELLS_24H', String(b.s24)) + cell('SOCIALS', String(b.socials.length + b.websites.length)) + cell('MINT', /pump$/.test(b.addr) ? '<span class="text-[#9945ff]">pump.fun</span>' : 'spl') +
      '</div>';
  };
  function wireCopy(scope) {
    scope.querySelectorAll('.pf-copy').forEach((b) => {
      if (b.dataset.wired) return; b.dataset.wired = '1';
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        navigator.clipboard?.writeText(b.dataset.copy);
        const tag = b.querySelector('span:last-child');
        if (tag) { const old = tag.textContent; tag.textContent = 'COPIED'; setTimeout(() => { tag.textContent = old; }, 1200); }
      });
    });
  }

  /* ============================================================
     PAGE ROUTER
     ============================================================ */
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  /* ---------------- tombol BACK TO HOME (halaman terminal/console) ---------------- */
  if (/^console|^terminal/.test(page)) {
    const conn = [...document.querySelectorAll('button')].find((b) => /CONNECT/.test(b.textContent || ''));
    const slot = conn && (conn.closest('.flex') || conn.parentElement);
    if (slot) {
      const home = el('<a href="https://terminalroom.xyz/index.html" title="Back to home" class="inline-flex h-7 shrink-0 items-center whitespace-nowrap border border-[#222] px-2.5 text-[10px] leading-none tracking-[0.18em] text-[#ccc] hover:border-[#444]">[ ⌂ HOME ]</a>');
      slot.insertBefore(home, slot.firstChild);
    }
  }

  /* ---------------- HUB (console.html) ---------------- */
  if (document.getElementById('pf-grid')) {
    const grid = document.getElementById('pf-grid');
    const elCount = document.getElementById('pf-count'), elMcap = document.getElementById('pf-mcap'),
      elVol = document.getElementById('pf-vol'), elUpd = document.getElementById('pf-updated'), elSort = document.getElementById('pf-sort');
    let tokens = [], source = 'trending';

    const SOURCES = {
      ROOM_HIGHLIGHTER: async () => (await gtTrending()).sort((a, b) => b.ch24 - a.ch24),
      PUMPSWAP_GRADUATES: gtGraduates,
      PUMPFUN_ECOSYSTEM: gtTrending
    };
    const tabBtns = [...document.querySelectorAll('button')].filter((b) => /ROOM_HIGHLIGHTER|PUMPSWAP_GRADUATES|PUMPFUN_ECOSYSTEM/.test(b.textContent || ''));
    tabBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const key = (b.textContent || '').replace(/[^A-Z_]/g, '');
        if (!SOURCES[key]) return;
        source = key;
        tabBtns.forEach((tb) => {
          const active = tb === b;
          tb.classList.toggle('border-[#9945ff]', active);
          tb.classList.toggle('text-[#9945ff]', active);
          tb.classList.toggle('border-transparent', !active);
          tb.classList.toggle('text-[#666]', !active);
        });
        grid.innerHTML = statusLine('LOADING ' + key + ' …', '#666');
        load();
      });
    });

    const sorted = () => {
      const key = elSort ? elSort.value : 'market_cap';
      const by = { market_cap: 'mcap', volume_24h: 'vol', price_change_24h: 'ch24', price_change_1h: 'ch1' }[key] || 'mcap';
      return [...tokens].sort((a, b) => (b[by] || 0) - (a[by] || 0));
    };
    const card = (t, i) => (
      '<article class="flex h-full flex-col border border-[#1a1a1a] bg-[#050505] p-4">' +
      '<div class="flex items-start justify-between gap-2"><div class="flex items-center gap-2">' +
      imgTag(t.img, 'h-8 w-8 rounded border border-[#222] object-cover') +
      '<div><div class="text-[13px] font-bold tracking-[0.04em] text-[#eee]">' + esc(t.sym) + '</div>' +
      '<div class="text-[10px] text-[#666]">' + esc(t.name) + '</div></div></div>' +
      '<span class="border border-[#222] px-2 py-0.5 text-[9px] tracking-[0.22em] text-[#888]">#' + (i + 1) + '</span></div>' +
      '<button type="button" title="Copy contract address" data-copy="' + esc(t.addr) + '" class="pf-copy mt-3 flex items-center justify-between gap-2 border border-[#141414] bg-[#080808] px-2 py-1 text-left text-[10px] text-[#888] hover:border-[#2a2a2a] hover:text-[#ccc]">' +
      '<span class="font-mono tabular-nums">' + shortAddr(t.addr) + '</span><span class="text-[9px] tracking-[0.22em] text-[#555]">COPY</span></button>' +
      '<div class="my-3 border-t border-[#141414]"></div>' +
      '<div class="grid grid-cols-2 gap-y-1.5 text-[11px]">' +
      '<span class="' + C.label + '">PRICE</span><span class="text-right tabular-nums text-[#eee]">' + fmtPrice(t.price) + '</span>' +
      '<span class="' + C.label + '">MCAP</span><span class="text-right tabular-nums text-[#ccc]">' + fmtUsd(t.mcap) + '</span>' +
      '<span class="' + C.label + '">VOL_24H</span><span class="text-right tabular-nums text-[#ccc]">' + fmtUsd(t.vol) + '</span>' +
      '<span class="' + C.label + '">1H</span><span class="text-right">' + pctHtml(t.ch1) + '</span>' +
      '<span class="' + C.label + '">24H</span><span class="text-right">' + pctHtml(t.ch24) + '</span></div>' +
      '<div class="mt-2 text-[9px] tracking-[0.18em] text-[#555]">src: <span class="text-[#9945ff]">' + esc(t.dex || 'solana') + '</span></div>' +
      '<div class="mt-auto flex flex-wrap gap-2 pt-4">' +
      '<a href="console-token-analysis.html?token=' + esc(t.addr) + '" class="border border-[#2e1a4a] bg-[#150a26] px-3 py-1 text-[10px] tracking-[0.22em] text-[#9945ff] hover:bg-[#1d0f38]">[ ANALYZE ]</a>' +
      '<a href="https://dexscreener.com/solana/' + esc(t.addr) + '" target="_blank" rel="noopener noreferrer" class="border border-[#222] px-3 py-1 text-[10px] tracking-[0.22em] text-[#ccc] hover:border-[#444]">[ DEX ]</a>' +
      '<a href="https://solscan.io/token/' + esc(t.addr) + '" target="_blank" rel="noopener noreferrer" class="border border-[#222] px-3 py-1 text-[10px] tracking-[0.22em] text-[#ccc] hover:border-[#444]">[ SOLSCAN ]</a>' +
      '</div></article>'
    );
    const render = () => {
      const list = sorted();
      grid.innerHTML = list.map(card).join('');
      wireCopy(grid);
      if (elCount) elCount.textContent = String(list.length);
      if (elMcap) elMcap.textContent = fmtUsd(list.reduce((s, t) => s + (t.mcap || 0), 0));
      if (elVol) elVol.textContent = fmtUsd(list.reduce((s, t) => s + (t.vol || 0), 0));
      if (elUpd) elUpd.textContent = 'UPDATED ' + new Date().toLocaleTimeString();
    };
    async function load() {
      const want = source;
      try {
        const list = await (SOURCES[want] || gtTrending)();
        if (want !== source) return;
        tokens = list;
        render();
      } catch (e) {
        if (!tokens.length) { grid.innerHTML = statusLine('FEED_OFFLINE — could not reach data feed. Retrying in 60s…', RED); if (elUpd) elUpd.textContent = 'UPDATED — feed offline'; }
      }
    }
    if (elSort) elSort.addEventListener('change', render);
    load();
    setInterval(load, 60000);
  }

  /* ---------------- TOKEN_ANALYSIS ---------------- */
  if (page === 'console-token-analysis.html') {
    const body = mountModule('token_analysis', 'TOKEN_ANALYSIS', 'ENGINE_SCORING',
      'Paste a Solana / pump.fun mint to receive an engine analysis with a 0-100 score across deployer quality, contract safety, liquidity health, market signals, and social presence. Click any row in the ANALYSIS_FEED to load it instantly.');
    if (body) {
      body.innerHTML =
        '<div class="' + C.panel + ' p-4">' +
        '<div class="' + C.label + '">CONTRACT_ADDRESS</div>' +
        '<div class="mt-2 flex flex-col gap-2 sm:flex-row"><input id="ta-input" class="' + C.input + '" placeholder="...pump — paste Solana token mint" spellcheck="false">' +
        '<button id="ta-run" class="' + C.btnP + '">[ ANALYZE ]</button></div>' +
        '<div class="mt-3 flex flex-wrap items-center gap-2"><span class="' + C.label + '">EXAMPLES_TO_TRY</span>' +
        ['FARTCOIN', 'FWOG', 'PNUT', 'MOODENG'].map((s) => '<button data-sym="' + s + '" class="ta-chip ' + C.btnG + '">[ ' + s + ' ]</button>').join('') + '</div>' +
        '<div id="ta-status"></div></div>' +
        '<div id="ta-result"></div>' +
        '<div class="' + C.panel + '"><div class="' + C.feedHead + '"><span class="text-[11px] tracking-[0.22em] text-[#eee]"><span class="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#9945ff] pulse-green"></span>ANALYSIS_FEED</span><span class="text-[10px] tracking-[0.22em] text-[#9945ff]">LIVE</span></div>' +
        '<div class="' + C.row + ' grid-cols-12 text-[#666]" style="font-size:10px;letter-spacing:.18em"><span class="col-span-2">TIME</span><span class="col-span-6">TOKEN</span><span class="col-span-2 text-right">SCORE</span><span class="col-span-2 text-right">MCAP</span></div>' +
        '<div id="ta-feed">' + statusLine('LOADING FEED…') + '</div>' +
        '<div class="' + C.feedHead + ' border-t"><span class="' + C.label + '">COUNT <span id="ta-count" class="text-[#eee]">0</span></span><span class="' + C.label + '">AVG_SCORE <span id="ta-avg" class="text-[#eee]">—</span></span></div></div>';

      const input = body.querySelector('#ta-input'), result = body.querySelector('#ta-result'),
        status = body.querySelector('#ta-status'), feedEl = body.querySelector('#ta-feed');

      async function analyze(mint) {
        mint = (mint || '').trim();
        if (!isMint(mint)) { status.innerHTML = statusLine('INVALID_MINT — paste a Solana token address (base58).', RED); return; }
        input.value = mint;
        status.innerHTML = statusLine('SCANNING ' + shortAddr(mint) + ' …', '#666');
        result.innerHTML = '';
        let b;
        try { b = await dsBundle(mint); } catch (e) { b = null; }
        if (!b) { status.innerHTML = statusLine('NOT_FOUND — no live Solana pair for this mint.', RED); return; }
        status.innerHTML = '';
        const sc = scoreBundle(b);
        const scoreRow = (k, v) => '<div class="grid grid-cols-12 gap-2 border-b border-[#111] px-3 py-2 text-[11px] last:border-0">' +
          '<span class="col-span-4 text-[#888]">' + k + '</span><span class="col-span-3 tabular-nums text-[#eee]">' + v + '/100</span>' +
          '<span class="col-span-5 text-right font-mono">' + barHtml(v) + '</span></div>';
        result.innerHTML =
          '<div class="' + C.panelG + '">' + tokenHeaderHtml(b) +
          '<div class="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 border border-[#141414] bg-black px-3 py-2">' +
          '<span class="' + C.label + '">ENGINE_VERDICT</span>' +
          '<span class="text-[13px] font-bold tracking-[0.18em]" style="color:' + sc.verdict[1] + '">' + sc.verdict[0] + ' · ' + sc.total + '/100</span></div>' +
          '<div class="m-4 border border-[#111] bg-black">' +
          scoreRow('DEPLOYER', sc.deployer) + scoreRow('CONTRACT', sc.contract) + scoreRow('LIQUIDITY', sc.liquidity) + scoreRow('MARKET', sc.market) + scoreRow('SOCIAL', sc.social) + '</div>' +
          statGridHtml(b) +
          '<div class="mx-4 mb-4 border border-[#111] bg-black"><div class="' + C.feedHead + '"><span class="' + C.label + '">ENGINE_NOTES</span><span class="' + C.label + '" id="ta-ai-tag">…</span></div><div id="ta-ai"></div></div>' +
          tokenLinksHtml(b) + '</div>';
        wireCopy(result);

        const hist = store.get('room_history', []).filter((h) => h.mint !== mint);
        hist.unshift({ mint, sym: b.sym, score: sc.total, mcap: b.mcap, t: Date.now() });
        store.set('room_history', hist.slice(0, 40));
        renderFeed();

        const aiEl = result.querySelector('#ta-ai'), aiTag = result.querySelector('#ta-ai-tag');
        const heuristics = [
          'LIQ_RATIO: ' + (b.mcap ? ((b.liq / b.mcap) * 100).toFixed(1) + '% of mcap' : 'n/a'),
          'FLOW_24H: ' + b.b24 + ' buys vs ' + b.s24 + ' sells',
          'ORIGIN: ' + (/pump$/.test(b.addr) ? 'pump.fun mint' : 'generic SPL') + ' // DEX: ' + b.dex,
          'AGE: ' + ageStr(b.ageDays) + ' // momentum 1h ' + b.ch1.toFixed(1) + '% / 24h ' + b.ch24.toFixed(1) + '%'
        ].map((l) => '&gt; ' + esc(l)).join('<br>');
        aiEl.innerHTML = '<div class="p-3 font-mono text-[11px] leading-relaxed text-[#b9a0e8]">' + heuristics + '</div>';
        aiTag.textContent = 'AI…';
        const txt = await aiText(
          'You are ROOM, a terse onchain analyst terminal focused on Solana and pump.fun tokens. Output 3-5 short terminal-style lines, each starting with "> ". Uppercase labels. End with "> NFA.". No markdown.',
          'Token data: ' + JSON.stringify({ symbol: b.sym, name: b.name, mint: b.addr, priceUsd: b.price, marketCap: b.mcap, liquidityUsd: b.liq, volume24h: b.vol, change1h: b.ch1, change24h: b.ch24, buys24h: b.b24, sells24h: b.s24, ageDays: +(b.ageDays || 0).toFixed(2), dex: b.dex, scores: sc }) + ' — give your read.',
          400);
        if (txt) aiEl.innerHTML = aiBlock(txt);
        aiTag.textContent = txt ? 'CLAUDE' : 'HEURISTIC';
      }

      async function renderFeed(fresh) {
        const hist = store.get('room_history', []);
        let rows = hist.map((h) => ({ ...h, time: relTime(h.t) }));
        if (fresh) {
          try {
            const trend = await gtTrending();
            const bundles = await dsBundles(trend.map((t) => t.addr).slice(0, 30));
            const seen = new Set(rows.map((r) => r.mint));
            for (const t of trend) {
              if (seen.has(t.addr)) continue;
              const b = bundles.get(t.addr);
              if (!b) continue;
              rows.push({ mint: t.addr, sym: b.sym, score: scoreBundle(b).total, mcap: b.mcap, time: 'live' });
            }
          } catch (e) { /* keep history only */ }
        }
        rows = rows.slice(0, 30);
        if (!rows.length) { feedEl.innerHTML = statusLine('FEED_EMPTY'); return; }
        feedEl.innerHTML = rows.map((r) =>
          '<div data-mint="' + esc(r.mint) + '" class="ta-row grid cursor-pointer grid-cols-12 gap-2 border-b border-[#111] px-3 py-2 text-[11px] last:border-0 hover:bg-[#0a0a0a]">' +
          '<span class="col-span-2 text-[#666]">' + esc(r.time) + '</span>' +
          '<span class="col-span-6 truncate text-[#eee]">' + esc(r.sym) + ' <span class="text-[#555]">' + shortAddr(r.mint) + '</span></span>' +
          '<span class="col-span-2 text-right tabular-nums" style="color:' + scoreColor(r.score) + '">' + r.score + '</span>' +
          '<span class="col-span-2 text-right tabular-nums text-[#888]">' + fmtUsd(r.mcap) + '</span></div>').join('');
        feedEl.querySelectorAll('.ta-row').forEach((rEl) => rEl.addEventListener('click', () => analyze(rEl.dataset.mint)));
        body.querySelector('#ta-count').textContent = String(rows.length);
        body.querySelector('#ta-avg').textContent = String(Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length));
      }

      body.querySelector('#ta-run').addEventListener('click', () => analyze(input.value));
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') analyze(input.value); });
      body.querySelectorAll('.ta-chip').forEach((ch) => ch.addEventListener('click', async () => {
        status.innerHTML = statusLine('RESOLVING ' + ch.dataset.sym + ' …', '#666');
        const b = await dsSearch(ch.dataset.sym).catch(() => null);
        if (b) analyze(b.addr); else status.innerHTML = statusLine('RESOLVE_FAILED', RED);
      }));

      renderFeed(true);
      const qToken = new URLSearchParams(location.search).get('token');
      if (qToken) analyze(qToken);
    }
  }

  /* ---------------- THE_BATTLE ---------------- */
  if (page === 'console-battle.html' || page === 'console-dex-radar.html') { /* dex-radar handled below; battle only here */ }
  if (page === 'console-battle.html') {
    const body = mountModule('battle', 'THE_BATTLE', 'TOKEN_VS_TOKEN',
      'Battling Solana tokens. The engine compares them across core criteria, surfaces what each has going for it (and against), and ends with a concise verdict. No scores. NFA.');
    if (body) {
      body.innerHTML =
        '<div class="' + C.panel + ' p-4 space-y-3">' +
        '<div class="flex flex-col gap-2 sm:flex-row sm:items-center"><span class="' + C.label + ' w-20 shrink-0 text-[#9945ff]">TOKEN_A</span><input id="bt-a" class="' + C.input + '" placeholder="...pump — paste Solana token mint"></div>' +
        '<div class="flex flex-col gap-2 sm:flex-row sm:items-center"><span class="' + C.label + ' w-20 shrink-0" style="color:' + RED + '">TOKEN_B</span><input id="bt-b" class="' + C.input + '" placeholder="...pump — paste Solana token mint"></div>' +
        '<div class="flex flex-wrap items-center justify-between gap-2"><span class="' + C.label + '">THE BATTLE ANALYZES CORE TRADING DATA.</span><button id="bt-run" class="' + C.btnP + '">[ RUN_BATTLE ]</button></div>' +
        '<div id="bt-status"></div></div>' +
        '<div id="bt-result"></div>' +
        '<div class="' + C.panel + '"><div class="' + C.feedHead + '"><span class="text-[11px] tracking-[0.22em] text-[#eee]"><span class="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#9945ff] pulse-green"></span>BATTLE_FEED</span><span class="text-[10px] tracking-[0.22em] text-[#9945ff]">LIVE</span></div>' +
        '<div id="bt-feed">' + statusLine('NO BATTLES YET — run your first matchup.') + '</div>' +
        '<div class="' + C.feedHead + ' border-t"><span class="' + C.label + '">COUNT <span id="bt-count" class="text-[#eee]">0</span></span></div></div>';

      const ia = body.querySelector('#bt-a'), ib = body.querySelector('#bt-b'),
        status = body.querySelector('#bt-status'), result = body.querySelector('#bt-result');

      function renderFeed() {
        const battles = store.get('room_battles', []);
        const feed = body.querySelector('#bt-feed');
        body.querySelector('#bt-count').textContent = String(battles.length);
        if (!battles.length) { feed.innerHTML = statusLine('NO BATTLES YET — run your first matchup.'); return; }
        feed.innerHTML = battles.map((x) =>
          '<div data-a="' + esc(x.a) + '" data-b="' + esc(x.b) + '" class="bt-row grid cursor-pointer grid-cols-12 gap-2 border-b border-[#111] px-3 py-2 text-[11px] last:border-0 hover:bg-[#0a0a0a]">' +
          '<span class="col-span-2 text-[#666]">' + relTime(x.t) + '</span>' +
          '<span class="col-span-7 text-[#eee]">' + esc(x.symA) + ' <span class="text-[#555]">×</span> ' + esc(x.symB) + '</span>' +
          '<span class="col-span-3 text-right text-[10px] tracking-[0.18em]" style="color:' + GREEN + '">' + esc(x.winner) + '</span></div>').join('');
        feed.querySelectorAll('.bt-row').forEach((r) => r.addEventListener('click', () => { ia.value = r.dataset.a; ib.value = r.dataset.b; run(); }));
      }

      async function run() {
        const a = ia.value.trim(), bAddr = ib.value.trim();
        if (!isMint(a) || !isMint(bAddr)) { status.innerHTML = statusLine('PASTE TWO VALID SOLANA MINTS.', RED); return; }
        status.innerHTML = statusLine('FIGHT — fetching both fighters…', '#666');
        result.innerHTML = '';
        const [A, B] = await Promise.all([dsBundle(a).catch(() => null), dsBundle(bAddr).catch(() => null)]);
        if (!A || !B) { status.innerHTML = statusLine('NOT_FOUND — ' + (!A ? 'TOKEN_A' : 'TOKEN_B') + ' has no live Solana pair.', RED); return; }
        status.innerHTML = '';
        const rows = [
          ['MCAP', A.mcap, B.mcap, fmtUsd], ['LIQUIDITY', A.liq, B.liq, fmtUsd], ['VOL_24H', A.vol, B.vol, fmtUsd],
          ['MOMENTUM_1H', A.ch1, B.ch1, (v) => (v > 0 ? '+' : '') + v.toFixed(2) + '%'], ['MOMENTUM_24H', A.ch24, B.ch24, (v) => (v > 0 ? '+' : '') + v.toFixed(2) + '%'],
          ['TXNS_24H', A.b24 + A.s24, B.b24 + B.s24, String], ['AGE', A.ageDays || 0, B.ageDays || 0, ageStr], ['SOCIAL_LINKS', A.socials.length + A.websites.length, B.socials.length + B.websites.length, String]
        ];
        let winsA = 0, winsB = 0;
        const rowHtml = rows.map(([k, va, vb, f]) => {
          const wa = va > vb, wb = vb > va;
          if (wa) winsA++; if (wb) winsB++;
          return '<div class="grid grid-cols-12 gap-2 border-b border-[#111] px-3 py-2 text-[11px] last:border-0">' +
            '<span class="col-span-4 text-right tabular-nums" style="color:' + (wa ? GREEN : '#888') + '">' + f(va) + (wa ? ' ◀' : '') + '</span>' +
            '<span class="col-span-4 text-center text-[#666]">' + k + '</span>' +
            '<span class="col-span-4 tabular-nums" style="color:' + (wb ? GREEN : '#888') + '">' + (wb ? '▶ ' : '') + f(vb) + '</span></div>';
        }).join('');
        const winner = winsA === winsB ? 'DRAW' : (winsA > winsB ? A.sym + '_WINS' : B.sym + '_WINS');
        result.innerHTML =
          '<div class="' + C.panelG + '">' +
          '<div class="grid grid-cols-2 gap-2 p-4">' +
          '<div class="flex items-center gap-2">' + imgTag(A.img, 'h-8 w-8 rounded border border-[#222]') + '<div><div class="text-[13px] font-bold text-[#9945ff]">' + esc(A.sym) + '</div><div class="text-[10px] text-[#666]">' + shortAddr(A.addr) + '</div></div></div>' +
          '<div class="flex items-center justify-end gap-2 text-right"><div><div class="text-[13px] font-bold" style="color:' + RED + '">' + esc(B.sym) + '</div><div class="text-[10px] text-[#666]">' + shortAddr(B.addr) + '</div></div>' + imgTag(B.img, 'h-8 w-8 rounded border border-[#222]') + '</div></div>' +
          '<div class="mx-4 border border-[#111] bg-black">' + rowHtml + '</div>' +
          '<div class="m-4 flex flex-wrap items-center justify-between gap-2 border border-[#141414] bg-black px-3 py-2">' +
          '<span class="' + C.label + '">VERDICT</span><span class="text-[13px] font-bold tracking-[0.18em]" style="color:' + GREEN + '">' + esc(winner) + ' · ' + winsA + '—' + winsB + '</span></div>' +
          '<div class="mx-4 mb-4 border border-[#111] bg-black"><div class="' + C.feedHead + '"><span class="' + C.label + '">COMMENTARY</span><span class="' + C.label + '" id="bt-ai-tag">…</span></div><div id="bt-ai">' + statusLine('thinking…', '#666') + '</div></div></div>';

        const battles = store.get('room_battles', []);
        battles.unshift({ a: A.addr, b: B.addr, symA: A.sym, symB: B.sym, winner, t: Date.now() });
        store.set('room_battles', battles.slice(0, 30));
        renderFeed();

        const aiEl = result.querySelector('#bt-ai'), aiTag = result.querySelector('#bt-ai-tag');
        const txt = await aiText(
          'You are ROOM battle commentator for Solana/pump.fun tokens. 3 short terminal lines starting with "> ": who looks stronger, the key reason, one risk. End "> NFA.". No markdown.',
          'A=' + JSON.stringify({ sym: A.sym, mcap: A.mcap, liq: A.liq, vol24: A.vol, ch1: A.ch1, ch24: A.ch24, tx24: A.b24 + A.s24, ageDays: +(A.ageDays || 0).toFixed(1) }) +
          ' B=' + JSON.stringify({ sym: B.sym, mcap: B.mcap, liq: B.liq, vol24: B.vol, ch1: B.ch1, ch24: B.ch24, tx24: B.b24 + B.s24, ageDays: +(B.ageDays || 0).toFixed(1) }) +
          ' metricWins ' + winsA + '-' + winsB + '.', 300);
        aiEl.innerHTML = txt ? aiBlock(txt)
          : '<div class="p-3 font-mono text-[11px] leading-relaxed text-[#b9a0e8]">&gt; ' + esc(winner === 'DRAW' ? 'Even matchup on core data.' : winner.replace('_WINS', '') + ' leads on ' + (winsA > winsB ? winsA : winsB) + ' of ' + rows.length + ' metrics.') + '<br>&gt; NFA.</div>';
        aiTag.textContent = txt ? 'CLAUDE' : 'HEURISTIC';
      }

      body.querySelector('#bt-run').addEventListener('click', run);
      [ia, ib].forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); }));
      renderFeed();
    }
  }

  /* ---------------- SKEPTIC ---------------- */
  if (page === 'console-skeptic.html') {
    const body = mountModule('skeptic', 'SKEPTIC', 'NARRATIVE_BRIEF',
      'Scenario scan · both sides · no numbers. The Skeptic argues for and against every token to interrupt confirmation bias. It is not a recommendation. Always do your own research.');
    if (body) {
      body.innerHTML =
        '<div class="' + C.panel + ' p-4">' +
        '<div class="' + C.label + '">TOKEN_ADDRESS</div>' +
        '<div class="mt-2 flex flex-col gap-2 sm:flex-row"><input id="sk-input" class="' + C.input + '" placeholder="...pump — paste Solana token mint"><button id="sk-run" class="' + C.btnP + '">[ WRITE BRIEF ]</button></div>' +
        '<div class="mt-2 text-[10px] tracking-[0.18em] text-[#555]">NOT FINANCIAL ADVICE</div>' +
        '<div id="sk-status"></div></div><div id="sk-result"></div>';
      const input = body.querySelector('#sk-input'), status = body.querySelector('#sk-status'), result = body.querySelector('#sk-result');
      async function run() {
        const mint = input.value.trim();
        if (!isMint(mint)) { status.innerHTML = statusLine('INVALID_MINT.', RED); return; }
        status.innerHTML = statusLine('INTERROGATING ' + shortAddr(mint) + ' …', '#666');
        result.innerHTML = '';
        const b = await dsBundle(mint).catch(() => null);
        if (!b) { status.innerHTML = statusLine('NOT_FOUND — no live Solana pair.', RED); return; }
        status.innerHTML = '';
        const sc = scoreBundle(b);
        const bull = [], bear = [];
        if (/pumpswap|raydium/.test(b.dex)) bull.push('Survived the bonding curve — it graduated, which most pump.fun launches never do.');
        else bear.push('Still on the bonding curve — most tokens at this stage never graduate.');
        if (sc.liquidity >= 55) bull.push('Liquidity is real enough to absorb normal exits without cratering the chart.');
        else bear.push('Liquidity is thin relative to its valuation; one decisive seller moves the price.');
        if (b.b24 > b.s24) bull.push('More distinct buys than sells over the last day — demand is doing the talking.');
        else bear.push('Sells outnumber buys over the last day — someone is feeding into strength.');
        if ((b.ageDays || 0) > 14) bull.push('It has lived longer than the typical memecoin news cycle.');
        else bear.push('It is young; the holder base has never been tested by a real drawdown.');
        if (b.socials.length + b.websites.length >= 2) bull.push('There is an actual social footprint to hold accountable.');
        else bear.push('Minimal social presence — conviction here is mostly chart-driven.');
        const sect = (title, items, color) =>
          '<div class="mx-4 mb-4 border border-[#111] bg-black"><div class="' + C.feedHead + '"><span class="text-[10px] tracking-[0.22em]" style="color:' + color + '">' + title + '</span></div>' +
          '<div class="p-3 font-mono text-[11px] leading-relaxed text-[#aaa]">' + items.map((i) => '&gt; ' + esc(i)).join('<br>') + '</div></div>';
        result.innerHTML = '<div class="' + C.panel + '">' + tokenHeaderHtml(b) +
          '<div class="mt-3"></div>' + sect('BULL_CASE', bull.length ? bull : ['Nothing stands out in its favor right now.'], GREEN) +
          sect('BEAR_CASE', bear.length ? bear : ['No obvious red flags on core data.'], RED) +
          '<div class="mx-4 mb-4 border border-[#111] bg-black"><div class="' + C.feedHead + '"><span class="' + C.label + '">SKEPTIC_BRIEF</span><span class="' + C.label + '" id="sk-ai-tag">…</span></div><div id="sk-ai">' + statusLine('writing…', '#666') + '</div></div>' +
          tokenLinksHtml(b) + '</div>';
        wireCopy(result);
        const aiEl = result.querySelector('#sk-ai'), aiTag = result.querySelector('#sk-ai-tag');
        const txt = await aiText(
          'You are THE SKEPTIC inside the ROOM terminal (Solana/pump.fun). Write a narrative brief that argues BOTH sides. Strictly qualitative — NO numbers, NO percentages. Format: 3 lines starting "> FOR:", 3 lines starting "> AGAINST:", then one "> VERDICT:" line that refuses to pick a side and tells the operator what would change their mind. End "> NFA.". No markdown.',
          'Token: ' + b.sym + ' (' + b.name + '), dex ' + b.dex + ', mint ' + b.addr + '. Qualitative context: graduated=' + /pumpswap|raydium/.test(b.dex) + ', liquidityHealth=' + sc.liquidity + '/100, marketActivity=' + sc.market + '/100, social=' + sc.social + '/100, ageDays=' + (b.ageDays || 0).toFixed(1) + ', buyPressure=' + (b.b24 > b.s24) + '.', 500);
        aiEl.innerHTML = txt ? aiBlock(txt) : '<div class="p-3 font-mono text-[11px] text-[#b9a0e8]">&gt; The bull and bear cases above are generated from live trading data.<br>&gt; Decide which story the chart is actually telling. NFA.</div>';
        aiTag.textContent = txt ? 'CLAUDE' : 'HEURISTIC';
      }
      body.querySelector('#sk-run').addEventListener('click', run);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
      const qToken = new URLSearchParams(location.search).get('token');
      if (qToken) { input.value = qToken; run(); }
    }
  }

  /* ---------------- EXIT_DETECTOR ---------------- */
  if (page === 'console-exit-detector.html') {
    const body = mountModule('exit_detector', 'EXIT_DETECTOR', 'PRE-DUMP_PATTERNS',
      'Add Solana tokens to the watchlist. The detector scans live trading data for the patterns that precede a collapse — thin liquidity, sell pressure, distribution spikes, sharp drawdowns — severity-scored and refreshed every 60s.');
    if (body) {
      body.innerHTML =
        '<div class="' + C.panel + ' p-4"><div class="' + C.label + '">TOKEN_MINT</div>' +
        '<div class="mt-2 flex flex-col gap-2 sm:flex-row"><input id="ex-input" class="' + C.input + '" placeholder="paste token mint"><button id="ex-add" class="' + C.btnP + '">[ + ADD_TO_MONITORING ]</button></div>' +
        '<div id="ex-status"></div></div>' +
        '<div class="' + C.panel + '"><div class="' + C.feedHead + '"><span class="text-[11px] tracking-[0.22em] text-[#eee]"><span class="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#ff3355]"></span>[ MONITORING ]</span><span id="ex-upd" class="' + C.label + '"></span></div><div id="ex-list"></div></div>';
      const input = body.querySelector('#ex-input'), status = body.querySelector('#ex-status'), list = body.querySelector('#ex-list');
      const getMon = () => store.get('room_monitor', []);
      async function renderList() {
        const mon = getMon();
        if (!mon.length) { list.innerHTML = statusLine('NO TOKENS BEING MONITORED — add a Solana token mint above to begin detection.'); return; }
        list.innerHTML = statusLine('SCANNING ' + mon.length + ' TOKEN(S)…', '#666');
        const bundles = await dsBundles(mon).catch(() => new Map());
        list.innerHTML = mon.map((mint) => {
          const b = bundles.get(mint);
          if (!b) return '<div class="border-b border-[#111] px-3 py-3 text-[11px] text-[#666] last:border-0">' + shortAddr(mint) + ' — no live pair found <button data-mint="' + esc(mint) + '" class="ex-del ml-2 border border-[#222] px-2 py-0.5 text-[9px] tracking-[0.18em] text-[#888] hover:border-[#444]">REMOVE</button></div>';
          const flags = exitFlags(b);
          return '<div class="border-b border-[#111] p-3 last:border-0">' +
            '<div class="flex flex-wrap items-center gap-2">' + imgTag(b.img, 'h-6 w-6 rounded border border-[#222]') +
            '<span class="text-[12px] font-bold text-[#eee]">' + esc(b.sym) + '</span>' +
            '<span class="text-[10px] text-[#555]">' + shortAddr(b.addr) + '</span>' +
            '<span class="ml-auto text-[11px] tabular-nums text-[#ccc]">' + fmtPrice(b.price) + '</span>' + pctHtml(b.ch24) +
            '<button data-mint="' + esc(mint) + '" class="ex-del border border-[#222] px-2 py-0.5 text-[9px] tracking-[0.18em] text-[#888] hover:border-[#444]">REMOVE</button></div>' +
            '<div class="mt-2 flex flex-wrap items-center gap-2">' +
            (flags.length ? flags.map(([f, sev]) => '<span class="text-[11px]" style="color:' + RED + '">⚠ ' + f + '</span>' + sevChip(sev)).join('')
              : '<span class="text-[11px]" style="color:' + GREEN + '">● NO_EXIT_PATTERNS_DETECTED</span>') +
            '<a class="ml-auto text-[9px] tracking-[0.18em] text-[#666] hover:text-[#ccc]" href="console-token-analysis.html?token=' + esc(mint) + '">[ ANALYZE ]</a></div></div>';
        }).join('');
        list.querySelectorAll('.ex-del').forEach((d) => d.addEventListener('click', () => {
          store.set('room_monitor', getMon().filter((m) => m !== d.dataset.mint)); renderList();
        }));
        body.querySelector('#ex-upd').textContent = 'UPDATED ' + new Date().toLocaleTimeString();
      }
      body.querySelector('#ex-add').addEventListener('click', () => {
        const mint = input.value.trim();
        if (!isMint(mint)) { status.innerHTML = statusLine('INVALID_MINT.', RED); return; }
        status.innerHTML = ''; input.value = '';
        const mon = getMon();
        if (!mon.includes(mint)) { mon.unshift(mint); store.set('room_monitor', mon.slice(0, 15)); }
        renderList();
      });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') body.querySelector('#ex-add').click(); });
      const qToken = new URLSearchParams(location.search).get('token');
      if (qToken && isMint(qToken)) { const mon = getMon(); if (!mon.includes(qToken)) { mon.unshift(qToken); store.set('room_monitor', mon); } }
      renderList();
      setInterval(renderList, 60000);
    }
  }

  /* ---------------- DEX_RADAR ---------------- */
  if (page === 'console-dex-radar.html') {
    const body = mountModule('dex_radar', 'DEX_RADAR', 'FRESH_SOLANA_LAUNCHES',
      'Live feed of newly created Solana pools — pump.fun launches and graduates surface the moment liquidity goes live, before they trend. Refreshed every 60s.');
    if (body) {
      body.innerHTML =
        '<div class="' + C.panel + '"><div class="' + C.feedHead + '"><span class="text-[11px] tracking-[0.22em] text-[#eee]"><span class="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#9945ff] pulse-green"></span>NEW_POOLS</span>' +
        '<span class="flex items-center gap-3"><span id="dr-upd" class="' + C.label + '"></span><button id="dr-refresh" class="' + C.btnG + '">[ REFRESH ]</button></span></div>' +
        '<div class="' + C.row + ' grid-cols-12 text-[#666]" style="font-size:10px;letter-spacing:.18em"><span class="col-span-3">TOKEN</span><span class="col-span-2">DEX</span><span class="col-span-1 text-right">AGE</span><span class="col-span-2 text-right">LIQ</span><span class="col-span-2 text-right">VOL_24H</span><span class="col-span-2 text-right">ACTION</span></div>' +
        '<div id="dr-list">' + statusLine('SCANNING NEW POOLS…') + '</div></div>';
      const list = body.querySelector('#dr-list');
      async function load() {
        try {
          let pools = await gtNewPools();
          const pump = pools.filter((t) => /pump/.test(t.dex)), rest = pools.filter((t) => !/pump/.test(t.dex));
          pools = pump.concat(rest).slice(0, 30);
          if (!pools.length) { list.innerHTML = statusLine('NO FRESH POOLS RIGHT NOW.'); return; }
          list.innerHTML = pools.map((t) =>
            '<div class="grid grid-cols-12 items-center gap-2 border-b border-[#111] px-3 py-2 text-[11px] last:border-0 hover:bg-[#0a0a0a]">' +
            '<span class="col-span-3 flex min-w-0 items-center gap-2">' + imgTag(t.img, 'h-5 w-5 rounded border border-[#222]') + '<span class="truncate font-bold text-[#eee]">' + esc(t.sym) + '</span><span class="hidden truncate text-[#555] sm:inline">' + shortAddr(t.addr) + '</span></span>' +
            '<span class="col-span-2 truncate text-[#9945ff]">' + esc(t.dex) + '</span>' +
            '<span class="col-span-1 text-right tabular-nums text-[#888]">' + ageStr(t.ageDays) + '</span>' +
            '<span class="col-span-2 text-right tabular-nums text-[#ccc]">' + fmtUsd(t.liq) + '</span>' +
            '<span class="col-span-2 text-right tabular-nums text-[#ccc]">' + fmtUsd(t.vol) + '</span>' +
            '<span class="col-span-2 flex justify-end gap-1"><a href="console-token-analysis.html?token=' + esc(t.addr) + '" class="border border-[#2e1a4a] bg-[#150a26] px-2 py-0.5 text-[9px] tracking-[0.18em] text-[#9945ff]">[ANALYZE]</a>' +
            '<a target="_blank" rel="noopener noreferrer" href="https://dexscreener.com/solana/' + esc(t.addr) + '" class="hidden border border-[#222] px-2 py-0.5 text-[9px] tracking-[0.18em] text-[#ccc] hover:border-[#444] md:inline">[DEX]</a></span></div>').join('');
          body.querySelector('#dr-upd').textContent = 'UPDATED ' + new Date().toLocaleTimeString();
        } catch (e) { list.innerHTML = statusLine('FEED_OFFLINE — retrying in 60s…', RED); }
      }
      body.querySelector('#dr-refresh').addEventListener('click', load);
      load();
      setInterval(load, 60000);
    }
  }

  /* ---------------- PULSE_CHECK ---------------- */
  if (page === 'console-pulse.html') {
    const body = mountModule('pulse_check', 'PULSE_ENGINE', 'ORGANIC_VS_PAID',
      'Organic attention vs paid promotion on Solana. ORGANIC comes from live trending rank, PAID from DexScreener boosts. Convergence of both is the signal no single dashboard shows you.');
    if (body) {
      body.innerHTML =
        '<div class="flex flex-wrap items-center gap-2"><button id="pu-refresh" class="' + C.btnP + '">[ REFRESH FEED ]</button><span id="pu-upd" class="' + C.label + '"></span></div>' +
        '<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">' +
        ['FEED', 'SOLANA_BOOSTED', 'GLOBAL_BOOSTS', 'CONVERGENCE'].map((k) => '<div class="' + C.panel + ' p-3"><div class="' + C.label + '">' + k + '</div><div id="pu-' + k + '" class="mt-1 text-[13px] tabular-nums text-[#9945ff]">—</div></div>').join('') + '</div>' +
        '<div class="' + C.panel + '"><div class="' + C.row + ' grid-cols-12 text-[#666]" style="font-size:10px;letter-spacing:.18em"><span class="col-span-3">SYMBOL</span><span class="col-span-1 text-right">ORGANIC</span><span class="col-span-1 text-right">PAID</span><span class="col-span-1 text-right">COMBINED</span><span class="col-span-2 text-center">FLAG</span><span class="col-span-2 text-right">LIQUIDITY</span><span class="col-span-2 text-right">ACTION</span></div>' +
        '<div id="pu-list">' + statusLine('READING THE PULSE…') + '</div></div>';
      const list = body.querySelector('#pu-list');
      async function load() {
        try {
          const [trend, boosts] = await Promise.all([gtTrending(), dsBoosts()]);
          const boostMap = new Map();
          boosts.forEach((b) => boostMap.set(b.tokenAddress, (boostMap.get(b.tokenAddress) || 0) + (+b.totalAmount || +b.amount || 0)));
          const rows = new Map();
          trend.forEach((t, i) => rows.set(t.addr, { ...t, rank: i + 1, organic: clamp(Math.round(95 - i * 3.2), 5, 95), paid: 0 }));
          const boostOnly = [...boostMap.keys()].filter((a) => !rows.has(a)).slice(0, 10);
          let extra = new Map();
          if (boostOnly.length) extra = await dsBundles(boostOnly).catch(() => new Map());
          boostOnly.forEach((a) => {
            const b = extra.get(a);
            rows.set(a, { addr: a, sym: b ? b.sym : 'UNKNOWN', img: b ? b.img : null, liq: b ? b.liq : 0, rank: 0, organic: 0, paid: 0 });
          });
          rows.forEach((r) => { r.paid = clamp(Math.round(Math.min(60, (boostMap.get(r.addr) || 0))), 0, 95); r.combined = clamp(Math.round(r.organic + r.paid / 2), 0, 100); });
          const arr = [...rows.values()].sort((a, b) => b.combined - a.combined).slice(0, 25);
          const conv = arr.filter((r) => r.organic >= 40 && r.paid > 0).length;
          const flag = (r) => r.organic >= 60 && !r.paid ? ['ORGANIC', GREEN] : r.paid > 0 && r.organic < 40 ? ['PAID', RED] : r.paid > 0 && r.organic >= 40 ? ['CONVERGED', AMBER] : ['NEUTRAL', '#888'];
          list.innerHTML = arr.map((r) => {
            const [fl, color] = flag(r);
            return '<div class="grid grid-cols-12 items-center gap-2 border-b border-[#111] px-3 py-2 text-[11px] last:border-0 hover:bg-[#0a0a0a]">' +
              '<span class="col-span-3 flex min-w-0 items-center gap-2">' + imgTag(r.img, 'h-5 w-5 rounded border border-[#222]') + '<span class="truncate font-bold text-[#eee]">' + esc(r.sym) + '</span></span>' +
              '<span class="col-span-1 text-right tabular-nums" style="color:' + (r.organic >= 60 ? GREEN : '#ccc') + '">' + r.organic + '</span>' +
              '<span class="col-span-1 text-right tabular-nums" style="color:' + (r.paid > 0 ? AMBER : '#555') + '">' + (r.paid || '0') + '</span>' +
              '<span class="col-span-1 text-right tabular-nums text-[#eee]">' + r.combined + '</span>' +
              '<span class="col-span-2 text-center"><span class="text-[9px] tracking-[0.18em]" style="color:' + color + '">' + fl + '</span></span>' +
              '<span class="col-span-2 text-right tabular-nums text-[#ccc]">' + fmtUsd(r.liq) + '</span>' +
              '<span class="col-span-2 flex justify-end"><a href="console-token-analysis.html?token=' + esc(r.addr) + '" class="border border-[#2e1a4a] bg-[#150a26] px-2 py-0.5 text-[9px] tracking-[0.18em] text-[#9945ff]">[ PULSE CHECK ]</a></span></div>';
          }).join('');
          body.querySelector('#pu-FEED').textContent = String(arr.length);
          body.querySelector('#pu-SOLANA_BOOSTED').textContent = String(boostMap.size);
          body.querySelector('#pu-GLOBAL_BOOSTS').textContent = String(boosts.length);
          body.querySelector('#pu-CONVERGENCE').textContent = String(conv);
          body.querySelector('#pu-upd').textContent = 'UPDATED ' + new Date().toLocaleTimeString();
        } catch (e) { list.innerHTML = statusLine('FEED_OFFLINE — retrying in 60s…', RED); }
      }
      body.querySelector('#pu-refresh').addEventListener('click', load);
      load();
      setInterval(load, 60000);
    }
  }

  /* ---------------- SUPPORT page: langsung buka popup ---------------- */
  if (page === 'console-support.html') {
    // buang modal statis bawaan snapshot (tombol mati), lalu buka popup fungsional
    document.querySelectorAll('[role=dialog]').forEach((d) => d.remove());
    openSupportModal();
  }
})();
