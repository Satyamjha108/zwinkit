const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const {
  CAMPUS_LOCATIONS,
  ALLOWED_STATUSES,
  pickRunner,
  createSeedOrders,
  computeMetrics,
  buildCartOrderObject,
  buildPrintOrderObject,
  buildRushOrderTemplates,
  getCatalogPayload
} = require('./lib/zwinkit-core');
const mongoStore = require('./lib/mongo-store');

const app = express();
app.disable('x-powered-by');

const PORT = Number(process.env.PORT ?? 3456);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/zwinkit';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const SILENT_LOGS = process.env.LOG_SILENT === '1';

const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = Math.max(1, Number(process.env.RATE_LIMIT_MAX) || 120);
const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;
const IDEMPOTENCY_MAX_ENTRIES = 500;
const METRICS_WINDOW_SIZE = 1000;
const COMPRESSION_MIN_BYTES = 1024;

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR || path.join(__dirname, 'uploads'));

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (IS_PRODUCTION) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Request ID propagation, structured JSON logging, and rolling latency metrics
const metricsState = {
  requestCount: 0,
  status4xx: 0,
  status5xx: 0,
  latenciesMs: []
};

function computePercentile(sortedValues, percentile) {
  if (sortedValues.length === 0) return 0;
  const idx = Math.ceil((percentile / 100) * sortedValues.length) - 1;
  return Number(sortedValues[Math.max(0, Math.min(sortedValues.length - 1, idx))].toFixed(2));
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

app.use((req, res, next) => {
  const incomingId = req.headers['x-request-id'];
  const requestId =
    typeof incomingId === 'string' && /^[a-zA-Z0-9._-]{1,128}$/.test(incomingId.trim())
      ? incomingId.trim()
      : crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startNs = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    metricsState.requestCount += 1;
    if (res.statusCode >= 400 && res.statusCode < 500) metricsState.status4xx += 1;
    if (res.statusCode >= 500) metricsState.status5xx += 1;
    metricsState.latenciesMs.push(durationMs);
    if (metricsState.latenciesMs.length > METRICS_WINDOW_SIZE) {
      metricsState.latenciesMs.shift();
    }

    if (!SILENT_LOGS) {
      const entry = {
        timestamp: new Date().toISOString(),
        requestId,
        method: req.method,
        path: req.originalUrl || req.url,
        status: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        ip: getClientIp(req)
      };
      console.log(JSON.stringify(entry));
    }
  });

  next();
});

// Built-in Brotli/gzip compression for JSON/text responses >= 1KB
const COMPRESSIBLE_CONTENT_TYPE = /^(?:text\/|application\/(?:json|javascript|xml|x-javascript)|image\/svg\+xml)/i;

function pickEncoding(acceptEncodingHeader) {
  if (typeof acceptEncodingHeader !== 'string') return null;
  const lower = acceptEncodingHeader.toLowerCase();
  if (/\bbr\b/.test(lower) && typeof zlib.brotliCompressSync === 'function') return 'br';
  if (/\bgzip\b/.test(lower)) return 'gzip';
  return null;
}

app.use((req, res, next) => {
  if (req.method === 'HEAD') return next();
  const encoding = pickEncoding(req.headers['accept-encoding']);
  if (!encoding) return next();

  const originalSend = res.send.bind(res);
  res.send = function compressedSend(body) {
    if (res.headersSent || res.getHeader('Content-Encoding')) {
      return originalSend(body);
    }

    let payload = null;
    if (Buffer.isBuffer(body)) {
      payload = body;
    } else if (typeof body === 'string') {
      payload = Buffer.from(body, 'utf8');
    } else if (body !== undefined && body !== null && typeof body === 'object') {
      payload = Buffer.from(JSON.stringify(body), 'utf8');
      if (!res.getHeader('Content-Type')) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
    }

    const contentType = String(res.getHeader('Content-Type') || '');
    if (
      !payload ||
      payload.length < COMPRESSION_MIN_BYTES ||
      !COMPRESSIBLE_CONTENT_TYPE.test(contentType)
    ) {
      return originalSend(body);
    }

    const compressed =
      encoding === 'br'
        ? zlib.brotliCompressSync(payload)
        : zlib.gzipSync(payload);

    res.setHeader('Content-Encoding', encoding);
    res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('Content-Length', compressed.length);
    return originalSend(compressed);
  };

  next();
});

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Sliding-window in-memory rate limiter for /api/*
const rateLimitBuckets = new Map();

function pruneRateLimitBuckets(now) {
  for (const [ip, timestamps] of rateLimitBuckets.entries()) {
    const active = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    if (active.length === 0) {
      rateLimitBuckets.delete(ip);
    } else {
      rateLimitBuckets.set(ip, active);
    }
  }
}

app.use('/api', (req, res, next) => {
  const now = Date.now();
  const ip = getClientIp(req);

  if (rateLimitBuckets.size > 2000) {
    pruneRateLimitBuckets(now);
  }

  const timestamps = (rateLimitBuckets.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX));

  if (timestamps.length >= RATE_LIMIT_MAX) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
    res.setHeader('X-RateLimit-Remaining', '0');
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      error: 'Too many requests. Please try again later.',
      retryAfterSeconds: retryAfterSec
    });
  }

  timestamps.push(now);
  rateLimitBuckets.set(ip, timestamps);
  res.setHeader('X-RateLimit-Remaining', String(Math.max(0, RATE_LIMIT_MAX - timestamps.length)));
  next();
});

// In-memory Idempotency-Key cache (TTL 10 minutes, max 500 entries)
const idempotencyCache = new Map();

function getIdempotencyEntry(key) {
  if (!key) return null;
  const entry = idempotencyCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > IDEMPOTENCY_TTL_MS) {
    idempotencyCache.delete(key);
    return null;
  }
  return entry;
}

function setIdempotencyEntry(key, statusCode, body) {
  if (!key) return;
  const now = Date.now();
  for (const [k, v] of idempotencyCache.entries()) {
    if (now - v.createdAt > IDEMPOTENCY_TTL_MS) {
      idempotencyCache.delete(k);
    }
  }
  while (idempotencyCache.size >= IDEMPOTENCY_MAX_ENTRIES) {
    const oldestKey = idempotencyCache.keys().next().value;
    if (oldestKey === undefined) break;
    idempotencyCache.delete(oldestKey);
  }
  idempotencyCache.set(key, { statusCode, body, createdAt: now });
}

function readIdempotencyKey(req) {
  const raw = req.headers['idempotency-key'];
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 256) return null;
  return `${req.method}:${req.path}:${trimmed}`;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const base = path
      .basename(file.originalname, path.extname(file.originalname))
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 40) || 'document';
    cb(null, `${Date.now()}-${base}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.png', '.jpg', '.jpeg', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) return cb(null, true);
    cb(new Error('Unsupported file format. Please upload PDF, DOCX, PPTX, PNG, JPG, or TXT.'));
  }
});

function writeFallbackStore(store) {
  const serialized = JSON.stringify(store, null, 2);
  const tmpPath = path.join(DATA_DIR, `.store.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`);
  fs.writeFileSync(tmpPath, serialized, 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function readFallbackStore() {
  if (!fs.existsSync(STORE_PATH)) {
    const seed = { nextOrderNum: 1045, orders: createSeedOrders() };
    writeFallbackStore(seed);
    return seed;
  }
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch {
    const seed = { nextOrderNum: 1045, orders: createSeedOrders() };
    writeFallbackStore(seed);
    return seed;
  }
}

async function resolveDb() {
  try {
    const { db } = await mongoStore.getDb(MONGODB_URI);
    return db;
  } catch {
    return null;
  }
}

function parsePagination(query) {
  const rawPage = Number.parseInt(query?.page, 10);
  const rawLimit = Number.parseInt(query?.limit, 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(100, rawLimit) : 50;
  return { page, limit };
}

function paginateItems(items, { page, limit }) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const offset = (page - 1) * limit;
  const paged = items.slice(offset, offset + limit);
  return {
    items: paged,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  };
}

app.get('/api/health', async (_req, res) => {
  const db = await resolveDb();
  res.json({
    ok: true,
    runtime: 'nodejs-express',
    database: db ? 'mongodb' : 'json-fallback'
  });
});

app.get('/api/metrics', (_req, res) => {
  const sorted = [...metricsState.latenciesMs].sort((a, b) => a - b);
  res.json({
    requestCount: metricsState.requestCount,
    status4xx: metricsState.status4xx,
    status5xx: metricsState.status5xx,
    windowSize: sorted.length,
    latencyMs: {
      p50: computePercentile(sorted, 50),
      p95: computePercentile(sorted, 95),
      p99: computePercentile(sorted, 99)
    },
    uptimeSeconds: Math.round(process.uptime()),
    memoryRssBytes: process.memoryUsage().rss
  });
});

app.get('/api/catalog', (_req, res) => {
  res.json(getCatalogPayload());
});

app.get('/api/orders', async (req, res) => {
  const paging = parsePagination(req.query);
  const db = await resolveDb();
  if (db) {
    const allOrders = await mongoStore.listOrders(db);
    const { items, pagination } = paginateItems(allOrders, paging);
    return res.json({ orders: items, metrics: computeMetrics(allOrders), pagination, database: 'mongodb' });
  }
  const store = readFallbackStore();
  const { items, pagination } = paginateItems(store.orders, paging);
  res.json({ orders: items, metrics: computeMetrics(store.orders), pagination, database: 'json-fallback' });
});

app.post('/api/orders', async (req, res) => {
  const idemKey = readIdempotencyKey(req);
  const cached = getIdempotencyEntry(idemKey);
  if (cached) {
    res.setHeader('X-Idempotency-Replay', 'true');
    return res.status(cached.statusCode).json(cached.body);
  }

  const db = await resolveDb();
  if (db) {
    const seq = await mongoStore.nextOrderSeq(db);
    const result = buildCartOrderObject(req.body, seq);
    if (result.error) return res.status(400).json({ error: result.error });
    await mongoStore.insertOrder(db, result.order);
    const responseBody = { order: result.order };
    setIdempotencyEntry(idemKey, 201, responseBody);
    return res.status(201).json(responseBody);
  }

  const store = readFallbackStore();
  const result = buildCartOrderObject(req.body, store.nextOrderNum++);
  if (result.error) return res.status(400).json({ error: result.error });
  store.orders.unshift(result.order);
  writeFallbackStore(store);
  const responseBody = { order: result.order };
  setIdempotencyEntry(idemKey, 201, responseBody);
  res.status(201).json(responseBody);
});

app.post('/api/print-jobs', (req, res) => {
  const idemKey = readIdempotencyKey(req);
  const cached = getIdempotencyEntry(idemKey);
  if (cached) {
    res.setHeader('X-Idempotency-Replay', 'true');
    return res.status(cached.statusCode).json(cached.body);
  }

  upload.single('document')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });

    const fileLabel = req.file ? req.file.originalname : (req.body?.sampleFileName || 'Campus_Assignment_Demo.pdf');
    const storedFile = req.file ? req.file.filename : null;

    const db = await resolveDb();
    if (db) {
      const seq = await mongoStore.nextOrderSeq(db);
      const result = buildPrintOrderObject({ fields: req.body, fileLabel, storedFile, nextOrderNum: seq });
      if (result.error) return res.status(400).json({ error: result.error });
      await mongoStore.insertOrder(db, result.order);
      const responseBody = { order: result.order };
      setIdempotencyEntry(idemKey, 201, responseBody);
      return res.status(201).json(responseBody);
    }

    const store = readFallbackStore();
    const result = buildPrintOrderObject({ fields: req.body, fileLabel, storedFile, nextOrderNum: store.nextOrderNum++ });
    if (result.error) return res.status(400).json({ error: result.error });
    store.orders.unshift(result.order);
    writeFallbackStore(store);
    const responseBody = { order: result.order };
    setIdempotencyEntry(idemKey, 201, responseBody);
    res.status(201).json(responseBody);
  });
});

app.patch('/api/orders/:id/status', async (req, res) => {
  const { status } = req.body || {};
  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }

  const db = await resolveDb();
  if (db) {
    const order = await mongoStore.setOrderStatus(db, req.params.id, status);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    return res.json({ order });
  }

  const store = readFallbackStore();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  order.status = status;
  order.updatedAt = new Date().toISOString();
  if (status === 'completed' || status === 'ready_for_pickup') order.etaMins = 0;
  writeFallbackStore(store);
  res.json({ order });
});

app.post('/api/simulate-rush', async (_req, res) => {
  const templates = buildRushOrderTemplates();
  const db = await resolveDb();
  if (db) {
    const created = await mongoStore.insertRushOrders(db, templates);
    return res.status(201).json({ createdCount: created.length, orders: created });
  }

  const store = readFallbackStore();
  const nowIso = new Date().toISOString();
  const created = templates.map((tpl) => {
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === tpl.locationId) || CAMPUS_LOCATIONS[0];
    const seq = store.nextOrderNum++;
    return {
      id: `ZWK-${seq}`,
      ...tpl,
      locationName: tpl.fulfillment === 'pickup' ? 'Sandip Xerox Hub (Self-Pickup)' : loc.name,
      status: 'placed',
      discount: 0,
      paymentMethod: 'UPI',
      runner: pickRunner(seq),
      etaMins: tpl.fulfillment === 'pickup' ? 10 : loc.zwinkitEtaMins,
      createdAt: nowIso,
      updatedAt: nowIso
    };
  });
  store.orders = [...created, ...store.orders].slice(0, 60);
  writeFallbackStore(store);
  res.status(201).json({ createdCount: created.length, orders: created });
});

app.get('/api/uploads/:filename', (req, res) => {
  const requested = String(req.params.filename || '');
  if (!requested || requested.includes('/') || requested.includes('\\') || requested.includes('..') || requested.includes('\0')) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }
  const safeName = path.basename(requested);
  const fullPath = path.resolve(UPLOADS_DIR, safeName);
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'Uploaded file not found.' });
  }
  res.download(fullPath);
});

app.get('/app', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'app.html'));
});

app.get('/shopkeeper', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'shopkeeper.html'));
});

app.get('/health', async (_req, res) => {
  const db = await resolveDb();
  res.json({ ok: true, service: 'zwinkit-campus', database: db ? 'mongodb' : 'json-fallback' });
});

// Express error handler — clean JSON without leaking stack traces
app.use((err, req, res, _next) => {
  const isJsonParseError = err instanceof SyntaxError && err.status === 400 && 'body' in err;
  const statusCode = isJsonParseError ? 400 : (Number.isInteger(err.status) ? err.status : 500);
  const message = isJsonParseError
    ? 'Invalid JSON payload.'
    : (statusCode < 500 && err.message ? err.message : 'Internal server error.');

  if (!SILENT_LOGS) {
    console.error(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'error',
      requestId: req.requestId || null,
      method: req.method,
      path: req.originalUrl || req.url,
      status: statusCode,
      error: err.message
    }));
  }

  if (res.headersSent) return;
  res.status(statusCode).json({ error: message, requestId: req.requestId || undefined });
});

function startServer(port = PORT) {
  const server = app.listen(port, async () => {
    const addr = server.address();
    const activePort = addr && typeof addr === 'object' ? addr.port : port;
    const db = await resolveDb();
    if (!SILENT_LOGS) {
      console.log(`Zwinkit Node.js Server running at http://localhost:${activePort} (DB: ${db ? 'MongoDB' : 'JSON fallback'})`);
    }
  });

  // HTTP server timeouts
  server.requestTimeout = 30000;
  server.headersTimeout = 15000;
  server.keepAliveTimeout = 65000;

  // Graceful shutdown
  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (!SILENT_LOGS) {
      console.log(JSON.stringify({ timestamp: new Date().toISOString(), event: 'shutdown_start', signal }));
    }
    const forceExitTimer = setTimeout(() => {
      process.exit(1);
    }, 10000);
    forceExitTimer.unref();

    server.close(() => {
      clearTimeout(forceExitTimer);
      process.exit(0);
    });
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));

  return server;
}

if (require.main === module) {
  startServer(PORT);
}

module.exports = { app, startServer };
