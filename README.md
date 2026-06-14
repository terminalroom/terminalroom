<!-- ===================== BANNER ===================== -->
<p align="center">
  <img src="assets/banner.png" alt="ROOM — Solana Intelligence Terminal" width="100%">
</p>

<h1 align="center">ROOM</h1>
<p align="center"><b>Token-gated onchain intelligence terminal for Solana & pump.fun.</b><br>
<i>See the dump before it sees you.</i></p>

<p align="center">
  <img src="https://img.shields.io/badge/network-Solana-9945FF?style=flat-square" alt="Solana">
  <img src="https://img.shields.io/badge/launchpad-pump.fun-00ff85?style=flat-square" alt="pump.fun">
  <img src="https://img.shields.io/badge/token-%24TROM-00ff85?style=flat-square" alt="$TROM">
  <img src="https://img.shields.io/badge/launch-Jun%2017%20·%207PM%20UTC-9945FF?style=flat-square" alt="Launch">
  <img src="https://img.shields.io/badge/status-pre--launch-ffb800?style=flat-square" alt="Status">
</p>

> **Banner setup:** the banner above is `assets/banner.png` (1280×400). Swap that file to change it — no markup edits needed. For a GitHub **profile/repo social preview**, go to **Settings → General → Social preview** and upload `assets/og-image.png` (1200×630).

---

## What is ROOM?

ROOM turns raw Solana market data into fast, transparent reads. Paste a pump.fun mint and get a 0–100 score, spot exit-liquidity patterns before a dump, battle two tokens head-to-head, and watch organic vs paid attention — all live, all explainable. Access is gated by holding **$TROM**.

## Features

- **Hub** — live trending pump.fun coins (3 tabs), sort, copy CA, one-click analyze.
- **Token Analysis** — 0–100 score (deployer · contract · liquidity · market · social) + verdict + AI/heuristic notes. Click any feed row to auto-analyze.
- **DEX Radar** — fresh Solana/pump.fun pools the moment they go live.
- **Battle** — two mints compared across core metrics → verdict + AI commentary.
- **Skeptic** — bull vs bear narrative brief to fight confirmation bias.
- **Exit Detector** — watchlist with pre-dump flags + severity, auto-refresh.
- **Pulse** — organic (trending) vs paid (boosts) attention + convergence.
- **Phantom** wallet connect + token-gated UX.

## Tech

- Static **HTML + Tailwind (compiled) + vanilla JS** — no build step.
- Live data (no API key): **GeckoTerminal** + **DexScreener**.
- Optional **AI commentary**: `api.php` → Anthropic Claude (key server-side in `config.php`); heuristic fallback when offline.
- Theme: duotone neon green `#00ff85` × Solana purple `#9945ff`, JetBrains Mono.

## Project structure

```
ROOM/
├── index.html                 # landing (hero, token section, buy)
├── docs.html  tokenomics.html  terminal.html
├── console.html               # terminal hub
├── console-*.html             # modules (token-analysis, battle, skeptic,
│                              #   exit-detector, dex-radar, pulse, support)
├── api.php  config.php        # Anthropic AI proxy (key stays server-side)
└── assets/
    ├── room.js                # terminal engine (all modules)
    ├── hero-feed.js           # landing live intel feed
    ├── styles.css theme.css   # base + neon×purple skin (theme-purple.css = purple variant)
    ├── config.js              # frontend config (AI endpoint, optional keys)
    ├── logo-mark.png favicon.png pumpfun.png
    └── banner.png og-image.png
```

## Run locally

Live data needs HTTP (not `file://`):

```bash
cd ROOM
python3 -m http.server 8642
# open http://127.0.0.1:8642/index.html
```

> AI commentary needs PHP, so it only runs once deployed (or under a PHP-capable local server). Without it, modules use the built-in heuristic fallback.

## Configuration

- **`assets/config.js`** — the one place to set the token at launch: `CA` (contract address) and `BUY_URL`. Leave them empty and the site shows `COMING SOON` + links to `https://pump.fun`; fill `CA` and every CA field + Buy button across the whole site updates automatically (Buy auto-points to `https://pump.fun/coin/<CA>`).
- **`config.php`** — set `$ANTHROPIC_API_KEY` to enable AI notes/commentary (never exposed to the browser).

## Deploy

Upload the whole `ROOM/` folder to any static/PHP host (e.g. Hostinger). Then:

1. Put your Anthropic key in `config.php`.
2. Replace the OG URL placeholder (`https://roomonsol.xyz`) in each page's `<head>` with your real domain.
3. At launch, just set `CA` in `assets/config.js` — the whole site (CA + every Buy button) updates automatically.

## Token — $TROM

| | |
|---|---|
| Ticker | **$TROM** |
| Network | Solana |
| Launchpad | pump.fun (fair launch) |
| Launch | **Jun 17 — 7 PM UTC** |
| Supply | 1,000,000,000 · Dev 5% · Tax 0% |
| Access | Hold 1,000,000 $TROM |
| CA | **COMING SOON** |

## Links

- X: https://x.com/terminalroom
- Telegram: https://t.me/TRoommonitor
- GitHub: https://github.com/terminalroom/terminalroom

## Disclaimer

ROOM is an information tool, **not financial advice**. Onchain trading is high-risk. Always do your own research.
