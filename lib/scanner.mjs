// PerpPulse Live Multi-Exchange Perp Funding & Basis Scanner
// Zero paid APIs. Uses public read-only market endpoints from 6 perp venues.

export const VENUES = {
  backpack: {
    id: "backpack",
    name: "Backpack",
    short: "BP",
    color: "#e33e3f",
    takerFee: 0.0005, // 5 bps
    makerFee: 0.0002, // 2 bps
    tradeUrl: (sym) => "https://backpack.exchange/join/m",
    isPartner: true,
  },
  hyperliquid: {
    id: "hyperliquid",
    name: "Hyperliquid",
    short: "HL",
    color: "#50e3c2",
    takerFee: 0.00035, // 3.5 bps
    makerFee: 0.0001,  // 1 bps
    tradeUrl: (sym) => `https://app.hyperliquid.xyz/trade/${encodeURIComponent(sym)}`,
    isPartner: false,
  },
  dydx: {
    id: "dydx",
    name: "dYdX v4",
    short: "dYdX",
    color: "#6966ff",
    takerFee: 0.0005,
    makerFee: 0.0001,
    tradeUrl: (sym) => `https://dydx.trade/trade/${encodeURIComponent(sym)}-USD`,
    isPartner: false,
  },
  gate: {
    id: "gate",
    name: "Gate.io",
    short: "Gate",
    color: "#2354e6",
    takerFee: 0.0005,
    makerFee: 0.0002,
    tradeUrl: (sym) => `https://www.gate.io/futures/USDT/${encodeURIComponent(sym)}_USDT`,
    isPartner: false,
  },
  bitget: {
    id: "bitget",
    name: "Bitget",
    short: "BG",
    color: "#00d2ff",
    takerFee: 0.0006,
    makerFee: 0.0002,
    tradeUrl: (sym) => `https://www.bitget.com/futures/usdt/${encodeURIComponent(sym)}USDT`,
    isPartner: false,
  },
  kucoin: {
    id: "kucoin",
    name: "KuCoin",
    short: "KC",
    color: "#24ae8f",
    takerFee: 0.0006,
    makerFee: 0.0002,
    tradeUrl: (sym) => `https://www.kucoin.com/futures/trade/${encodeURIComponent(sym === "BTC" ? "XBT" : sym)}USDTM`,
    isPartner: false,
  },
};

function normSymbol(raw) {
  if (!raw) return null;
  let s = String(raw).toUpperCase().trim();
  // Strip common perp suffixes
  s = s.replace(/_USDC_PERP$/, "")
       .replace(/_USDT_PERP$/, "")
       .replace(/_PERP$/, "")
       .replace(/-USD$/, "")
       .replace(/_USDT$/, "")
       .replace(/USDTM$/, "")
       .replace(/USDT$/, "");
  if (s === "XBT") s = "BTC";
  // Exclude obvious delivery/dated contracts or weird indices
  if (!/^[A-Z0-9]{1,12}$/.test(s)) return null;
  return s;
}

async function fetchJson(url, opts = {}) {
  const t0 = Date.now();
  const res = await fetch(url, {
    ...opts,
    headers: {
      "User-Agent": "PerpPulse/1.0",
      ...(opts.headers || {}),
    },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return { data, latencyMs: Date.now() - t0 };
}

async function fetchBackpack() {
  const t0 = Date.now();
  const [marksRes, tickersRes] = await Promise.all([
    fetchJson("https://api.backpack.exchange/api/v1/markPrices"),
    fetchJson("https://api.backpack.exchange/api/v1/tickers"),
  ]);
  const tickerMap = new Map();
  for (const t of tickersRes.data || []) {
    tickerMap.set(t.symbol, t);
  }
  const markets = [];
  for (const m of marksRes.data || []) {
    if (!m.symbol || !m.symbol.endsWith("_PERP")) continue;
    const sym = normSymbol(m.symbol);
    const rate1h = Number(m.fundingRate);
    const mark = Number(m.markPrice);
    const index = Number(m.indexPrice || m.markPrice);
    if (!sym || !Number.isFinite(rate1h) || !Number.isFinite(mark) || mark <= 0) continue;
    const tk = tickerMap.get(m.symbol);
    const vol24h = Number(tk?.quoteVolume || 0);
    markets.push({
      venue: "backpack",
      rawSymbol: m.symbol,
      symbol: sym,
      rate1h,
      rate8h: rate1h * 8,
      intervalHours: 1,
      markPrice: mark,
      indexPrice: index,
      vol24hUsd: Number.isFinite(vol24h) ? vol24h : 0,
      oiUsd: null,
      takerFee: VENUES.backpack.takerFee,
      makerFee: VENUES.backpack.makerFee,
    });
  }
  return { venue: "backpack", markets, latencyMs: Date.now() - t0 };
}

async function fetchHyperliquid() {
  const { data, latencyMs } = await fetchJson("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs" }),
  });
  const universe = data?.[0]?.universe || [];
  const ctxs = data?.[1] || [];
  const markets = [];
  for (let i = 0; i < universe.length; i++) {
    const u = universe[i];
    const c = ctxs[i];
    if (!u || !c || u.isDelisted) continue;
    const sym = normSymbol(u.name);
    const rate1h = Number(c.funding);
    const mark = Number(c.markPx);
    const index = Number(c.oraclePx || c.markPx);
    const vol24h = Number(c.dayNtlVlm || 0);
    const oi = Number(c.openInterest || 0) * index;
    if (!sym || !Number.isFinite(rate1h) || !Number.isFinite(mark) || mark <= 0) continue;
    markets.push({
      venue: "hyperliquid",
      rawSymbol: u.name,
      symbol: sym,
      rate1h,
      rate8h: rate1h * 8,
      intervalHours: 1,
      markPrice: mark,
      indexPrice: index,
      vol24hUsd: Number.isFinite(vol24h) ? vol24h : 0,
      oiUsd: Number.isFinite(oi) ? oi : null,
      takerFee: VENUES.hyperliquid.takerFee,
      makerFee: VENUES.hyperliquid.makerFee,
    });
  }
  return { venue: "hyperliquid", markets, latencyMs };
}

async function fetchDydx() {
  const { data, latencyMs } = await fetchJson("https://indexer.dydx.trade/v4/perpetualMarkets");
  const obj = data?.markets || {};
  const markets = [];
  for (const m of Object.values(obj)) {
    if (m.status !== "ACTIVE") continue;
    const sym = normSymbol(m.ticker);
    const rate1h = Number(m.nextFundingRate);
    const mark = Number(m.oraclePrice);
    const vol24h = Number(m.volume24H || 0);
    const oi = Number(m.openInterest || 0) * mark;
    if (!sym || !Number.isFinite(rate1h) || !Number.isFinite(mark) || mark <= 0) continue;
    markets.push({
      venue: "dydx",
      rawSymbol: m.ticker,
      symbol: sym,
      rate1h,
      rate8h: rate1h * 8,
      intervalHours: 1,
      markPrice: mark,
      indexPrice: mark,
      vol24hUsd: Number.isFinite(vol24h) ? vol24h : 0,
      oiUsd: Number.isFinite(oi) ? oi : null,
      takerFee: VENUES.dydx.takerFee,
      makerFee: VENUES.dydx.makerFee,
    });
  }
  return { venue: "dydx", markets, latencyMs };
}

async function fetchGate() {
  const { data, latencyMs } = await fetchJson("https://api.gateio.ws/api/v4/futures/usdt/contracts");
  const markets = [];
  for (const c of data || []) {
    if (c.in_delisting || c.status !== "trading") continue;
    const sym = normSymbol(c.name);
    const rawRate = Number(c.funding_rate);
    const intervalSec = Number(c.funding_interval || 28800);
    const intervalHours = intervalSec > 0 ? intervalSec / 3600 : 8;
    const rate1h = rawRate / intervalHours;
    const mark = Number(c.mark_price);
    const index = Number(c.index_price || c.mark_price);
    const mult = Number(c.quanto_multiplier || 1);
    const oi = Number(c.position_size || 0) * mult * mark;
    // Gate contracts endpoint doesn't return 24h USD vol directly; estimate liquidity floor from OI
    const volProxy = Number.isFinite(oi) ? oi * 1.5 : 0;
    if (!sym || !Number.isFinite(rate1h) || !Number.isFinite(mark) || mark <= 0) continue;
    const takerFee = Number.isFinite(Number(c.taker_fee_rate)) && Number(c.taker_fee_rate) > 0
      ? Number(c.taker_fee_rate) : VENUES.gate.takerFee;
    const makerFee = Number.isFinite(Number(c.maker_fee_rate))
      ? Math.max(0, Number(c.maker_fee_rate)) : VENUES.gate.makerFee;
    markets.push({
      venue: "gate",
      rawSymbol: c.name,
      symbol: sym,
      rate1h,
      rate8h: rate1h * 8,
      intervalHours,
      markPrice: mark,
      indexPrice: index,
      vol24hUsd: volProxy,
      oiUsd: Number.isFinite(oi) ? oi : null,
      takerFee,
      makerFee,
    });
  }
  return { venue: "gate", markets, latencyMs };
}

async function fetchBitget() {
  const { data, latencyMs } = await fetchJson("https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES");
  const markets = [];
  for (const t of data?.data || []) {
    const sym = normSymbol(t.symbol);
    const rate8h = Number(t.fundingRate);
    const mark = Number(t.markPrice || t.lastPr);
    const index = Number(t.indexPrice || mark);
    const vol24h = Number(t.usdtVolume || t.quoteVolume || 0);
    const oi = Number(t.holdingAmount || 0) * mark;
    if (!sym || !Number.isFinite(rate8h) || !Number.isFinite(mark) || mark <= 0) continue;
    markets.push({
      venue: "bitget",
      rawSymbol: t.symbol,
      symbol: sym,
      rate1h: rate8h / 8,
      rate8h,
      intervalHours: 8,
      markPrice: mark,
      indexPrice: index,
      vol24hUsd: Number.isFinite(vol24h) ? vol24h : 0,
      oiUsd: Number.isFinite(oi) ? oi : null,
      takerFee: VENUES.bitget.takerFee,
      makerFee: VENUES.bitget.makerFee,
    });
  }
  return { venue: "bitget", markets, latencyMs };
}

async function fetchKucoin() {
  const { data, latencyMs } = await fetchJson("https://api-futures.kucoin.com/api/v1/contracts/active");
  const markets = [];
  for (const c of data?.data || []) {
    if (c.status !== "Open" || c.quoteCurrency !== "USDT") continue;
    const sym = normSymbol(c.baseCurrency || c.symbol);
    const rawRate = Number(c.fundingFeeRate);
    const granMs = Number(c.fundingRateGranularity || 28800000);
    const intervalHours = granMs > 0 ? granMs / 3600000 : 8;
    const rate1h = rawRate / intervalHours;
    const mark = Number(c.markPrice || c.lastTradePrice);
    const index = Number(c.indexPrice || mark);
    const vol24h = Number(c.turnoverOf24h || 0);
    const oi = Number(c.openInterest || 0) * Number(c.multiplier || 1) * mark;
    if (!sym || !Number.isFinite(rate1h) || !Number.isFinite(mark) || mark <= 0) continue;
    markets.push({
      venue: "kucoin",
      rawSymbol: c.symbol,
      symbol: sym,
      rate1h,
      rate8h: rate1h * 8,
      intervalHours,
      markPrice: mark,
      indexPrice: index,
      vol24hUsd: Number.isFinite(vol24h) ? vol24h : 0,
      oiUsd: Number.isFinite(oi) ? oi : null,
      takerFee: Number.isFinite(Number(c.takerFeeRate)) ? Number(c.takerFeeRate) : VENUES.kucoin.takerFee,
      makerFee: Number.isFinite(Number(c.makerFeeRate)) ? Number(c.makerFeeRate) : VENUES.kucoin.makerFee,
    });
  }
  return { venue: "kucoin", markets, latencyMs };
}

let cache = { ts: 0, payload: null };
const CACHE_TTL_MS = 30_000;

export async function runLiveScan(force = false) {
  const now = Date.now();
  if (!force && cache.payload && now - cache.ts < CACHE_TTL_MS) {
    return { ...cache.payload, cached: true, cacheAgeSec: Math.round((now - cache.ts) / 1000) };
  }

  const fetchers = [
    ["backpack", fetchBackpack],
    ["hyperliquid", fetchHyperliquid],
    ["dydx", fetchDydx],
    ["gate", fetchGate],
    ["bitget", fetchBitget],
    ["kucoin", fetchKucoin],
  ];

  const settled = await Promise.allSettled(fetchers.map(([, fn]) => fn()));

  const venueStatus = [];
  const bySymbol = new Map();
  let totalMarkets = 0;

  settled.forEach((res, idx) => {
    const id = fetchers[idx][0];
    if (res.status === "fulfilled") {
      const { markets, latencyMs } = res.value;
      totalMarkets += markets.length;
      venueStatus.push({
        id,
        name: VENUES[id].name,
        short: VENUES[id].short,
        color: VENUES[id].color,
        ok: true,
        count: markets.length,
        latencyMs,
        isPartner: VENUES[id].isPartner,
      });
      for (const m of markets) {
        if (!bySymbol.has(m.symbol)) bySymbol.set(m.symbol, []);
        bySymbol.get(m.symbol).push(m);
      }
    } else {
      venueStatus.push({
        id,
        name: VENUES[id].name,
        short: VENUES[id].short,
        color: VENUES[id].color,
        ok: false,
        count: 0,
        latencyMs: 0,
        error: res.reason?.message || "Fetch failed",
        isPartner: VENUES[id].isPartner,
      });
    }
  });

  // Build cross-exchange arbitrage opportunities
  // For each symbol listed on >=2 venues, pick best (Long lowest funding, Short highest funding)
  // AND also compute best Backpack-involved pair if symbol is on Backpack!
  const opportunities = [];
  const seenPairKeys = new Set();

  for (const [symbol, list] of bySymbol.entries()) {
    if (list.length < 2) continue;

    // Evaluate all valid venue pairs for this symbol
    const validPairs = [];
    for (let i = 0; i < list.length; i++) {
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const longLeg = list[i];
        const shortLeg = list[j];
        const spread1h = shortLeg.rate1h - longLeg.rate1h;
        if (spread1h <= 0.000001) continue; // Only positive carry pairs

        // CRITICAL sanity guard: prevent 1000x contract or different-token ticker collisions
        const priceDiffRatio = Math.abs(shortLeg.markPrice - longLeg.markPrice) / Math.min(shortLeg.markPrice, longLeg.markPrice);
        if (priceDiffRatio > 0.08) continue;

        const minVol24hUsd = Math.min(longLeg.vol24hUsd, shortLeg.vol24hUsd);
        // Filter out completely dead markets (< $50k 24h vol)
        if (minVol24hUsd < 50_000) continue;

        const spread8h = spread1h * 8;
        const grossAprPct = spread1h * 24 * 365 * 100;
        // Entry basis: short at higher mark, long at lower mark = positive instant gain
        const entryBasisPct = ((shortLeg.markPrice - longLeg.markPrice) / longLeg.markPrice) * 100;
        // Default Taker+Taker round-trip fees (entry + exit on both legs)
        const rtTakerPct = (longLeg.takerFee + shortLeg.takerFee) * 2 * 100;
        const rtMakerTakerPct = (longLeg.makerFee + shortLeg.takerFee) * 2 * 100;
        const rtMakerPct = (longLeg.makerFee + shortLeg.makerFee) * 2 * 100;

        // Default 7d net calculation (Taker/Taker) for ranking
        const funding7dPct = spread1h * 24 * 7 * 100;
        const net7dTakerPct = funding7dPct - rtTakerPct + entryBasisPct * 0.5; // conservative 50% basis convergence credit
        const netApr7dTakerPct = (net7dTakerPct / 7) * 365;

        const netCostTakerPct = Math.max(0, rtTakerPct - Math.max(0, entryBasisPct * 0.5));
        const breakEvenHoursTaker = spread1h > 0 ? netCostTakerPct / (spread1h * 100) : 9999;

        validPairs.push({
          id: `${symbol}-${longLeg.venue}-${shortLeg.venue}`,
          symbol,
          long: {
            venue: longLeg.venue,
            venueName: VENUES[longLeg.venue].name,
            short: VENUES[longLeg.venue].short,
            color: VENUES[longLeg.venue].color,
            rate1hPct: +(longLeg.rate1h * 100).toFixed(5),
            rate8hPct: +(longLeg.rate8h * 100).toFixed(4),
            intervalHours: longLeg.intervalHours,
            markPrice: longLeg.markPrice,
            vol24hUsd: Math.round(longLeg.vol24hUsd),
            takerFeePct: +(longLeg.takerFee * 100).toFixed(4),
            makerFeePct: +(longLeg.makerFee * 100).toFixed(4),
            tradeUrl: VENUES[longLeg.venue].tradeUrl(symbol),
          },
          short: {
            venue: shortLeg.venue,
            venueName: VENUES[shortLeg.venue].name,
            short: VENUES[shortLeg.venue].short,
            color: VENUES[shortLeg.venue].color,
            rate1hPct: +(shortLeg.rate1h * 100).toFixed(5),
            rate8hPct: +(shortLeg.rate8h * 100).toFixed(4),
            intervalHours: shortLeg.intervalHours,
            markPrice: shortLeg.markPrice,
            vol24hUsd: Math.round(shortLeg.vol24hUsd),
            takerFeePct: +(shortLeg.takerFee * 100).toFixed(4),
            makerFeePct: +(shortLeg.makerFee * 100).toFixed(4),
            tradeUrl: VENUES[shortLeg.venue].tradeUrl(symbol),
          },
          spread1hPct: +(spread1h * 100).toFixed(5),
          spread8hPct: +(spread8h * 100).toFixed(4),
          grossAprPct: +grossAprPct.toFixed(2),
          entryBasisPct: +entryBasisPct.toFixed(4),
          rtTakerPct: +rtTakerPct.toFixed(4),
          rtMakerTakerPct: +rtMakerTakerPct.toFixed(4),
          rtMakerPct: +rtMakerPct.toFixed(4),
          netApr7dTakerPct: +netApr7dTakerPct.toFixed(2),
          breakEvenHoursTaker: +breakEvenHoursTaker.toFixed(1),
          minVol24hUsd: Math.round(minVol24hUsd),
          hasBackpack: longLeg.venue === "backpack" || shortLeg.venue === "backpack",
          hasHyperliquid: longLeg.venue === "hyperliquid" || shortLeg.venue === "hyperliquid",
        });
      }
    }

    if (validPairs.length === 0) continue;
    validPairs.sort((a, b) => b.netApr7dTakerPct - a.netApr7dTakerPct);

    // Keep top overall pair for this symbol
    const top = validPairs[0];
    if (!seenPairKeys.has(top.id)) {
      seenPairKeys.add(top.id);
      opportunities.push(top);
    }

    // Also keep best Backpack-involved pair for this symbol if different and positive
    const bestBp = validPairs.find((p) => p.hasBackpack && p.id !== top.id && p.grossAprPct >= 10);
    if (bestBp && !seenPairKeys.has(bestBp.id)) {
      seenPairKeys.add(bestBp.id);
      opportunities.push(bestBp);
    }
  }

  opportunities.sort((a, b) => b.netApr7dTakerPct - a.netApr7dTakerPct);

  // Build 6-venue funding matrix for top major tokens
  const MAJOR_SYMBOLS = ["BTC", "ETH", "SOL", "XRP", "DOGE", "SUI", "HYPE", "AVAX", "LINK", "ARB", "OP", "ADA", "BNB", "LTC", "AAVE"];
  const matrix = MAJOR_SYMBOLS.map((sym) => {
    const list = bySymbol.get(sym) || [];
    const rates = {};
    let sum8h = 0;
    let cnt = 0;
    for (const m of list) {
      rates[m.venue] = {
        rate8hPct: +(m.rate8h * 100).toFixed(4),
        aprPct: +(m.rate1h * 24 * 365 * 100).toFixed(1),
        markPrice: m.markPrice,
      };
      sum8h += m.rate8h * 100;
      cnt++;
    }
    return {
      symbol: sym,
      avg8hPct: cnt > 0 ? +(sum8h / cnt).toFixed(4) : null,
      rates,
    };
  }).filter((row) => Object.keys(row.rates).length >= 2);

  const btcRow = matrix.find((r) => r.symbol === "BTC");

  const payload = {
    updatedAt: new Date(now).toISOString(),
    cached: false,
    cacheAgeSec: 0,
    totalMarkets,
    activeVenues: venueStatus.filter((v) => v.ok).length,
    venueStatus,
    summary: {
      topNetAprPct: opportunities[0]?.netApr7dTakerPct ?? 0,
      topSymbol: opportunities[0]?.symbol ?? "-",
      actionableOver20Pct: opportunities.filter((o) => o.netApr7dTakerPct >= 20).length,
      backpackPairsCount: opportunities.filter((o) => o.hasBackpack).length,
      btcAvg8hPct: btcRow?.avg8hPct ?? null,
    },
    opportunities: opportunities.slice(0, 120),
    matrix,
  };

  cache = { ts: now, payload };
  return payload;
}
