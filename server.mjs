import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runLiveScan } from "./lib/scanner.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const PORT = Number(process.env.PORT || 3470);
const HOST = process.env.HOST || "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 16_384) throw new Error("Payload too large");
    chunks.push(c);
  }
  return Buffer.concat(chunks).toString("utf8");
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = url.pathname;

    if (pathname === "/api/health" && req.method === "GET") {
      return sendJson(res, 200, { ok: true, service: "perppulse-mvp", now: new Date().toISOString() });
    }

    if (pathname === "/api/scan" && req.method === "GET") {
      const force = url.searchParams.get("force") === "1";
      const data = await runLiveScan(force);
      return sendJson(res, 200, data);
    }

    if (pathname === "/api/license/verify" && req.method === "POST") {
      const raw = await readBody(req);
      let parsed = {};
      try { parsed = JSON.parse(raw || "{}"); } catch {}
      const key = String(parsed.key || "").trim().toUpperCase();
      // Local demo/test key; on deploy, swap this branch to call Gumroad / Lemon Squeezy license verify API
      const valid = key === "DEMO-PRO-2026" || /^PP-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key);
      return sendJson(res, 200, {
        valid,
        tier: valid ? "pro" : "free",
        mode: key === "DEMO-PRO-2026" ? "demo" : "live_format",
        message: valid
          ? "Pro unlocked! All 120+ pairs, CSV export & Webhook Alert Builder are now active."
          : "Invalid key. Use DEMO-PRO-2026 to preview Pro locally, or enter your Lemon Squeezy / Gumroad key.",
      });
    }

    // Serve static files from public/
    const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, "");
    const fullPath = path.join(PUBLIC_DIR, safePath);
    if (!fullPath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }

    const content = await fs.readFile(fullPath);
    const ext = path.extname(fullPath);
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(content);
  } catch (err) {
    if (err.code === "ENOENT") {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not Found");
    }
    console.error("[PerpPulse Error]", err);
    sendJson(res, 500, { error: "Internal Server Error", detail: err.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`PerpPulse MVP listening on http://${HOST}:${PORT}`);
});
