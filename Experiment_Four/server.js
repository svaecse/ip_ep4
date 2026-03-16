const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

// MIME type map
const MIME_TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain",
  ".pdf": "application/pdf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || "application/octet-stream";
}

function serveFile(res, filePath) {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/html" });
      res.end(generate404());
      return;
    }

    const mimeType = getMimeType(filePath);
    res.writeHead(200, {
      "Content-Type": mimeType,
      "Content-Length": stats.size,
      "Cache-Control": "no-cache",
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
    stream.on("error", () => {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("Internal Server Error");
    });
  });
}

function generate404() {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>404 Not Found</title>
<style>
  body { font-family: monospace; background: #0d0d0d; color: #ff4444; 
         display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
  h1 { font-size: 4rem; } p { color: #888; }
  a { color: #4af; }
</style></head>
<body><div style="text-align:center">
  <h1>404</h1><p>The file you requested was not found.</p>
  <a href="/">← Back to Home</a>
</div></body></html>`;
}

// ── API routes ──────────────────────────────────────────────────────────────
function handleAPI(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const route = url.pathname;

  res.setHeader("Content-Type", "application/json");

  if (route === "/api/status" && req.method === "GET") {
    res.writeHead(200);
    res.end(JSON.stringify({
      status: "running",
      uptime: process.uptime().toFixed(2) + "s",
      time: new Date().toISOString(),
      nodeVersion: process.version,
      memoryMB: (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2),
    }));
    return true;
  }

  if (route === "/api/files" && req.method === "GET") {
    fs.readdir(PUBLIC_DIR, (err, files) => {
      if (err) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: "Could not read directory" }));
        return;
      }
      const list = files.map((f) => {
        const fp = path.join(PUBLIC_DIR, f);
        const stat = fs.statSync(fp);
        return { name: f, size: stat.size, modified: stat.mtime };
      });
      res.writeHead(200);
      res.end(JSON.stringify({ files: list, count: list.length }));
    });
    return true;
  }

  if (route === "/api/echo" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body);
        res.writeHead(200);
        res.end(JSON.stringify({ echo: parsed, timestamp: Date.now() }));
      } catch {
        res.writeHead(400);
        res.end(JSON.stringify({ error: "Invalid JSON" }));
      }
    });
    return true;
  }

  return false;
}

// ── Request handler ─────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(url.pathname);

  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${pathname}`);

  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // Try API routes first
  if (pathname.startsWith("/api/")) {
    if (!handleAPI(req, res)) {
      res.writeHead(404);
      res.end(JSON.stringify({ error: "API route not found" }));
    }
    return;
  }

  // Serve static files
  let filePath = path.join(PUBLIC_DIR, pathname);

  // Default to index.html for directory requests
  if (pathname.endsWith("/") || pathname === "") {
    filePath = path.join(PUBLIC_DIR, "index.html");
  }

  // Prevent path traversal attacks
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("403 Forbidden");
    return;
  }

  serveFile(res, filePath);
});

server.listen(PORT, () => {
  console.log("╔════════════════════════════════════════╗");
  console.log(`║  Static HTTP Server running             ║`);
  console.log(`║  http://localhost:${PORT}                  ║`);
  console.log(`║  Serving: ./public/                     ║`);
  console.log("╚════════════════════════════════════════╝");
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use.`);
  } else {
    console.error("Server error:", err);
  }
  process.exit(1);
});
