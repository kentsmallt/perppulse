# PerpPulse - Cross-Exchange Perpetual Futures Funding Rate Arbitrage & Basis Scanner

**PerpPulse is a free, open-source live scanner for perpetual futures funding-rate arbitrage. It compares funding rates, mark prices and entry basis across 6 perp venues and ranks delta-neutral carry pairs by net APR after real round-trip maker/taker fees.**

**Live web app: https://kentsmallt.github.io/perppulse/**

Venues covered: **Backpack**, **Hyperliquid**, **dYdX v4**, **Gate.io**, **Bitget**, and **KuCoin**.

## Features
- **Hybrid Live Data Engine**: Automated 30-minute 6-exchange snapshots via GitHub Actions (`public/data/snapshot.json`) combined with direct browser-side live refreshes for CORS-enabled venues (Hyperliquid & dYdX v4).
- **Real Net-of-Fees Carry Math**: Normalizes 1h/4h/8h funding intervals, deducts round-trip Taker/Maker fees, applies conservative entry-basis adjustment, and calculates exact Break-Even Hours and Est. Net USD.
- **Backpack Execution Edge**: Highlighted Backpack cross-venue carry opportunities with unified USDC cross-margin ([Trade on Backpack](https://backpack.exchange/join/m)).
- **1-Click 1200x675 PNG Alpha Cards**: Pure client-side HTML5 Canvas export ready for X and Binance Square.
- **Bilingual UI**: Instant EN / Traditional Chinese toggle.

## How the net carry is estimated

1. Each venue quotes funding on its own interval (1h, 4h or 8h). Rates are normalized to a common hourly rate before comparison.
2. For every asset listed on at least two venues, the scanner pairs the venue where you would receive funding on the short leg against the venue where funding is cheapest (or paid to you) on the long leg.
3. Round-trip maker/taker fees for both legs and the entry basis (difference between the two venues' mark prices) are subtracted.
4. Remaining pairs are ranked by estimated net APR, with break-even hours showing how long the position must be held for funding income to cover costs.

Funding rates change every interval, and a high displayed APR can disappear quickly or be impossible to fill at size. Treat the ranking as a research screen, not a trade signal.

## Local Development
```bash
npm run snapshot   # Refresh public/data/snapshot.json from all 6 exchanges
npm start          # Start local server on http://localhost:3000
```

## Related Quant Tools

- **[MTF Regime-Adaptive MACD + ADX Quant Suite](https://nutty230.gumroad.com/l/mtf-regime-macd-adx-quant-suite)** - 7-timeframe (2H/4H/8H/12H/D/3D/W) regime-adaptive MACD + ADX system: TradingView Pine Script v6 HUD + strategy, Python scanner, zero-lookahead backtester and flip alerts. Free lite version: [adaptive-macd-adx-mtf](https://github.com/kentsmallt/adaptive-macd-adx-mtf).
- **[Polymarket Edge Kit v1.0](https://nutty230.gumroad.com/l/polymarket-edge-kit)** - Polymarket NegRisk arbitrage scanner, volume-spike / odds-shock monitor, fractional Kelly sizer and AI agent skill. Free lite version: [polymarket-edge-scanner-lite](https://github.com/kentsmallt/polymarket-edge-scanner-lite).

## Disclaimer

For research and educational purposes only. Not financial advice. Perpetual futures involve leverage and liquidation risk.

## More Zero-Dependency DevSecOps & AI Kits

Browse the full collection on the **[DevSecOps & AI Agent Kits hub](https://kentsmallt.github.io/devsecops-kits/)** or in the [Gumroad store](https://nutty230.gumroad.com):

- [AgentCost Guard Kit](https://nutty230.gumroad.com/l/agentcost-guard-kit) - audit always-loaded AI agent instruction files and their per-turn token cost (free lite: [agentcost-guard-lite](https://github.com/kentsmallt/agentcost-guard-lite))
- [MCP Guard Kit](https://nutty230.gumroad.com/l/mcp-guard-kit) - security scanner for MCP configs and tool manifests (free lite: [mcp-guard-lite](https://github.com/kentsmallt/mcp-guard-lite))
- [RulesGuard Kit](https://nutty230.gumroad.com/l/rulesguard-kit) - AI coding rules linter with CI regression gates (free lite: [rulesguard-lite](https://github.com/kentsmallt/rulesguard-lite))
- [MTF Regime-Adaptive MACD + ADX Quant Suite](https://nutty230.gumroad.com/l/mtf-regime-macd-adx-quant-suite) - multi-timeframe regime scanner with backtester (free lite: [adaptive-macd-adx-mtf](https://github.com/kentsmallt/adaptive-macd-adx-mtf))
- [Polymarket Edge Kit](https://nutty230.gumroad.com/l/polymarket-edge-kit) - Polymarket spread, order-book and NegRisk parity tools
