import { getStore } from '@netlify/blobs';
import { MongoClient } from 'mongodb';
import core from '../../lib/zwinkit-core.js';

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
} = core;

const STORE_NAME = 'zwinkit-orders-v1';
const UPLOAD_STORE_NAME = 'zwinkit-print-uploads-v1';
const STATE_KEY = 'orders-state';

const mongoClientCache = new Map();

async function getMongoDb(uri) {
  if (!mongoClientCache.has(uri)) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 6000,
      connectTimeoutMS: 6000
    });
    const promise = client.connect().then(async (connected) => {
      const db = connected.db('zwinkit');
      const ordersCol = db.collection('orders');
      const countersCol = db.collection('counters');
      await ordersCol.createIndex({ id: 1 }, { unique: true });
      await ordersCol.createIndex({ createdAt: -1 });
      if ((await ordersCol.countDocuments()) === 0) {
        await ordersCol.insertMany(createSeedOrders());
      }
      await countersCol.updateOne(
        { _id: 'orderSeq' },
        { $setOnInsert: { seq: 1044 } },
        { upsert: true }
      );
      return db;
    });
    mongoClientCache.set(uri, promise);
  }
  try {
    return await mongoClientCache.get(uri);
  } catch (err) {
    mongoClientCache.delete(uri);
    throw err;
  }
}

async function nextMongoSeq(db) {
  const res = await db.collection('counters').findOneAndUpdate(
    { _id: 'orderSeq' },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return res?.seq || res?.value?.seq || Math.floor(1050 + Math.random() * 900);
}

async function getBlobState() {
  const store = getStore({ name: STORE_NAME, consistency: 'strong' });
  const data = await store.get(STATE_KEY, { type: 'json' });
  if (data && Array.isArray(data.orders)) {
    return { store, state: data };
  }
  const initial = { nextOrderNum: 1045, orders: createSeedOrders() };
  await store.setJSON(STATE_KEY, initial);
  return { store, state: initial };
}

async function getActiveBackend() {
  const mongoUri = Netlify.env.get('MONGODB_URI');
  if (mongoUri) {
    try {
      const db = await getMongoDb(mongoUri);
      return { kind: 'mongodb', db };
    } catch (err) {
      console.error('MongoDB connection failed, falling back to Netlify Blobs:', err.message);
    }
  }
  return { kind: 'netlify-blobs' };
}

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, '') || '/';
  const method = req.method.toUpperCase();

  try {
    if (method === 'GET' && path === '/health') {
      const backend = await getActiveBackend();
      return Response.json({
        ok: true,
        runtime: 'netlify-nodejs-functions',
        database: backend.kind
      });
    }

    if (method === 'GET' && path === '/catalog') {
      return Response.json(getCatalogPayload());
    }

    if (method === 'GET' && path === '/orders') {
      const backend = await getActiveBackend();
      if (backend.kind === 'mongodb') {
        const orders = await backend.db
          .collection('orders')
          .find({}, { projection: { _id: 0 } })
          .sort({ createdAt: -1 })
          .limit(60)
          .toArray();
        return Response.json({ orders, metrics: computeMetrics(orders), database: 'mongodb' });
      }
      const { state } = await getBlobState();
      return Response.json({ orders: state.orders, metrics: computeMetrics(state.orders), database: 'netlify-blobs' });
    }

    if (method === 'POST' && path === '/orders') {
      const body = await req.json();
      const backend = await getActiveBackend();

      if (backend.kind === 'mongodb') {
        const seq = await nextMongoSeq(backend.db);
        const result = buildCartOrderObject(body, seq);
        if (result.error) return Response.json({ error: result.error }, { status: 400 });
        await backend.db.collection('orders').insertOne({ ...result.order });
        return Response.json({ order: result.order }, { status: 201 });
      }

      const { store, state } = await getBlobState();
      const seq = state.nextOrderNum++;
      const result = buildCartOrderObject(body, seq);
      if (result.error) return Response.json({ error: result.error }, { status: 400 });
      state.orders.unshift(result.order);
      state.orders = state.orders.slice(0, 60);
      await store.setJSON(STATE_KEY, state);
      return Response.json({ order: result.order }, { status: 201 });
    }

    if (method === 'POST' && path === '/print-jobs') {
      const form = await req.formData();
      const file = form.get('document');
      const fields = Object.fromEntries(form.entries());
      let storedFile = null;
      let fileLabel = fields.sampleFileName || 'Campus_Assignment_Demo.pdf';

      if (file && typeof file === 'object' && typeof file.arrayBuffer === 'function' && file.size > 0) {
        fileLabel = file.name || 'document.pdf';
        const safeName = fileLabel.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 60);
        storedFile = `${Date.now()}-${safeName}`;
        const uploadStore = getStore({ name: UPLOAD_STORE_NAME, consistency: 'strong' });
        await uploadStore.set(storedFile, await file.arrayBuffer(), {
          metadata: {
            originalName: fileLabel,
            contentType: file.type || 'application/octet-stream'
          }
        });
      }

      const backend = await getActiveBackend();
      if (backend.kind === 'mongodb') {
        const seq = await nextMongoSeq(backend.db);
        const result = buildPrintOrderObject({ fields, fileLabel, storedFile, nextOrderNum: seq });
        if (result.error) return Response.json({ error: result.error }, { status: 400 });
        await backend.db.collection('orders').insertOne({ ...result.order });
        return Response.json({ order: result.order }, { status: 201 });
      }

      const { store, state } = await getBlobState();
      const seq = state.nextOrderNum++;
      const result = buildPrintOrderObject({ fields, fileLabel, storedFile, nextOrderNum: seq });
      if (result.error) return Response.json({ error: result.error }, { status: 400 });
      state.orders.unshift(result.order);
      state.orders = state.orders.slice(0, 60);
      await store.setJSON(STATE_KEY, state);
      return Response.json({ order: result.order }, { status: 201 });
    }

    const statusMatch = path.match(/^\/orders\/([^/]+)\/status$/);
    if (method === 'PATCH' && statusMatch) {
      const orderId = decodeURIComponent(statusMatch[1]);
      const { status } = await req.json();
      if (!ALLOWED_STATUSES.includes(status)) {
        return Response.json({ error: 'Invalid status value.' }, { status: 400 });
      }

      const backend = await getActiveBackend();
      if (backend.kind === 'mongodb') {
        const update = {
          $set: {
            status,
            updatedAt: new Date().toISOString(),
            ...(status === 'completed' || status === 'ready_for_pickup' ? { etaMins: 0 } : {})
          }
        };
        const res = await backend.db.collection('orders').findOneAndUpdate(
          { id: orderId },
          update,
          { returnDocument: 'after', projection: { _id: 0 } }
        );
        const order = res?.id ? res : res?.value || null;
        if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });
        return Response.json({ order });
      }

      const { store, state } = await getBlobState();
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) return Response.json({ error: 'Order not found.' }, { status: 404 });
      order.status = status;
      order.updatedAt = new Date().toISOString();
      if (status === 'completed' || status === 'ready_for_pickup') order.etaMins = 0;
      await store.setJSON(STATE_KEY, state);
      return Response.json({ order });
    }

    if (method === 'POST' && path === '/simulate-rush') {
      const backend = await getActiveBackend();
      const templates = buildRushOrderTemplates();
      const nowIso = new Date().toISOString();

      if (backend.kind === 'mongodb') {
        const created = [];
        for (const tpl of templates) {
          const seq = await nextMongoSeq(backend.db);
          const loc = CAMPUS_LOCATIONS.find((l) => l.id === tpl.locationId) || CAMPUS_LOCATIONS[0];
          created.push({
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
          });
        }
        await backend.db.collection('orders').insertMany(created.map((o) => ({ ...o })));
        return Response.json({ createdCount: created.length, orders: created }, { status: 201 });
      }

      const { store, state } = await getBlobState();
      const created = templates.map((tpl) => {
        const loc = CAMPUS_LOCATIONS.find((l) => l.id === tpl.locationId) || CAMPUS_LOCATIONS[0];
        const seq = state.nextOrderNum++;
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
      state.orders = [...created, ...state.orders].slice(0, 60);
      await store.setJSON(STATE_KEY, state);
      return Response.json({ createdCount: created.length, orders: created }, { status: 201 });
    }

    const uploadMatch = path.match(/^\/uploads\/([^/]+)$/);
    if (method === 'GET' && uploadMatch) {
      const key = decodeURIComponent(uploadMatch[1]);
      const uploadStore = getStore({ name: UPLOAD_STORE_NAME, consistency: 'strong' });
      const entry = await uploadStore.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!entry) return Response.json({ error: 'Uploaded file not found.' }, { status: 404 });
      const originalName = entry.metadata?.originalName || key;
      const contentType = entry.metadata?.contentType || 'application/octet-stream';
      return new Response(entry.data, {
        headers: {
          'content-type': contentType,
          'content-disposition': `attachment; filename="${originalName.replace(/"/g, '')}"`
        }
      });
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  } catch (err) {
    console.error('API Error:', err);
    return Response.json({ error: err.message || 'Server error' }, { status: 500 });
  }
};

export const config = {
  path: ['/api/*']
};
