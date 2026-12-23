// PerpPulse Frontend Engine — Hybrid Static Snapshot + Direct Browser CORS Live Refresh
// Zero external JS frameworks, instant client-side carry recalculation, 100% GitHub Pages compatible.

const BACKPACK_REF_URL = "https://backpack.exchange/join/m";
const LIVE_APP_URL = "kentsmallt.github.io/perppulse";

const state = {
  data: null,
  lang: "en",
  tab: "arb",
  filter: "all",
  search: "",
  capital: 5000,
  leverage: 1,
  feeMode: "taker", // taker | mixed | maker
  holdDays: 7,
  isPro: localStorage.getItem("perppulse_pro") === "1",
  countdown: 60,
  liveBrowserVenues: [],
};

const I18N = {
  en: {
    tagline: "Net-of-Fees Perp Funding Arbitrage · 6 Venues",
    proBtn: "Unlock Pro",
    partnerCopy: "Unified USDC cross-margin, deep liquidity &amp; lower maker/taker fees directly cut break-even hours on delta-neutral carry. Trade on <strong>Backpack Exchange</strong>:",
    partnerCta: "Trade on Backpack — Zero-Friction Perps ↗",
    kpiTopApr: "Top Net APR (After Fees)",
    kpiActionable: "Actionable Pairs (>20% Net APR)",
    kpiBpCount: "Backpack Carry Opportunities",
    kpiBpSub: "Cross-venue Backpack pairs",
    kpiBtcFunding: "BTC Avg 8h Funding (6 Venues)",
    tabArb: "Arbitrage Scanner",
    tabMatrix: "6-Venue Funding Matrix",
    exportCsv: "Export CSV",
    fAll: "All",
    fLiquid: ">$5M Vol",
    fFast: "<24h Break-Even",
    lblCapital: "Capital ($)",
    lblLev: "Lev",
    lblFees: "Execution",
    lblHold: "Hold",
    colToken: "Token",
    colLong: "Long Venue (8h)",
    colShort: "Short Venue (8h)",
    colSpread: "8h Spread",
    colBasis: "Entry Basis",
    colBe: "Break-Even",
    colNetApr: "Net APR",
    colNetUsd: "Est. Net $",
    colVol: "Min 24h Vol",
    colActions: "Actions",
    proWallSub: "Unlock all 120+ pairs, CSV/JSON export, and real-time Telegram/Discord Webhook threshold alerts.",
    proWallBtn: "Unlock Pro — $19/mo or $39 Lifetime",
    cardTitle: "Shareable Alpha Card (X / Binance Square)",
    cardHint: "1200×675 HD PNG · Branded with PerpPulse + Backpack Referral",
    downloadPng: "Download Alpha Card",
    licenseLabel: "Already have a license key? (Instant preview key: <code>DEMO-PRO-2026</code>)",
    activateBtn: "Activate",
  },
  zh: {
    tagline: "跨交易所永續合約資金費率套利（實扣手續費與基差）· 6 大平台",
    proBtn: "解鎖 Pro",
    partnerCopy: "統一 USDC 全倉保證金、深度流動性與更低手續費，直接縮短資金費率套利回本時間。立即使用 <strong>Backpack Exchange</strong> 交易：",
    partnerCta: "在 Backpack 交易 — 零摩擦永續合約 ↗",
    kpiTopApr: "最高淨年化（扣費後）",
    kpiActionable: "可執行機會（淨年化 >20%）",
    kpiBpCount: "Backpack 跨所套利配對",
    kpiBpSub: "含 Backpack 的正利差組合",
    kpiBtcFunding: "BTC 平均 8h 資金費率（6 所）",
    tabArb: "套利掃描器",
    tabMatrix: "6 大交易所費率矩陣",
    exportCsv: "匯出 CSV",
    fAll: "全部",
    fLiquid: ">$5M 成交量",
    fFast: "<24h 回本",
    lblCapital: "本金 ($)",
    lblLev: "槓桿",
    lblFees: "下單方式",
    lblHold: "持有",
    colToken: "幣種",
    colLong: "做多平台 (8h)",
    colShort: "做空平台 (8h)",
    colSpread: "8h 利差",
    colBasis: "進場基差",
    colBe: "回本時間",
    colNetApr: "淨年化",
    colNetUsd: "預估淨利 $",
    colVol: "較低 24h 量",
    colActions: "操作",
    proWallSub: "解鎖全部 120+ 即時套利組合、CSV 匯出與 Telegram／Discord Webhook 高年化警報規則。",
    proWallBtn: "解鎖 Pro — $19/月 或 $39 終身",
    cardTitle: "一鍵分享 Alpha 圖卡（X／幣安廣場）",
    cardHint: "1200×675 高畫質 PNG · 內建 PerpPulse 與 Backpack 返佣品牌",
    downloadPng: "下載 Alpha 圖卡 PNG",
    licenseLabel: "已有授權金鑰？（即時體驗測試碼：<code>DEMO-PRO-2026</code>）",
    activateBtn: "啟用",
  },
};

function fmtUsd(n) {
  if (!Number.isFinite(n)) return "$0";
  if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return "$" + (n / 1e3).toFixed(0) + "K";
  return "$" + n.toFixed(0);
}

function fmtPrice(p) {
  if (!Number.isFinite(p)) return "-";
  if (p >= 1000) return "$" + p.toLocaleString("en-US", { maximumFractionDigits: 1 });
  if (p >= 1) return "$" + p.toFixed(3);
  if (p >= 0.01) return "$" + p.toFixed(5);
  return "$" + p.toFixed(6);
}

function fmtRate(r) {
  if (!Number.isFinite(r)) return "—";
  return (r >= 0 ? "+" : "") + r.toFixed(4) + "%";
}

function calcMetrics(opp) {
  const notionalPerLeg = (state.capital / 2) * state.leverage;
  const rtFeePct =
    state.feeMode === "maker"
      ? opp.rtMakerPct
      : state.feeMode === "mixed"
      ? opp.rtMakerTakerPct
      : opp.rtTakerPct;

  const fundingPeriodPct = opp.spread1hPct * 24 * state.holdDays;
  const basisAdjPct = opp.entryBasisPct >= 0 ? opp.entryBasisPct * 0.5 : opp.entryBasisPct;
  const netPeriodPctOnNotional = fundingPeriodPct - rtFeePct + basisAdjPct;
  const netUsd = notionalPerLeg * (netPeriodPctOnNotional / 100);
  const netRoiPeriodPct = (netUsd / state.capital) * 100;
  const netAprPct = (netRoiPeriodPct / state.holdDays) * 365;

  const feeUsd = notionalPerLeg * (rtFeePct / 100);
  const grossFundingUsd = notionalPerLeg * (fundingPeriodPct / 100);
  const basisUsd = notionalPerLeg * (basisAdjPct / 100);

  const netCostPct = Math.max(
    0,
    rtFeePct - (opp.entryBasisPct > 0 ? opp.entryBasisPct * 0.5 : 0) + (opp.entryBasisPct < 0 ? -opp.entryBasisPct : 0)
  );
  const breakEvenHours = opp.spread1hPct > 0 ? netCostPct / opp.spread1hPct : 9999;

  return {
    notionalPerLeg,
    rtFeePct,
    netUsd,
    netAprPct,
    feeUsd,
    grossFundingUsd,
    basisUsd,
    breakEvenHours,
  };
}

function applyI18n() {
  const dict = I18N[state.lang];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.innerHTML = dict[key];
  });
  document.getElementById("btnLang").textContent = state.lang === "en" ? "繁中" : "EN";
  updateProUi();
}

function updateProUi() {
  const btn = document.getElementById("btnOpenPro");
  if (state.isPro) {
    btn.innerHTML = "✓ PRO ACTIVE";
    btn.classList.remove("btn-pro");
    document.getElementById("webhookBox").style.display = "block";
    renderWebhookRule();
  } else {
    btn.classList.add("btn-pro");
    btn.innerHTML = `⚡ <span>${I18N[state.lang].proBtn}</span>`;
    document.getElementById("webhookBox").style.display = "none";
  }
}

function renderVenuePills(venueStatus) {
  const wrap = document.getElementById("venuePills");
  wrap.innerHTML = venueStatus
    .map((v) => {
      const isDirect = state.liveBrowserVenues.includes(v.id);
      const title = v.ok
        ? `${v.name}: ${v.count} markets · ${v.latencyMs}ms${isDirect ? " · Direct browser live" : " · 30m snapshot"}`
        : v.error || "Unavailable";
      return `<span class="pill ${v.ok ? "ok" : "err"}" title="${title}">
        <span class="dot" style="background:${v.ok ? v.color : "#f43f5e"}"></span>
        ${v.short} ${v.ok ? v.count : "ERR"}${isDirect ? " ⚡" : ""}
      </span>`;
    })
    .join("");
}

function getFilteredOpportunities() {
  if (!state.data) return [];
  const q = state.search.trim().toUpperCase();
  return state.data.opportunities
    .map((o) => ({ opp: o, m: calcMetrics(o) }))
    .filter(({ opp, m }) => {
      if (q && !opp.symbol.includes(q)) return false;
      if (state.filter === "backpack" && !opp.hasBackpack) return false;
      if (state.filter === "hyperliquid" && !opp.hasHyperliquid) return false;
      if (state.filter === "liquid" && opp.minVol24hUsd < 5_000_000) return false;
      if (state.filter === "fast" && m.breakEvenHours > 24) return false;
      return true;
    })
    .sort((a, b) => b.m.netAprPct - a.m.netAprPct);
}

function renderKpis(rows) {
  const top = rows[0];
  document.getElementById("kpiTopApr").textContent = top
    ? `${top.m.netAprPct >= 0 ? "+" : ""}${top.m.netAprPct.toFixed(1)}%`
    : "--%";
  document.getElementById("kpiTopPair").textContent = top
    ? `${top.opp.symbol} · Long ${top.opp.long.short} / Short ${top.opp.short.short}`
    : "No matching pairs";

  const over20 = rows.filter((r) => r.m.netAprPct >= 20).length;
  document.getElementById("kpiActionable").textContent = String(over20);
  document.getElementById("kpiMarkets").textContent = `Across ${state.data.totalMarkets.toLocaleString()} live perp markets`;

  const bpCount = state.data.opportunities.filter((o) => o.hasBackpack).length;
  document.getElementById("kpiBpCount").textContent = String(bpCount);

  const btc = state.data.summary.btcAvg8hPct;
  const btcEl = document.getElementById("kpiBtcFunding");
  btcEl.textContent = btc !== null ? fmtRate(btc) : "--%";
  btcEl.className = "kpi-val " + (btc >= 0 ? "emerald" : "rose");

  const t = new Date(state.data.updatedAt);
  const directTag = state.liveBrowserVenues.length
    ? `Browser Live (${state.liveBrowserVenues.map((v) => v === "hyperliquid" ? "HL" : "dYdX").join("+")}) + Snapshot`
    : "6-Venue Snapshot";
  document.getElementById("kpiUpdated").textContent = `${directTag} · ${t.toLocaleTimeString()}`;
  const badge = document.getElementById("dataSourceBadge");
  if (badge) badge.textContent = directTag;
}

function renderArbTable() {
  const rows = getFilteredOpportunities();
  renderKpis(rows);

  const tbody = document.getElementById("arbTableBody");
  const freeLimit = 15;
  const visible = state.isPro ? rows : rows.slice(0, freeLimit);

  if (visible.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" class="empty-cell">No opportunities match current filters. Try switching to All or Maker execution.</td></tr>`;
  } else {
    tbody.innerHTML = visible
      .map(({ opp, m }) => {
        const aprClass = m.netAprPct >= 0 ? "apr-pos" : "apr-neg";
        const beText = m.breakEvenHours < 0.5 ? "Instant" : m.breakEvenHours > 500 ? ">500h" : `${m.breakEvenHours.toFixed(1)}h`;
        const basisClass = opp.entryBasisPct >= 0 ? "emerald" : "rose";
        const longUrl = opp.long.venue === "backpack" ? BACKPACK_REF_URL : opp.long.tradeUrl;
        const shortUrl = opp.short.venue === "backpack" ? BACKPACK_REF_URL : opp.short.tradeUrl;
        return `<tr>
          <td>
            <div class="sym-cell">
              <span>${opp.symbol}</span>
              ${opp.hasBackpack ? `<a class="bp-ref-chip" href="${BACKPACK_REF_URL}" target="_blank" rel="noopener noreferrer" title="Trade on Backpack with fee rebates">BP ↗</a>` : ""}
            </div>
          </td>
          <td>
            <div class="leg-box">
              <a class="leg-venue" href="${longUrl}" target="_blank" rel="noopener noreferrer">
                <span class="vdot" style="background:${opp.long.color}"></span>${opp.long.venueName} ↗
              </a>
              <span class="leg-rate">${fmtRate(opp.long.rate8hPct)} · ${fmtPrice(opp.long.markPrice)}</span>
            </div>
          </td>
          <td>
            <div class="leg-box">
              <a class="leg-venue" href="${shortUrl}" target="_blank" rel="noopener noreferrer">
                <span class="vdot" style="background:${opp.short.color}"></span>${opp.short.venueName} ↗
              </a>
              <span class="leg-rate">${fmtRate(opp.short.rate8hPct)} · ${fmtPrice(opp.short.markPrice)}</span>
            </div>
          </td>
          <td class="num emerald">+${opp.spread8hPct.toFixed(4)}%</td>
          <td class="num ${basisClass}">${opp.entryBasisPct >= 0 ? "+" : ""}${opp.entryBasisPct.toFixed(3)}%</td>
          <td class="num">${beText}</td>
          <td class="num"><span class="apr-pill ${aprClass}">${m.netAprPct >= 0 ? "+" : ""}${m.netAprPct.toFixed(1)}%</span></td>
          <td class="num ${m.netUsd >= 0 ? "emerald" : "rose"}">${m.netUsd >= 0 ? "+" : "-"}$${Math.abs(m.netUsd).toFixed(2)}</td>
          <td class="num">${fmtUsd(opp.minVol24hUsd)}</td>
          <td class="num">
            <div class="row-actions">
              <button class="btn-xs" data-sim="${opp.id}">Sim</button>
              <button class="btn-xs" data-card="${opp.id}">Card</button>
            </div>
          </td>
        </tr>`;
      })
      .join("");
  }

  const wall = document.getElementById("proWall");
  if (!state.isPro && rows.length > freeLimit) {
    wall.style.display = "block";
    document.getElementById("proWallCount").textContent = `+${rows.length - freeLimit} more live opportunities hidden in Free tier`;
  } else {
    wall.style.display = "none";
  }
}

function renderMatrix() {
  if (!state.data) return;
  const venues = ["backpack", "hyperliquid", "dydx", "gate", "bitget", "kucoin"];
  const tbody = document.getElementById("matrixTableBody");
  tbody.innerHTML = state.data.matrix
    .map((row) => {
      const cells = venues
        .map((v) => {
          const item = row.rates[v];
          if (!item) return `<td class="num muted">—</td>`;
          const cls = item.rate8hPct > 0.01 ? "emerald" : item.rate8hPct < 0 ? "rose" : "";
          return `<td class="num ${cls}" title="APR: ${item.aprPct}% · Mark: ${fmtPrice(item.markPrice)}">${fmtRate(item.rate8hPct)}</td>`;
        })
        .join("");
      return `<tr>
        <td><strong>${row.symbol}</strong></td>
        <td class="num">${row.avg8hPct !== null ? fmtRate(row.avg8hPct) : "—"}</td>
        ${cells}
      </tr>`;
    })
    .join("");
}

function openSimulator(id) {
  const opp = state.data?.opportunities.find((o) => o.id === id);
  if (!opp) return;
  const m = calcMetrics(opp);
  const longUrl = opp.long.venue === "backpack" ? BACKPACK_REF_URL : opp.long.tradeUrl;
  const shortUrl = opp.short.venue === "backpack" ? BACKPACK_REF_URL : opp.short.tradeUrl;
  const longBtnClass = opp.long.venue === "backpack" ? "btn btn-partner btn-sm full-w" : "btn btn-ghost btn-sm full-w";
  const shortBtnClass = opp.short.venue === "backpack" ? "btn btn-partner btn-sm full-w" : "btn btn-ghost btn-sm full-w";

  document.getElementById("simTitle").textContent = `${opp.symbol} Delta-Neutral Carry Simulator`;
  document.getElementById("simBody").innerHTML = `
    <div class="sim-grid">
      <div class="sim-box">
        <div class="muted">LONG LEG (${opp.long.venueName})</div>
        <div class="sim-row"><span>Notional Size</span><span class="val">$${m.notionalPerLeg.toLocaleString()}</span></div>
        <div class="sim-row"><span>Margin Required</span><span class="val">$${(state.capital / 2).toLocaleString()} (${state.leverage}x)</span></div>
        <div class="sim-row"><span>8h Funding Rate</span><span class="val">${fmtRate(opp.long.rate8hPct)}</span></div>
        <div class="sim-row"><span>Mark Price</span><span class="val">${fmtPrice(opp.long.markPrice)}</span></div>
        <a class="${longBtnClass}" style="margin-top:8px" href="${longUrl}" target="_blank" rel="noopener noreferrer">${opp.long.venue === "backpack" ? "Trade Long on Backpack (Rebate) ↗" : `Open Long on ${opp.long.venueName} ↗`}</a>
      </div>
      <div class="sim-box">
        <div class="muted">SHORT LEG (${opp.short.venueName})</div>
        <div class="sim-row"><span>Notional Size</span><span class="val">$${m.notionalPerLeg.toLocaleString()}</span></div>
        <div class="sim-row"><span>Margin Required</span><span class="val">$${(state.capital / 2).toLocaleString()} (${state.leverage}x)</span></div>
        <div class="sim-row"><span>8h Funding Rate</span><span class="val">${fmtRate(opp.short.rate8hPct)}</span></div>
        <div class="sim-row"><span>Mark Price</span><span class="val">${fmtPrice(opp.short.markPrice)}</span></div>
        <a class="${shortBtnClass}" style="margin-top:8px" href="${shortUrl}" target="_blank" rel="noopener noreferrer">${opp.short.venue === "backpack" ? "Trade Short on Backpack (Rebate) ↗" : `Open Short on ${opp.short.venueName} ↗`}</a>
      </div>
    </div>
    <div class="sim-box">
      <div class="sim-row"><span>Holding Horizon / Execution</span><span class="val">${state.holdDays} Days · ${state.feeMode.toUpperCase()}</span></div>
      <div class="sim-row"><span>Projected Gross Funding (${state.holdDays}d)</span><span class="val emerald">+$${m.grossFundingUsd.toFixed(2)}</span></div>
      <div class="sim-row"><span>Round-Trip Trading Fees (${m.rtFeePct.toFixed(3)}%)</span><span class="val rose">-$${m.feeUsd.toFixed(2)}</span></div>
      <div class="sim-row"><span>Conservative Basis Adj. (${opp.entryBasisPct.toFixed(3)}% raw)</span><span class="val ${m.basisUsd >= 0 ? "emerald" : "rose"}">${m.basisUsd >= 0 ? "+" : "-"}$${Math.abs(m.basisUsd).toFixed(2)}</span></div>
      <div class="sim-row"><span><strong>Estimated Net Profit (${state.holdDays}d)</strong></span><span class="val ${m.netUsd >= 0 ? "emerald" : "rose"}"><strong>${m.netUsd >= 0 ? "+" : "-"}$${Math.abs(m.netUsd).toFixed(2)} (${m.netAprPct.toFixed(1)}% Net APR)</strong></span></div>
      <div class="sim-row"><span>Break-Even Time</span><span class="val">${m.breakEvenHours < 0.5 ? "Instant" : m.breakEvenHours.toFixed(1) + " hours"}</span></div>
    </div>
  `;
  document.getElementById("simModal").style.display = "flex";
}

function openAlphaCard(id) {
  const opp = state.data?.opportunities.find((o) => o.id === id);
  if (!opp) return;
  const m = calcMetrics(opp);
  const canvas = document.getElementById("alphaCanvas");
  const ctx = canvas.getContext("2d");

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 1200, 675);
  grad.addColorStop(0, "#070b13");
  grad.addColorStop(1, "#111b2e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 675);

  // Subtle grid lines
  ctx.strokeStyle = "rgba(148,163,184,0.06)";
  ctx.lineWidth = 1;
  for (let x = 0; x < 1200; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 675); ctx.stroke(); }
  for (let y = 0; y < 675; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1200, y); ctx.stroke(); }

  // Top Accent Bar
  ctx.fillStyle = opp.hasBackpack ? "#e33e3f" : "#10b981";
  ctx.fillRect(0, 0, 1200, 8);

  // Header
  ctx.fillStyle = "#10b981";
  ctx.font = "700 22px Inter, system-ui, sans-serif";
  ctx.fillText("PERPPULSE · LIVE 6-VENUE FUNDING ARBITRAGE", 64, 72);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 20px monospace";
  const ts = new Date(state.data.updatedAt).toISOString().slice(0, 16).replace("T", " ") + " UTC";
  ctx.fillText(ts, 845, 72);

  // Main Token & Net APR
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 72px Inter, system-ui, sans-serif";
  ctx.fillText(`${opp.symbol}-PERP`, 64, 175);

  ctx.fillStyle = m.netAprPct >= 0 ? "#10b981" : "#f43f5e";
  ctx.font = "800 76px monospace";
  ctx.fillText(`${m.netAprPct >= 0 ? "+" : ""}${m.netAprPct.toFixed(1)}% NET APR`, 64, 265);

  // Two Leg Boxes
  ctx.fillStyle = "#0f172a";
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 2;
  ctx.fillRect(64, 310, 515, 175);
  ctx.strokeRect(64, 310, 515, 175);
  ctx.fillRect(621, 310, 515, 175);
  ctx.strokeRect(621, 310, 515, 175);

  ctx.fillStyle = "#10b981";
  ctx.font = "700 22px Inter, system-ui, sans-serif";
  ctx.fillText("LONG LEG", 96, 355);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 38px Inter, system-ui, sans-serif";
  ctx.fillText(opp.long.venueName, 96, 408);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 22px monospace";
  ctx.fillText(`8h: ${fmtRate(opp.long.rate8hPct)}  ·  ${fmtPrice(opp.long.markPrice)}`, 96, 454);

  ctx.fillStyle = "#f43f5e";
  ctx.font = "700 22px Inter, system-ui, sans-serif";
  ctx.fillText("SHORT LEG", 653, 355);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 38px Inter, system-ui, sans-serif";
  ctx.fillText(opp.short.venueName, 653, 408);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 22px monospace";
  ctx.fillText(`8h: ${fmtRate(opp.short.rate8hPct)}  ·  ${fmtPrice(opp.short.markPrice)}`, 653, 454);

  // Bottom Stats Strip
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 23px monospace";
  ctx.fillText(
    `8h Spread: +${opp.spread8hPct.toFixed(4)}%  |  Break-Even: ${m.breakEvenHours < 0.5 ? "Instant" : m.breakEvenHours.toFixed(1) + "h"}  |  ${state.holdDays}d Est. Net ($${state.capital}): ${m.netUsd >= 0 ? "+" : "-"}$${Math.abs(m.netUsd).toFixed(2)}`,
    64,
    555
  );

  // Branding + Backpack Referral Footer
  ctx.fillStyle = "#10b981";
  ctx.font = "700 20px Inter, system-ui, sans-serif";
  ctx.fillText(`Live Scanner: ${LIVE_APP_URL}`, 64, 622);

  ctx.fillStyle = "#fda4af";
  ctx.font = "700 20px Inter, system-ui, sans-serif";
  ctx.fillText("Zero-Friction Perps: backpack.exchange/join/m", 635, 622);

  document.getElementById("cardModal").style.display = "flex";
}

function exportCsv() {
  if (!state.isPro) {
    document.getElementById("proModal").style.display = "flex";
    return;
  }
  const rows = getFilteredOpportunities();
  const header = ["Symbol", "LongVenue", "Long8h%", "ShortVenue", "Short8h%", "Spread8h%", "EntryBasis%", "BreakEvenH", "NetAPR%", "EstNetUSD", "Min24hVolUSD"];
  const lines = [header.join(",")];
  for (const { opp, m } of rows) {
    lines.push([
      opp.symbol, opp.long.venueName, opp.long.rate8hPct, opp.short.venueName, opp.short.rate8hPct,
      opp.spread8hPct, opp.entryBasisPct, m.breakEvenHours.toFixed(1), m.netAprPct.toFixed(2),
      m.netUsd.toFixed(2), opp.minVol24hUsd,
    ].join(","));
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `perppulse-arb-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

function renderWebhookRule() {
  const minApr = Number(document.getElementById("alertMinApr").value || 40);
  const minVol = Number(document.getElementById("alertMinVol").value || 1000000);
  const rule = {
    source: "perppulse-pro",
    trigger: {
      min_net_apr_pct: minApr,
      min_24h_vol_usd: minVol,
      execution_mode: state.feeMode,
      venues: ["backpack", "hyperliquid", "dydx", "gate", "bitget", "kucoin"],
    },
    delivery: {
      telegram_bot_webhook: "https://api.telegram.org/bot<TOKEN>/sendMessage",
      cooldown_minutes: 30,
    },
  };
  document.getElementById("webhookPreview").textContent = JSON.stringify(rule, null, 2);
}

function verifyLicenseKeyClientSide(rawKey) {
  const key = String(rawKey || "").trim().toUpperCase();
  if (key === "DEMO-PRO-2026" || /^PP-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key)) {
    return {
      valid: true,
      message: key === "DEMO-PRO-2026"
        ? "Pro Preview activated — all 120+ pairs, CSV export & webhook builder unlocked!"
        : "PerpPulse Pro license activated!",
    };
  }
  return {
    valid: false,
    message: "Invalid key format. Use DEMO-PRO-2026 for instant preview or PP-XXXX-XXXX-XXXX.",
  };
}

function activateProWithKey(key) {
  const msgEl = document.getElementById("licenseStatus");
  const result = verifyLicenseKeyClientSide(key);
  msgEl.textContent = result.message;
  msgEl.className = "license-msg " + (result.valid ? "emerald" : "rose");
  if (result.valid) {
    state.isPro = true;
    localStorage.setItem("perppulse_pro", "1");
    updateProUi();
    renderArbTable();
  }
}

// Silent browser-side CORS live refresh for Hyperliquid & dYdX v4
async function refreshCorsVenuesInBrowser() {
  if (!state.data) return;
  const freshMaps = { hyperliquid: null, dydx: null };
  const liveIds = [];

  await Promise.all([
    (async () => {
      try {
        const res = await fetch("https://api.hyperliquid.xyz/info", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "metaAndAssetCtxs" }),
          signal: AbortSignal.timeout(7000),
        });
        if (!res.ok) return;
        const json = await res.json();
        const universe = json?.[0]?.universe || [];
        const ctxs = json?.[1] || [];
        const map = new Map();
        for (let i = 0; i < universe.length; i++) {
          const u = universe[i];
          const c = ctxs[i];
          if (!u || !c || u.isDelisted) continue;
          const sym = String(u.name || "").toUpperCase();
          const rate1h = Number(c.funding);
          const mark = Number(c.markPx);
          if (sym && Number.isFinite(rate1h) && Number.isFinite(mark) && mark > 0) {
            map.set(sym, { rate8hPct: +(rate1h * 8 * 100).toFixed(4), aprPct: +(rate1h * 24 * 365 * 100).toFixed(1), markPrice: mark });
          }
        }
        if (map.size > 0) {
          freshMaps.hyperliquid = map;
          liveIds.push("hyperliquid");
        }
      } catch (_) {
        // Silent fallback to snapshot.json
      }
    })(),
    (async () => {
      try {
        const res = await fetch("https://indexer.dydx.trade/v4/perpetualMarkets", {
          signal: AbortSignal.timeout(7000),
        });
        if (!res.ok) return;
        const json = await res.json();
        const obj = json?.markets || {};
        const map = new Map();
        for (const m of Object.values(obj)) {
          if (m.status !== "ACTIVE") continue;
          const sym = String(m.ticker || "").toUpperCase().replace(/-USD$/, "");
          const rate1h = Number(m.nextFundingRate);
          const mark = Number(m.oraclePrice);
          if (sym && Number.isFinite(rate1h) && Number.isFinite(mark) && mark > 0) {
            map.set(sym, { rate8hPct: +(rate1h * 8 * 100).toFixed(4), aprPct: +(rate1h * 24 * 365 * 100).toFixed(1), markPrice: mark });
          }
        }
        if (map.size > 0) {
          freshMaps.dydx = map;
          liveIds.push("dydx");
        }
      } catch (_) {
        // Silent fallback to snapshot.json
      }
    })(),
  ]);

  if (liveIds.length === 0) return;

  // Merge fresh Hyperliquid & dYdX mark prices and funding rates into existing opportunities & matrix
  for (const opp of state.data.opportunities) {
    const lFresh = freshMaps[opp.long.venue]?.get(opp.symbol);
    const sFresh = freshMaps[opp.short.venue]?.get(opp.symbol);
    if (lFresh) {
      opp.long.rate8hPct = lFresh.rate8hPct;
      opp.long.markPrice = lFresh.markPrice;
    }
    if (sFresh) {
      opp.short.rate8hPct = sFresh.rate8hPct;
      opp.short.markPrice = sFresh.markPrice;
    }
    if (lFresh || sFresh) {
      const spread8h = opp.short.rate8hPct - opp.long.rate8hPct;
      if (spread8h > 0) {
        opp.spread8hPct = +spread8h.toFixed(4);
        opp.spread1hPct = +(spread8h / 8).toFixed(5);
        opp.entryBasisPct = +(((opp.short.markPrice - opp.long.markPrice) / opp.long.markPrice) * 100).toFixed(3);
      }
    }
  }

  for (const row of state.data.matrix) {
    for (const v of liveIds) {
      const fresh = freshMaps[v]?.get(row.symbol);
      if (fresh) row.rates[v] = fresh;
    }
    const vals = Object.values(row.rates).map((r) => r.rate8hPct);
    if (vals.length) {
      row.avg8hPct = +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4);
    }
  }
  const btcRow = state.data.matrix.find((r) => r.symbol === "BTC");
  if (btcRow) state.data.summary.btcAvg8hPct = btcRow.avg8hPct;

  state.liveBrowserVenues = liveIds;
  state.data.updatedAt = new Date().toISOString();
  renderVenuePills(state.data.venueStatus || []);
  renderArbTable();
  renderMatrix();
}

async function fetchPrimaryData(force = false) {
  const isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (isLocal) {
    try {
      const apiRes = await fetch(`/api/scan${force ? "?force=1" : ""}`, { signal: AbortSignal.timeout(10000) });
      if (apiRes.ok) {
        const ct = apiRes.headers.get("content-type") || "";
        if (ct.includes("application/json")) return await apiRes.json();
      }
    } catch (_) {
      // Fall through to static snapshot.json
    }
  }
  const snapRes = await fetch(`./data/snapshot.json?t=${Date.now()}`, { signal: AbortSignal.timeout(10000) });
  if (!snapRes.ok) throw new Error(`Snapshot HTTP ${snapRes.status}`);
  return await snapRes.json();
}

async function loadData(force = false) {
  try {
    const json = await fetchPrimaryData(force);
    state.data = json;
    state.countdown = 60;
    renderVenuePills(json.venueStatus || []);
    renderArbTable();
    renderMatrix();
    // Kick off non-blocking direct browser refresh for CORS-friendly venues
    refreshCorsVenuesInBrowser();
  } catch (err) {
    document.getElementById("arbTableBody").innerHTML =
      `<tr><td colspan="10" class="empty-cell rose">Unable to load live data (${err.message}). Click ↻ to retry.</td></tr>`;
  }
}

// Event Listeners
document.getElementById("btnRefresh").addEventListener("click", () => loadData(true));
document.getElementById("btnLang").addEventListener("click", () => {
  state.lang = state.lang === "en" ? "zh" : "en";
  applyI18n();
});
document.getElementById("btnOpenPro").addEventListener("click", () => {
  document.getElementById("proModal").style.display = "flex";
});
document.getElementById("btnWallUnlock").addEventListener("click", () => {
  document.getElementById("proModal").style.display = "flex";
});
document.getElementById("btnExportCsv").addEventListener("click", exportCsv);

document.getElementById("btnCheckoutMonthly").addEventListener("click", () => {
  const box = document.getElementById("proInterestBox");
  document.getElementById("proInterestTitle").textContent = "⚡ Monthly Pro ($19/mo) — Early Access";
  document.getElementById("btnMailPro").href =
    "mailto:0xnut6@mail.grokbot.com?subject=PerpPulse%20Monthly%20Pro%20(%2419%2Fmo)&body=Hi%200xnut6%2C%20I%27d%20like%20to%20activate%20PerpPulse%20Monthly%20Pro.";
  box.style.display = "block";
});

document.getElementById("btnCheckoutLifetime").addEventListener("click", () => {
  const box = document.getElementById("proInterestBox");
  document.getElementById("proInterestTitle").textContent = "⚡ Lifetime Founder Pass + Quant Suite ($39)";
  document.getElementById("btnMailPro").href =
    "mailto:0xnut6@mail.grokbot.com?subject=PerpPulse%20Lifetime%20Founder%20Pass%20(%2439)&body=Hi%200xnut6%2C%20I%27d%20like%20the%20PerpPulse%20Lifetime%20Founder%20Pass%20%2B%20MTF%20Quant%20Suite.";
  box.style.display = "block";
});

document.getElementById("btnInstantDemo").addEventListener("click", () => {
  document.getElementById("inputLicenseKey").value = "DEMO-PRO-2026";
  activateProWithKey("DEMO-PRO-2026");
});

document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.tab = btn.dataset.tab;
    document.getElementById("panelArb").style.display = state.tab === "arb" ? "block" : "none";
    document.getElementById("panelMatrix").style.display = state.tab === "matrix" ? "block" : "none";
  });
});

document.querySelectorAll("#quickFilters .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#quickFilters .chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.filter = btn.dataset.filter;
    renderArbTable();
  });
});

document.getElementById("searchInput").addEventListener("input", (e) => { state.search = e.target.value; renderArbTable(); });
document.getElementById("inputCapital").addEventListener("input", (e) => { state.capital = Math.max(100, Number(e.target.value) || 5000); renderArbTable(); });
document.getElementById("selectLev").addEventListener("change", (e) => { state.leverage = Number(e.target.value) || 1; renderArbTable(); });
document.getElementById("selectFeeMode").addEventListener("change", (e) => { state.feeMode = e.target.value; renderArbTable(); });
document.getElementById("selectHoldDays").addEventListener("change", (e) => { state.holdDays = Number(e.target.value) || 7; renderArbTable(); });

document.getElementById("arbTableBody").addEventListener("click", (e) => {
  const simId = e.target.getAttribute("data-sim");
  const cardId = e.target.getAttribute("data-card");
  if (simId) openSimulator(simId);
  if (cardId) openAlphaCard(cardId);
});

document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById(btn.getAttribute("data-close")).style.display = "none";
  });
});

document.getElementById("btnDownloadCard").addEventListener("click", () => {
  const canvas = document.getElementById("alphaCanvas");
  const a = document.createElement("a");
  a.download = `perppulse-alpha-${Date.now()}.png`;
  a.href = canvas.toDataURL("image/png");
  a.click();
});

document.getElementById("btnVerifyKey").addEventListener("click", () => {
  activateProWithKey(document.getElementById("inputLicenseKey").value);
});

document.getElementById("alertMinApr").addEventListener("input", renderWebhookRule);
document.getElementById("alertMinVol").addEventListener("input", renderWebhookRule);
document.getElementById("btnGenWebhook").addEventListener("click", () => {
  navigator.clipboard?.writeText(document.getElementById("webhookPreview").textContent);
  document.getElementById("btnGenWebhook").textContent = "Copied!";
  setTimeout(() => (document.getElementById("btnGenWebhook").textContent = "Copy JSON Rule"), 1500);
});

setInterval(() => {
  state.countdown--;
  if (state.countdown <= 0) loadData(false);
  document.getElementById("refreshTimer").textContent = `${state.countdown}s`;
}, 1000);

applyI18n();
loadData(false);
