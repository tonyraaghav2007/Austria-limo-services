const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const dataDir = path.join(root, "data");
const requestsFile = path.join(dataDir, "requests.json");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2"
};

function readStoredRequests() {
  try {
    if (!fs.existsSync(requestsFile)) return [];
    const raw = fs.readFileSync(requestsFile, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function writeStoredRequests(list) {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(requestsFile, JSON.stringify(list, null, 2), "utf8");
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, callback) {
  let body = "";
  let tooLarge = false;
  req.on("data", (chunk) => {
    body += chunk;
    if (body.length > 65536) {
      tooLarge = true;
      req.destroy();
    }
  });
  req.on("end", () => {
    if (tooLarge) return callback(new Error("Payload too large"));
    try {
      callback(null, JSON.parse(body || "{}"));
    } catch (err) {
      callback(err);
    }
  });
}

function handleApiRequests(req, res, urlObj) {
  if (req.method === "GET") {
    return sendJson(res, 200, readStoredRequests());
  }

  if (req.method === "POST") {
    return readJsonBody(req, (err, payload) => {
      if (err || !payload || typeof payload !== "object") {
        return sendJson(res, 400, { error: "Invalid request payload" });
      }
      const list = readStoredRequests();
      const record = {
        ...payload,
        id: payload.id || "ALS-" + Math.floor(100000 + Math.random() * 900000),
        createdAt: payload.createdAt || new Date().toISOString(),
        status: payload.status || "Pending"
      };
      const filtered = list.filter((item) => item.id !== record.id);
      filtered.unshift(record);
      writeStoredRequests(filtered);
      return sendJson(res, 201, record);
    });
  }

  if (req.method === "PATCH") {
    return readJsonBody(req, (err, payload) => {
      if (err || !payload || !payload.id || !payload.status) {
        return sendJson(res, 400, { error: "Missing id or status" });
      }
      const list = readStoredRequests();
      const updated = list.map((item) =>
        item.id === payload.id ? { ...item, status: String(payload.status) } : item
      );
      writeStoredRequests(updated);
      return sendJson(res, 200, { ok: true });
    });
  }

  if (req.method === "DELETE") {
    const id = urlObj.searchParams.get("id");
    if (!id) {
      return sendJson(res, 400, { error: "Missing id parameter" });
    }
    if (id === "all") {
      writeStoredRequests([]);
      return sendJson(res, 200, { ok: true });
    }
    const list = readStoredRequests().filter((item) => item.id !== id);
    writeStoredRequests(list);
    return sendJson(res, 200, { ok: true });
  }

  res.writeHead(405, { "Content-Type": "text/plain" });
  res.end("Method Not Allowed");
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url || "/", "http://127.0.0.1");

  if (urlObj.pathname === "/api/requests") {
    return handleApiRequests(req, res, urlObj);
  }

  const urlPath = decodeURIComponent(urlObj.pathname);
  const relPath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  let filePath = path.resolve(root, relPath);

  const rel = path.relative(root, filePath);
  if (rel.startsWith("..") || path.isAbsolute(rel) || rel.startsWith("data" + path.sep) || rel === "data") {
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (!err && stats.isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }
    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not Found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
      res.end(data);
    });
  });
});

function listenOnPort(port) {
  server.once("error", (err) => {
    if (err.code === "EADDRINUSE" && port < 8100) {
      listenOnPort(port + 1);
    } else {
      console.error(err);
      process.exit(1);
    }
  });
  server.listen(port, "127.0.0.1", () => {
    console.log(`Server running at http://localhost:${port}/`);
  });
}

listenOnPort(Number(process.env.PORT) || 8080);
