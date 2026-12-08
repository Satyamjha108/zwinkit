const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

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
const PORT = process.env.PORT || 3456;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/zwinkit';

const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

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

function readFallbackStore() {
  if (!fs.existsSync(STORE_PATH)) {
    const seed = { nextOrderNum: 1045, orders: createSeedOrders() };
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch {
    const seed = { nextOrderNum: 1045, orders: createSeedOrders() };
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeFallbackStore(store) {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

async function resolveDb() {
  try {
    const { db } = await mongoStore.getDb(MONGODB_URI);
    return db;
  } catch {
    return null;
  }
}

app.get('/api/health', async (_req, res) => {
  const db = await resolveDb();
  res.json({
    ok: true,
    runtime: 'nodejs-express',
    database: db ? 'mongodb' : 'json-fallback'
  });
});

app.get('/api/catalog', (_req, res) => {
  res.json(getCatalogPayload());
});

app.get('/api/orders', async (_req, res) => {
  const db = await resolveDb();
  if (db) {
    const orders = await mongoStore.listOrders(db);
    return res.json({ orders, metrics: computeMetrics(orders), database: 'mongodb' });
  }
  const store = readFallbackStore();
  res.json({ orders: store.orders, metrics: computeMetrics(store.orders), database: 'json-fallback' });
});

app.post('/api/orders', async (req, res) => {
  const db = await resolveDb();
  if (db) {
    const seq = await mongoStore.nextOrderSeq(db);
    const result = buildCartOrderObject(req.body, seq);
    if (result.error) return res.status(400).json({ error: result.error });
    await mongoStore.insertOrder(db, result.order);
    return res.status(201).json({ order: result.order });
  }

  const store = readFallbackStore();
  const result = buildCartOrderObject(req.body, store.nextOrderNum++);
  if (result.error) return res.status(400).json({ error: result.error });
  store.orders.unshift(result.order);
  writeFallbackStore(store);
  res.status(201).json({ order: result.order });
});

app.post('/api/print-jobs', (req, res) => {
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
      return res.status(201).json({ order: result.order });
    }

    const store = readFallbackStore();
    const result = buildPrintOrderObject({ fields: req.body, fileLabel, storedFile, nextOrderNum: store.nextOrderNum++ });
    if (result.error) return res.status(400).json({ error: result.error });
    store.orders.unshift(result.order);
    writeFallbackStore(store);
    res.status(201).json({ order: result.order });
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
  const safeName = path.basename(req.params.filename);
  const fullPath = path.join(UPLOADS_DIR, safeName);
  if (!fullPath.startsWith(UPLOADS_DIR) || !fs.existsSync(fullPath)) {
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

app.listen(PORT, async () => {
  const db = await resolveDb();
  console.log(`Zwinkit Node.js Server running at http://localhost:${PORT} (DB: ${db ? 'MongoDB' : 'JSON fallback'})`);
});
