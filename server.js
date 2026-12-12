const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const root = __dirname;
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(root, "data");
const requestsFile = path.join(dataDir, "requests.json");

const SALT = "ALS_WKO_2026_VIENNA";
const DEFAULT_ID_HASH = Buffer.from(
  "63ce222ad04a473a400f56e01f47c3398e45b330cc5cf3da1471c615928248c4",
  "hex"
);
const DEFAULT_PW_HASH = Buffer.from(
  "83e693a63fcb7bcaa34aabd256f23a78eaa096cba42f6b09e90ab8ba57982f65",
  "hex"
);

const EXPECTED_ID_HASH = process.env.ADMIN_ID
  ? hashValue(process.env.ADMIN_ID.trim())
  : DEFAULT_ID_HASH;
const EXPECTED_PW_HASH = process.env.ADMIN_PASSWORD
  ? hashValue(process.env.ADMIN_PASSWORD)
  : DEFAULT_PW_HASH;

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto
    .createHash("sha256")
    .update(`${SALT}:${EXPECTED_ID_HASH.toString("hex")}:${EXPECTED_PW_HASH.toString("hex")}`)
    .digest("hex");

const SESSION_COOKIE = "als_dispatch_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || "").replace(/\/+$/, "");
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || "";
const UPSTASH_KEY = "als_tour_requests";
const WEBHOOK_URL = process.env.WEBHOOK_URL || "";

const BLOCKED_FILES = new Set(["server.js", "package.json", "package-lock.json", "render.yaml", "README.md"]);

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

function hashValue(val) {
  return crypto.createHash("sha256").update(`${SALT}:${val}`).digest();
}

function signSessionToken(expiresAt) {
  const payload = Buffer.from(JSON.stringify({ exp: expiresAt })).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return Boolean(parsed && typeof parsed.exp === "number" && parsed.exp > Date.now());
  } catch (_) {
    return false;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const map = {};
  header.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        map[k] = decodeURIComponent(v);
      } catch (_) {
        map[k] = v;
      }
    }
  });
  return map;
}

function isAuthenticated(req) {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[SESSION_COOKIE]);
}

function isHttpsRequest(req) {
  const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  return proto === "https" || Boolean(req.socket && req.socket.encrypted);
}

function buildCookieHeader(req, value, maxAgeSeconds) {
  const parts = [
    `${SESSION_COOKIE}=${value}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/"
  ];
  if (typeof maxAgeSeconds === "number") {
    parts.push(`Max-Age=${maxAgeSeconds}`);
  }
  if (isHttpsRequest(req)) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

function readLocalRequests() {
  try {
    if (!fs.existsSync(requestsFile)) return [];
    const raw = fs.readFileSync(requestsFile, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function writeLocalRequests(list) {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(requestsFile, JSON.stringify(list, null, 2), "utf8");
}

async function readStoredRequests() {
  if (UPSTASH_URL && UPSTASH_TOKEN && typeof fetch === "function") {
    try {
      const res = await fetch(`${UPSTASH_URL}/get/${encodeURIComponent(UPSTASH_KEY)}`, {
        headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }
      });
      if (res.ok) {
        const json = await res.json();
        if (json && typeof json.result === "string") {
          const parsed = JSON.parse(json.result);
          if (Array.isArray(parsed)) return parsed;
        }
        return [];
      }
    } catch (err) {
      console.error("Upstash read failed, falling back to local file:", err.message);
    }
  }
  return readLocalRequests();
}

async function writeStoredRequests(list) {
  writeLocalRequests(list);
  if (UPSTASH_URL && UPSTASH_TOKEN && typeof fetch === "function") {
    try {
      await fetch(`${UPSTASH_URL}/set/${encodeURIComponent(UPSTASH_KEY)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${UPSTASH_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(JSON.stringify(list))
      });
    } catch (err) {
      console.error("Upstash write failed:", err.message);
    }
  }
}

function notifyWebhook(record) {
  if (!WEBHOOK_URL || typeof fetch !== "function") return;
  const summary =
    `New Austria Limo Request (${record.id}): ${record.name} | ` +
    `${record.routeShort || record.routeLabel} | ${record.vehicleName} | ` +
    `${record.priceLabel} | ${record.date} ${record.time} | ${record.phone}`;

  fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: summary, content: summary, request: record })
  }).catch((err) => {
    console.error("Webhook notification failed:", err.message);
  });
}

function sendJson(res, statusCode, payload, extraHeaders) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...(extraHeaders || {})
  });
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

function handleAdminAuth(req, res, pathname) {
  if (pathname === "/api/admin/session" && req.method === "GET") {
    return sendJson(res, 200, { authenticated: isAuthenticated(req) });
  }

  if (pathname === "/api/admin/login" && req.method === "POST") {
    return readJsonBody(req, (err, payload) => {
      if (err || !payload || typeof payload !== "object") {
        return sendJson(res, 400, { error: "Invalid credentials payload" });
      }
      const idHash = hashValue(String(payload.id || "").trim());
      const pwHash = hashValue(String(payload.password || ""));
      const idOk = idHash.length === EXPECTED_ID_HASH.length && crypto.timingSafeEqual(idHash, EXPECTED_ID_HASH);
      const pwOk = pwHash.length === EXPECTED_PW_HASH.length && crypto.timingSafeEqual(pwHash, EXPECTED_PW_HASH);

      if (!idOk || !pwOk) {
        return sendJson(res, 401, { error: "Unauthorized" });
      }

      const token = signSessionToken(Date.now() + SESSION_TTL_MS);
      return sendJson(
        res,
        200,
        { ok: true },
        { "Set-Cookie": buildCookieHeader(req, token, Math.floor(SESSION_TTL_MS / 1000)) }
      );
    });
  }

  if (pathname === "/api/admin/logout" && req.method === "POST") {
    return sendJson(
      res,
      200,
      { ok: true },
      { "Set-Cookie": buildCookieHeader(req, "", 0) }
    );
  }

  res.writeHead(405, { "Content-Type": "text/plain" });
  res.end("Method Not Allowed");
}

function handleApiRequests(req, res, urlObj) {
  if (req.method === "POST") {
    return readJsonBody(req, async (err, payload) => {
      if (err || !payload || typeof payload !== "object") {
        return sendJson(res, 400, { error: "Invalid request payload" });
      }
      const list = await readStoredRequests();
      const record = {
        ...payload,
        id: payload.id || "ALS-" + Math.floor(100000 + Math.random() * 900000),
        createdAt: payload.createdAt || new Date().toISOString(),
        status: payload.status || "Pending"
      };
      const filtered = list.filter((item) => item.id !== record.id);
      filtered.unshift(record);
      await writeStoredRequests(filtered);
      notifyWebhook(record);
      return sendJson(res, 201, record);
    });
  }

  if (!isAuthenticated(req)) {
    return sendJson(res, 401, { error: "Authentication required" });
  }

  if (req.method === "GET") {
    return readStoredRequests().then((list) => sendJson(res, 200, list));
  }

  if (req.method === "PATCH") {
    return readJsonBody(req, async (err, payload) => {
      if (err || !payload || !payload.id || !payload.status) {
        return sendJson(res, 400, { error: "Missing id or status" });
      }
      const list = await readStoredRequests();
      const updated = list.map((item) =>
        item.id === payload.id ? { ...item, status: String(payload.status) } : item
      );
      await writeStoredRequests(updated);
      return sendJson(res, 200, { ok: true });
    });
  }

  if (req.method === "DELETE") {
    const id = urlObj.searchParams.get("id");
    if (!id) {
      return sendJson(res, 400, { error: "Missing id parameter" });
    }
    return readStoredRequests().then(async (list) => {
      const next = id === "all" ? [] : list.filter((item) => item.id !== id);
      await writeStoredRequests(next);
      return sendJson(res, 200, { ok: true });
    });
  }

  res.writeHead(405, { "Content-Type": "text/plain" });
  res.end("Method Not Allowed");
}

function isProtectedPath(rel) {
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return true;
  const normalized = rel.replace(/\\/g, "/");
  const segments = normalized.split("/");
  if (segments.some((seg) => seg.startsWith("."))) return true;
  if (segments[0] === "data") return true;
  if (BLOCKED_FILES.has(normalized)) return true;
  return false;
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url || "/", "http://127.0.0.1");

  if (urlObj.pathname === "/healthz") {
    return sendJson(res, 200, { ok: true, status: "healthy" });
  }

  if (urlObj.pathname.startsWith("/api/admin/")) {
    return handleAdminAuth(req, res, urlObj.pathname);
  }

  if (urlObj.pathname === "/api/requests") {
    return handleApiRequests(req, res, urlObj);
  }

  const urlPath = decodeURIComponent(urlObj.pathname);
  const relPath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const filePath = path.resolve(root, relPath);
  const rel = path.relative(root, filePath);

  if (isProtectedPath(rel)) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (err, stats) => {
    const targetPath = !err && stats.isDirectory() ? path.join(filePath, "index.html") : filePath;
    fs.readFile(targetPath, (readErr, data) => {
      if (readErr) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not Found");
        return;
      }
      const ext = path.extname(targetPath).toLowerCase();
      res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
      res.end(data);
    });
  });
});

const host = process.env.HOST || "0.0.0.0";
const explicitPort = process.env.PORT ? Number(process.env.PORT) : null;

function listenOnPort(port) {
  server.once("error", (err) => {
    if (!explicitPort && err.code === "EADDRINUSE" && port < 8100) {
      listenOnPort(port + 1);
    } else {
      console.error(err);
      process.exit(1);
    }
  });
  server.listen(port, host, () => {
    console.log(`Server running at http://${host === "0.0.0.0" ? "localhost" : host}:${port}/`);
  });
}

listenOnPort(explicitPort || 8080);
