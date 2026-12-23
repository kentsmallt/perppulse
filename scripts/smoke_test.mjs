import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const PORT = 3499;
const BASE = `http://127.0.0.1:${PORT}`;

const proc = spawn("node", ["server.mjs"], {
  cwd: new URL("..", import.meta.url),
  env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1" },
  stdio: ["ignore", "pipe", "pipe"],
});

let stderr = "";
proc.stderr.on("data", (d) => (stderr += d.toString()));

async function waitForServer(timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("Server did not start in time. stderr=" + stderr);
}

try {
  await waitForServer();

  // 1. Static assets
  const [htmlRes, cssRes, jsRes] = await Promise.all([
    fetch(`${BASE}/`),
    fetch(`${BASE}/styles.css`),
    fetch(`${BASE}/app.js`),
  ]);
  assert.equal(htmlRes.status, 200);
  assert.equal(cssRes.status, 200);
  assert.equal(jsRes.status, 200);
  const html = await htmlRes.text();
  assert.ok(html.includes("PerpPulse"), "HTML contains brand");
  assert.ok(html.includes("https://backpack.exchange/join/m"), "HTML contains real Backpack referral link");

  // 2. Live /api/scan
  const scanRes = await fetch(`${BASE}/api/scan`);
  assert.equal(scanRes.status, 200);
  const scan = await scanRes.json();

  assert.ok(scan.activeVenues >= 4, `Expected >=4 live venues, got ${scan.activeVenues}`);
  assert.ok(scan.totalMarkets >= 500, `Expected >=500 live markets, got ${scan.totalMarkets}`);
  assert.ok(scan.opportunities.length >= 10, `Expected >=10 live arb pairs, got ${scan.opportunities.length}`);
  assert.ok(scan.matrix.length >= 5, `Expected >=5 major tokens in matrix, got ${scan.matrix.length}`);

  // Sanity-check every opportunity for NaN, Infinity, or 1000x price mismatches
  for (const o of scan.opportunities) {
    assert.ok(Number.isFinite(o.netApr7dTakerPct), `netApr finite for ${o.id}`);
    assert.ok(Number.isFinite(o.spread8hPct) && o.spread8hPct > 0, `positive spread for ${o.id}`);
    const ratio = Math.abs(o.short.markPrice - o.long.markPrice) / Math.min(o.short.markPrice, o.long.markPrice);
    assert.ok(ratio <= 0.08, `no price mismatch for ${o.id}: ${o.long.markPrice} vs ${o.short.markPrice}`);
  }

  // 3. Cached second call
  const cachedRes = await fetch(`${BASE}/api/scan`);
  const cached = await cachedRes.json();
  assert.equal(cached.cached, true, "Second scan call served from 30s cache");

  // 4. License verification endpoint
  const licGood = await fetch(`${BASE}/api/license/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key: "DEMO-PRO-2026" }),
  }).then((r) => r.json());
  assert.equal(licGood.valid, true);

  const licBad = await fetch(`${BASE}/api/license/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key: "INVALID" }),
  }).then((r) => r.json());
  assert.equal(licBad.valid, false);

  console.log("SMOKE TEST PASSED ✅");
  console.log(`Active Venues: ${scan.activeVenues}/6 (${scan.venueStatus.map((v) => v.name + ":" + (v.ok ? v.count : "ERR")).join(", ")})`);
  console.log(`Total Markets: ${scan.totalMarkets} | Opportunities: ${scan.opportunities.length} | Backpack Pairs: ${scan.summary.backpackPairsCount} | Actionable >20% Net APR: ${scan.summary.actionableOver20Pct}`);
  console.log("Top 5 Live Opportunities right now:");
  for (const o of scan.opportunities.slice(0, 5)) {
    console.log(`  - ${o.symbol}: Long ${o.long.venueName} (${o.long.rate8hPct}%) / Short ${o.short.venueName} (${o.short.rate8hPct}%) | 8h Spread +${o.spread8hPct}% | Net APR ${o.netApr7dTakerPct}% | BE ${o.breakEvenHoursTaker}h | MinVol $${o.minVol24hUsd.toLocaleString()}`);
  }
  const topBp = scan.opportunities.find((o) => o.hasBackpack);
  if (topBp) {
    console.log(`Top Backpack Pair: ${topBp.symbol} Long ${topBp.long.venueName} / Short ${topBp.short.venueName} | Net APR ${topBp.netApr7dTakerPct}% | BE ${topBp.breakEvenHoursTaker}h`);
  }
} finally {
  proc.kill("SIGTERM");
}
