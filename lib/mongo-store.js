const { MongoClient } = require('mongodb');
const {
  CAMPUS_LOCATIONS,
  createSeedOrders,
  pickRunner
} = require('./zwinkit-core');

const clientCache = new Map();

async function getDb(uri, dbName = 'zwinkit') {
  if (!clientCache.has(uri)) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 3500,
      connectTimeoutMS: 3500
    });
    const promise = client.connect().then(async (connected) => {
      const db = connected.db(dbName);
      await ensureSeeded(db);
      return { client: connected, db };
    });
    clientCache.set(uri, promise);
  }
  try {
    return await clientCache.get(uri);
  } catch (err) {
    clientCache.delete(uri);
    throw err;
  }
}

async function ensureSeeded(db) {
  const ordersCol = db.collection('orders');
  const countersCol = db.collection('counters');

  await ordersCol.createIndex({ id: 1 }, { unique: true });
  await ordersCol.createIndex({ createdAt: -1 });

  const existingCount = await ordersCol.countDocuments();
  if (existingCount === 0) {
    await ordersCol.insertMany(createSeedOrders());
  }

  await countersCol.updateOne(
    { _id: 'orderSeq' },
    { $setOnInsert: { seq: 1044 } },
    { upsert: true }
  );
}

async function nextOrderSeq(db) {
  const res = await db.collection('counters').findOneAndUpdate(
    { _id: 'orderSeq' },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return res?.seq || res?.value?.seq || Math.floor(1050 + Math.random() * 900);
}

async function listOrders(db) {
  return db
    .collection('orders')
    .find({}, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .limit(60)
    .toArray();
}

async function insertOrder(db, order) {
  await db.collection('orders').insertOne({ ...order });
  return order;
}

async function insertRushOrders(db, templates) {
  const nowIso = new Date().toISOString();
  const created = [];
  for (const tpl of templates) {
    const seq = await nextOrderSeq(db);
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === tpl.locationId) || CAMPUS_LOCATIONS[0];
    created.push({
      id: `ZWK-${seq}`,
      kind: tpl.kind,
      studentName: tpl.studentName,
      studentPhone: tpl.studentPhone,
      locationId: tpl.locationId,
      locationName: tpl.fulfillment === 'pickup' ? 'Sandip Xerox Hub (Self-Pickup)' : loc.name,
      roomNote: tpl.roomNote,
      fulfillment: tpl.fulfillment,
      status: 'placed',
      vendorName: tpl.vendorName,
      items: tpl.items,
      printSpec: tpl.printSpec || undefined,
      deliveryFee: tpl.deliveryFee,
      discount: 0,
      total: tpl.total,
      paymentMethod: 'UPI',
      runner: pickRunner(seq),
      etaMins: tpl.fulfillment === 'pickup' ? 10 : loc.zwinkitEtaMins,
      createdAt: nowIso,
      updatedAt: nowIso
    });
  }
  await db.collection('orders').insertMany(created.map((o) => ({ ...o })));
  return created;
}

async function setOrderStatus(db, orderId, status) {
  const update = {
    $set: {
      status,
      updatedAt: new Date().toISOString(),
      ...(status === 'completed' || status === 'ready_for_pickup' ? { etaMins: 0 } : {})
    }
  };
  const res = await db.collection('orders').findOneAndUpdate(
    { id: orderId },
    update,
    { returnDocument: 'after', projection: { _id: 0 } }
  );
  return res?.id ? res : res?.value || null;
}

module.exports = {
  getDb,
  nextOrderSeq,
  listOrders,
  insertOrder,
  insertRushOrders,
  setOrderStatus
};
