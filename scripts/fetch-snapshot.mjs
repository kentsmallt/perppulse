#!/usr/bin/env node
// Generates public/data/snapshot.json and syncs static site to docs/ for GitHub Pages
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runLiveScan } from "../lib/scanner.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
const docsDir = path.resolve(__dirname, "../docs");

function syncStaticToDocs(jsonStr) {
  fs.mkdirSync(path.join(docsDir, "data"), { recursive: true });
  for (const f of ["index.html", "styles.css", "app.js"]) {
    fs.copyFileSync(path.join(publicDir, f), path.join(docsDir, f));
  }
  fs.writeFileSync(path.join(docsDir, "data", "snapshot.json"), jsonStr, "utf8");
  fs.writeFileSync(path.join(docsDir, ".nojekyll"), "", "utf8");
}

async function main() {
  const t0 = Date.now();
  const payload = await runLiveScan(true);
  const enriched = {
    ...payload,
    source: process.env.GITHUB_ACTIONS ? "github-actions-snapshot" : "live-snapshot",
    generatedInMs: Date.now() - t0,
  };

  if (enriched.activeVenues < 3) {
    console.error(`Too few active venues (${enriched.activeVenues}/6). Aborting snapshot overwrite.`);
    process.exit(1);
  }

  const jsonStr = JSON.stringify(enriched, null, 2) + "\n";
  fs.mkdirSync(path.join(publicDir, "data"), { recursive: true });
  fs.writeFileSync(path.join(publicDir, "data", "snapshot.json"), jsonStr, "utf8");
  syncStaticToDocs(jsonStr);

  console.log(
    `[PerpPulse Snapshot] OK — ${enriched.activeVenues}/6 venues, ${enriched.totalMarkets} markets, ` +
    `${enriched.opportunities.length} opportunities (${enriched.summary.backpackPairsCount} Backpack), ` +
    `top: ${enriched.summary.topSymbol} (+${enriched.summary.topNetAprPct}% Net APR) in ${enriched.generatedInMs}ms`
  );
}

main().catch((err) => {
  console.error("[PerpPulse Snapshot] Fatal error:", err);
  process.exit(1);
});
