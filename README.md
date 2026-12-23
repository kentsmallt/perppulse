# PerpPulse — Cross-Exchange Perp Funding Arbitrage & Basis Scanner

Live Web App: **https://kentsmallt.github.io/perppulse/**

PerpPulse scans live perpetual futures funding rates, mark prices, and entry basis across **6 major perp venues** — **Backpack**, **Hyperliquid**, **dYdX v4**, **Gate.io**, **Bitget**, and **KuCoin** — and ranks delta-neutral carry pairs by **Net APR after real round-trip maker/taker fees**.

## Features
- **Hybrid Live Data Engine**: Automated 30-minute 6-exchange snapshots via GitHub Actions (`public/data/snapshot.json`) combined with direct browser-side live refreshes for CORS-enabled venues (Hyperliquid & dYdX v4).
- **Real Net-of-Fees Carry Math**: Normalizes 1h/4h/8h funding intervals, deducts round-trip Taker/Maker fees, applies conservative entry-basis adjustment, and calculates exact Break-Even Hours and Est. Net USD.
- **Backpack Execution Edge**: Highlighted Backpack cross-venue carry opportunities with unified USDC cross-margin ([Trade on Backpack](https://backpack.exchange/join/m)).
- **1-Click 1200×675 PNG Alpha Cards**: Pure client-side HTML5 Canvas export ready for X and Binance Square.
- **Bilingual UI**: Instant EN / 繁中 toggle.

## Local Development
```bash
npm run snapshot   # Refresh public/data/snapshot.json from all 6 exchanges
npm start          # Start local server on http://localhost:3000
```
