export const CAMPUS_LOCATIONS = [
  { id: 'boys-hostel-a', name: "Boys' Hostel Block A", zone: 'Hostel Zone', distanceKm: 1.8, walkMins: 22, zwinkitEtaMins: 12 },
  { id: 'boys-hostel-b', name: "Boys' Hostel Block B", zone: 'Hostel Zone', distanceKm: 2.0, walkMins: 25, zwinkitEtaMins: 13 },
  { id: 'girls-hostel', name: "Girls' Hostel Complex", zone: 'Hostel Zone', distanceKm: 1.7, walkMins: 21, zwinkitEtaMins: 11 },
  { id: 'soet', name: 'SOET (School of Engineering & Tech)', zone: 'Academic Core', distanceKm: 0.9, walkMins: 12, zwinkitEtaMins: 8 },
  { id: 'socse', name: 'SOCSE (Computer Science Block)', zone: 'Academic Core', distanceKm: 1.1, walkMins: 14, zwinkitEtaMins: 9 },
  { id: 'sitrc', name: 'SITRC Engineering Building', zone: 'Foundation Wing', distanceKm: 1.4, walkMins: 17, zwinkitEtaMins: 10 },
  { id: 'siem', name: 'SIEM Building', zone: 'Foundation Wing', distanceKm: 1.5, walkMins: 18, zwinkitEtaMins: 10 },
  { id: 'sops', name: 'SOPS (Pharmacy Block)', zone: 'Academic East', distanceKm: 1.2, walkMins: 15, zwinkitEtaMins: 9 },
  { id: 'sol', name: 'SOL (School of Law)', zone: 'Academic West', distanceKm: 1.3, walkMins: 16, zwinkitEtaMins: 10 },
  { id: 'central-library', name: 'Central Library & Reading Hall', zone: 'Campus Hub', distanceKm: 0.7, walkMins: 9, zwinkitEtaMins: 7 },
  { id: 'sports-ground', name: 'University Sports Complex', zone: 'Recreation Zone', distanceKm: 1.6, walkMins: 20, zwinkitEtaMins: 11 }
];

export const VENDORS = [
  { id: 'main-canteen', name: 'Sandip Main Canteen', type: 'Food & Mess Alternative', eta: '12-15 mins', rating: 4.7, location: 'Near Central Quad', badge: 'Popular Mess Skipper' },
  { id: 'sitrc-cafe', name: 'SITRC Hangout Café', type: 'Fast Food & Shakes', eta: '10-14 mins', rating: 4.6, location: 'SITRC Courtyard', badge: 'Student Favorite' },
  { id: 'campus-mart', name: 'Mahiravani Quick Mart', type: 'Snacks, Drinks & Stationery', eta: '8-12 mins', rating: 4.8, location: 'Main Gate Arcade', badge: '10-Min Drop' },
  { id: 'xerox-hub', name: 'Sandip Xerox & Print Studio', type: 'Printouts, Binding & Records', eta: '10 mins ready', rating: 4.9, location: 'Beside Central Library', badge: 'Zero-Queue Print' },
  { id: 'night-canteen', name: 'Hostel Night Canteen', type: 'Late-Night Cravings (8 PM - 1 AM)', eta: '8-10 mins', rating: 4.8, location: 'Hostel Road', badge: 'Exam Fuel' }
];

export const CATALOG_ITEMS = [
  { id: 'pen-blue-pack', name: 'Cello Butterflow Blue Pens (Pack of 5)', category: 'stationery', vertical: 'essentials', vendorId: 'campus-mart', price: 50, mrp: 60, unit: '5 pens', tag: 'Most Needed', emoji: '🖊️', prepMins: 2 },
  { id: 'pen-single', name: 'Single Gel / Ball Pen (Blue or Black)', category: 'stationery', vertical: 'essentials', vendorId: 'campus-mart', price: 10, mrp: 10, unit: '1 pen', tag: 'No 2km Walk', emoji: '✒️', prepMins: 1 },
  { id: 'a4-sheets', name: 'A4 Assignment Sheets (50 Ruled/Unruled)', category: 'stationery', vertical: 'essentials', vendorId: 'campus-mart', price: 45, mrp: 55, unit: '50 sheets', tag: 'Submission Day', emoji: '📄', prepMins: 2 },
  { id: 'lab-journal', name: 'Practical Lab Record File + Index', category: 'stationery', vertical: 'essentials', vendorId: 'campus-mart', price: 65, mrp: 75, unit: '1 file', tag: 'Lab Essential', emoji: '📒', prepMins: 2 },
  { id: 'highlighter-set', name: 'Exam Highlighter & Sticky Notes Combo', category: 'stationery', vertical: 'essentials', vendorId: 'campus-mart', price: 79, mrp: 95, unit: '1 combo', tag: 'Study Pack', emoji: '🖍️', prepMins: 2 },
  { id: 'kurkure-lays', name: 'Kurkure Masala Munch + Lays Classic Combo', category: 'snacks', vertical: 'essentials', vendorId: 'campus-mart', price: 40, mrp: 40, unit: '2 packs', tag: 'Hostel Snack', emoji: '🥨', prepMins: 1 },
  { id: 'sting-energy', name: 'Sting Energy Drink (250ml Chilled)', category: 'drinks', vertical: 'essentials', vendorId: 'campus-mart', price: 20, mrp: 20, unit: '250 ml', tag: 'Chilled', emoji: '⚡', prepMins: 1 },
  { id: 'thumsup-can', name: 'Thums Up / Sprite Chilled (300ml Can)', category: 'drinks', vertical: 'essentials', vendorId: 'campus-mart', price: 40, mrp: 40, unit: '300 ml', tag: 'Ice Cold', emoji: '🥤', prepMins: 1 },
  { id: 'amul-kool', name: 'Amul Kool Café Cold Coffee Bottle', category: 'drinks', vertical: 'essentials', vendorId: 'campus-mart', price: 30, mrp: 30, unit: '200 ml', tag: 'Bestseller', emoji: '🧋', prepMins: 1 },
  { id: 'maggi-pack', name: 'Maggi 2-Min Masala Noodles (4-Pack)', category: 'snacks', vertical: 'essentials', vendorId: 'campus-mart', price: 56, mrp: 60, unit: '280 g', tag: 'Hostel Stock', emoji: '🍜', prepMins: 2 },
  { id: 'dairy-milk', name: 'Cadbury Dairy Milk Silk Roast Almond', category: 'snacks', vertical: 'essentials', vendorId: 'campus-mart', price: 85, mrp: 90, unit: '58 g', tag: 'Sweet Craving', emoji: '🍫', prepMins: 1 },
  { id: 'first-aid-ors', name: 'Student Care Mini Kit (ORS + Band-Aid + Tissue)', category: 'care', vertical: 'essentials', vendorId: 'campus-mart', price: 49, mrp: 60, unit: '1 kit', tag: 'Campus Care', emoji: '🩹', prepMins: 2 },

  { id: 'misal-pav', name: 'Nashik Special Spicy Misal Pav (2 Pav + Farsan)', category: 'meals', vertical: 'food', vendorId: 'main-canteen', price: 75, mrp: 90, unit: '1 plate', tag: 'Nashik Pride', emoji: '🍛', prepMins: 7 },
  { id: 'vada-pav', name: 'Hot Batata Vada Pav + Fried Mirchi (2 Pcs)', category: 'street-food', vertical: 'food', vendorId: 'main-canteen', price: 35, mrp: 40, unit: '2 pcs', tag: 'Fast Prep', emoji: '🍔', prepMins: 4 },
  { id: 'veg-thali', name: 'Deluxe Student Veg Thali (3 Roti, 2 Sabji, Dal, Rice)', category: 'meals', vertical: 'food', vendorId: 'main-canteen', price: 110, mrp: 130, unit: 'Full Meal', tag: 'Mess Alternative', emoji: '🍱', prepMins: 8 },
  { id: 'paneer-roll', name: 'Tandoori Paneer Kathi Roll', category: 'street-food', vertical: 'food', vendorId: 'sitrc-cafe', price: 85, mrp: 99, unit: '1 roll', tag: 'High Protein', emoji: '🌯', prepMins: 6 },
  { id: 'cheese-sandwich', name: 'Bombay Grilled Cheese Masala Sandwich', category: 'street-food', vertical: 'food', vendorId: 'sitrc-cafe', price: 65, mrp: 75, unit: '4 slices', tag: 'Crispy', emoji: '🥪', prepMins: 6 },
  { id: 'hakka-noodles', name: 'Schezwan Veg Hakka Noodles Bowl', category: 'meals', vertical: 'food', vendorId: 'sitrc-cafe', price: 90, mrp: 105, unit: '450 g', tag: 'Chef Special', emoji: '🥢', prepMins: 8 },
  { id: 'cold-coffee-cafe', name: 'Thick Café Cold Coffee + Choco Crush', category: 'beverages', vertical: 'food', vendorId: 'sitrc-cafe', price: 55, mrp: 65, unit: '350 ml', tag: 'Beat the Heat', emoji: '☕', prepMins: 4 },
  { id: 'night-maggi', name: 'Double Cheese Butter Hostel Maggi', category: 'night-canteen', vertical: 'food', vendorId: 'night-canteen', price: 55, mrp: 65, unit: '1 bowl', tag: 'Late Night', emoji: '🍲', prepMins: 5 },
  { id: 'aloo-paratha', name: '2 Stuffed Aloo Paratha + Amul Butter + Curd', category: 'night-canteen', vertical: 'food', vendorId: 'night-canteen', price: 80, mrp: 95, unit: '2 pcs', tag: 'Filling', emoji: '🫓', prepMins: 7 },
  { id: 'bun-maska-chai', name: 'Irani Bun Maska + Adrak Masala Chai', category: 'beverages', vertical: 'food', vendorId: 'night-canteen', price: 40, mrp: 45, unit: '1 combo', tag: '5 PM Break', emoji: '🫖', prepMins: 3 }
];

const RUNNERS = [
  { name: 'Aarav Kulkarni', year: 'TY B.Tech CSE', phone: '+91 98XXX 21401' },
  { name: 'Sneha Patil', year: 'SY MBA', phone: '+91 97XXX 88310' },
  { name: 'Rohan Deshmukh', year: 'TY B.Tech Mech', phone: '+91 99XXX 45129' },
  { name: 'Pratiksha Shinde', year: 'SY B.Pharm', phone: '+91 96XXX 73014' }
];

const LOCAL_STORE_KEY = 'zwinkit_static_store_v1';
const syncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('zwinkit_sync') : null;
const PROD_API_ORIGIN = 'https://zwinkit-sandip.netlify.app';

let backendMode = null; // 'api' | 'static'

export function apiUrl(path) {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (typeof window !== 'undefined' && window.location?.protocol === 'file:') {
    return `${PROD_API_ORIGIN}${clean}`;
  }
  return `.${clean}`;
}

function createSeedStore() {
  const now = Date.now();
  return {
    nextOrderNum: 1045,
    orders: [
      {
        id: 'ZWK-1044',
        kind: 'print',
        studentName: 'Aditya Verma',
        studentPhone: '9823011220',
        locationId: 'central-library',
        locationName: 'Central Library & Reading Hall',
        roomNote: 'Reading Hall Table 4',
        fulfillment: 'pickup',
        status: 'ready_for_pickup',
        vendorName: 'Sandip Xerox & Print Studio',
        items: [{ name: 'Printout: DBMS_Unit3_Notes.pdf (18 pages, B&W, Double-sided)', qty: 1, price: 27 }],
        printSpec: { fileName: 'DBMS_Unit3_Notes.pdf', storedFile: null, pages: 18, copies: 1, colorMode: 'bw', sides: 'double', binding: false },
        deliveryFee: 0,
        discount: 0,
        total: 27,
        paymentMethod: 'UPI',
        runner: RUNNERS[0],
        etaMins: 0,
        createdAt: new Date(now - 14 * 60000).toISOString(),
        updatedAt: new Date(now - 3 * 60000).toISOString()
      },
      {
        id: 'ZWK-1043',
        kind: 'mixed',
        studentName: 'Riya Joshi',
        studentPhone: '9765044312',
        locationId: 'girls-hostel',
        locationName: "Girls' Hostel Complex",
        roomNote: 'Wing 2, Room 214',
        fulfillment: 'delivery',
        status: 'out_for_delivery',
        vendorName: 'Main Canteen + Quick Mart',
        items: [
          { name: 'Cello Butterflow Blue Pens (Pack of 5)', qty: 1, price: 50 },
          { name: 'Nashik Special Spicy Misal Pav (2 Pav + Farsan)', qty: 1, price: 75 },
          { name: 'Amul Kool Café Cold Coffee Bottle', qty: 1, price: 30 }
        ],
        deliveryFee: 12,
        discount: 0,
        total: 167,
        paymentMethod: 'UPI',
        runner: RUNNERS[1],
        etaMins: 6,
        createdAt: new Date(now - 9 * 60000).toISOString(),
        updatedAt: new Date(now - 2 * 60000).toISOString()
      },
      {
        id: 'ZWK-1042',
        kind: 'food',
        studentName: 'Karan More',
        studentPhone: '9545099821',
        locationId: 'boys-hostel-b',
        locationName: "Boys' Hostel Block B",
        roomNote: 'Room 308',
        fulfillment: 'delivery',
        status: 'preparing',
        vendorName: 'Hostel Night Canteen',
        items: [
          { name: 'Double Cheese Butter Hostel Maggi', qty: 2, price: 110 },
          { name: 'Sting Energy Drink (250ml Chilled)', qty: 2, price: 40 }
        ],
        deliveryFee: 12,
        discount: 12,
        total: 150,
        paymentMethod: 'Cash on Delivery',
        runner: RUNNERS[2],
        etaMins: 10,
        createdAt: new Date(now - 5 * 60000).toISOString(),
        updatedAt: new Date(now - 1 * 60000).toISOString()
      }
    ]
  };
}

function readLocalStore() {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const seed = createSeedStore();
  localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(seed));
  return seed;
}

function writeLocalStore(store) {
  localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(store));
  syncChannel?.postMessage({ type: 'orders_updated' });
}

function computeMetrics(orders) {
  const activeCount = orders.filter((o) => o.status !== 'completed').length;
  const printCount = orders.filter((o) => o.kind === 'print').length;
  const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const kmSaved = orders.reduce((sum, o) => {
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === o.locationId);
    return sum + (loc ? loc.distanceKm : 1.4);
  }, 0);
  return {
    totalOrders: orders.length,
    activeOrders: activeCount,
    printJobs: printCount,
    totalRevenue,
    kmWalkSaved: Number(kmSaved.toFixed(1)),
    busyCallsEliminated: orders.length * 2
  };
}

async function detectMode() {
  if (backendMode) return backendMode;
  try {
    const res = await fetch(apiUrl('/api/catalog'), { headers: { Accept: 'application/json' } });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      backendMode = 'api';
      return 'api';
    }
  } catch {
    // static/offline fallback
  }
  backendMode = 'static';
  return 'static';
}

export async function getCatalog() {
  const mode = await detectMode();
  if (mode === 'api') {
    const res = await fetch(apiUrl('/api/catalog'));
    return res.json();
  }
  return { locations: CAMPUS_LOCATIONS, vendors: VENDORS, items: CATALOG_ITEMS };
}

export async function getOrders() {
  const mode = await detectMode();
  if (mode === 'api') {
    const res = await fetch(apiUrl('/api/orders'));
    return res.json();
  }
  const store = readLocalStore();
  return { orders: store.orders, metrics: computeMetrics(store.orders) };
}

export async function createOrder(payload) {
  const mode = await detectMode();
  if (mode === 'api') {
    const res = await fetch(apiUrl('/api/orders'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not place order.');
    return data;
  }

  const loc = CAMPUS_LOCATIONS.find((l) => l.id === payload.locationId) || CAMPUS_LOCATIONS[0];
  const normalizedItems = [];
  const verticals = new Set();
  const vendorIds = new Set();

  for (const entry of payload.items || []) {
    const item = CATALOG_ITEMS.find((c) => c.id === entry.id);
    if (!item) continue;
    const qty = Math.max(1, Math.min(20, Number(entry.qty) || 1));
    normalizedItems.push({ id: item.id, name: item.name, qty, unitPrice: item.price, price: item.price * qty });
    verticals.add(item.vertical);
    vendorIds.add(item.vendorId);
  }

  const subtotal = normalizedItems.reduce((s, i) => s + i.price, 0);
  const deliveryFee = subtotal >= 199 ? 0 : 12;
  const promoApplied = String(payload.promoCode || '').trim().toUpperCase() === 'SANDIPFIRST';
  const discount = promoApplied ? deliveryFee : 0;
  const total = Math.max(0, subtotal + deliveryFee - discount);
  const vendorName = Array.from(vendorIds)
    .map((id) => VENDORS.find((v) => v.id === id)?.name || id)
    .join(' + ');

  const store = readLocalStore();
  const order = {
    id: `ZWK-${store.nextOrderNum++}`,
    kind: verticals.size > 1 ? 'mixed' : Array.from(verticals)[0] || 'essentials',
    studentName: String(payload.studentName).trim(),
    studentPhone: String(payload.studentPhone).trim(),
    locationId: loc.id,
    locationName: loc.name,
    roomNote: String(payload.roomNote || 'Main Entrance').trim(),
    fulfillment: 'delivery',
    status: 'placed',
    vendorName,
    items: normalizedItems,
    deliveryFee,
    discount,
    total,
    paymentMethod: payload.paymentMethod || 'UPI',
    runner: RUNNERS[store.nextOrderNum % RUNNERS.length],
    etaMins: loc.zwinkitEtaMins,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  store.orders.unshift(order);
  writeLocalStore(store);
  return { order };
}

export async function createPrintOrder(formData) {
  const mode = await detectMode();
  if (mode === 'api') {
    const res = await fetch(apiUrl('/api/print-jobs'), { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not queue print job.');
    return data;
  }

  const pages = Math.max(1, Math.min(500, Number(formData.get('pages')) || 1));
  const copies = Math.max(1, Math.min(50, Number(formData.get('copies')) || 1));
  const colorMode = formData.get('colorMode') === 'color' ? 'color' : 'bw';
  const sides = formData.get('sides') === 'double' ? 'double' : 'single';
  const binding = formData.get('binding') === 'true';
  const fulfillment = formData.get('fulfillment') === 'delivery' ? 'delivery' : 'pickup';
  const loc = CAMPUS_LOCATIONS.find((l) => l.id === formData.get('locationId')) || CAMPUS_LOCATIONS[0];
  const fileObj = formData.get('document');
  const fileName = (fileObj && fileObj.name) || formData.get('sampleFileName') || 'Campus_Assignment_Demo.pdf';

  const rate = colorMode === 'color' ? 8 : 2;
  const save = sides === 'double' && pages > 1 ? 0.5 : 0;
  const perCopy = Math.max(2, Math.round(pages * (rate - save)));
  const subtotal = perCopy * copies + (binding ? 15 * copies : 0);
  const deliveryFee = fulfillment === 'delivery' ? 12 : 0;
  const total = subtotal + deliveryFee;

  const store = readLocalStore();
  const spec = `${pages}p × ${copies} ${colorMode === 'color' ? 'Color' : 'B&W'}, ${sides === 'double' ? 'Double-sided' : 'Single-sided'}${binding ? ' + Spiral Bind' : ''}`;
  const order = {
    id: `ZWK-${store.nextOrderNum++}`,
    kind: 'print',
    studentName: String(formData.get('studentName') || 'Student').trim(),
    studentPhone: String(formData.get('studentPhone') || 'On-Campus').trim(),
    locationId: fulfillment === 'pickup' ? 'central-library' : loc.id,
    locationName: fulfillment === 'pickup' ? 'Sandip Xerox Hub (Self-Pickup)' : loc.name,
    roomNote: fulfillment === 'pickup' ? 'Counter Pickup — No Queue Wait' : String(formData.get('roomNote') || 'Main Gate').trim(),
    fulfillment,
    status: 'placed',
    vendorName: 'Sandip Xerox & Print Studio',
    items: [{ name: `Printout: ${fileName} (${spec})`, qty: copies, price: subtotal }],
    printSpec: { fileName, storedFile: null, pages, copies, colorMode, sides, binding },
    deliveryFee,
    discount: 0,
    total,
    paymentMethod: 'UPI',
    runner: RUNNERS[store.nextOrderNum % RUNNERS.length],
    etaMins: fulfillment === 'pickup' ? 10 : loc.zwinkitEtaMins + 4,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  store.orders.unshift(order);
  writeLocalStore(store);
  return { order };
}

export async function updateOrderStatus(orderId, status) {
  const mode = await detectMode();
  if (mode === 'api') {
    const res = await fetch(apiUrl(`/api/orders/${encodeURIComponent(orderId)}/status`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    return res.json();
  }

  const store = readLocalStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (order) {
    order.status = status;
    order.updatedAt = new Date().toISOString();
    if (status === 'completed' || status === 'ready_for_pickup') order.etaMins = 0;
    writeLocalStore(store);
  }
  return { order };
}

export async function simulateRushOrders() {
  const mode = await detectMode();
  if (mode === 'api') {
    const res = await fetch(apiUrl('/api/simulate-rush'), { method: 'POST' });
    return res.json();
  }

  const store = readLocalStore();
  const nowIso = new Date().toISOString();
  const rush = [
    { kind: 'essentials', studentName: 'Tanvi Deshpande', studentPhone: '9822011900', locationId: 'soet', roomNote: 'SOET Lab 204', fulfillment: 'delivery', vendorName: 'Mahiravani Quick Mart', items: [{ name: 'Single Gel / Ball Pen (Blue or Black)', qty: 2, price: 20 }, { name: 'A4 Assignment Sheets (50 Ruled/Unruled)', qty: 1, price: 45 }], deliveryFee: 12, total: 77 },
    { kind: 'food', studentName: 'Omkar Jadhav', studentPhone: '9890123456', locationId: 'boys-hostel-a', roomNote: 'Room 112', fulfillment: 'delivery', vendorName: 'Sandip Main Canteen', items: [{ name: 'Deluxe Student Veg Thali (3 Roti, 2 Sabji, Dal, Rice)', qty: 1, price: 110 }, { name: 'Thums Up / Sprite Chilled (300ml Can)', qty: 1, price: 40 }], deliveryFee: 12, total: 162 },
    { kind: 'print', studentName: 'Neha Kulkarni', studentPhone: '9764123980', locationId: 'central-library', roomNote: 'Counter Pickup — No Queue Wait', fulfillment: 'pickup', vendorName: 'Sandip Xerox & Print Studio', items: [{ name: 'Printout: Entrepreneurship_Lean_Canvas.pdf (12p × 1 Color + Spiral Bind)', qty: 1, price: 111 }], deliveryFee: 0, total: 111 },
    { kind: 'mixed', studentName: 'Siddharth Pawar', studentPhone: '9623441109', locationId: 'socse', roomNote: 'SOCSE Seminar Hall', fulfillment: 'delivery', vendorName: 'SITRC Hangout Café + Mahiravani Quick Mart', items: [{ name: 'Tandoori Paneer Kathi Roll', qty: 1, price: 85 }, { name: 'Sting Energy Drink (250ml Chilled)', qty: 2, price: 40 }], deliveryFee: 12, total: 137 },
    { kind: 'food', studentName: 'Ananya Nair', studentPhone: '9552008877', locationId: 'girls-hostel', roomNote: 'Wing 1, Room 109', fulfillment: 'delivery', vendorName: 'Hostel Night Canteen', items: [{ name: '2 Stuffed Aloo Paratha + Amul Butter + Curd', qty: 1, price: 80 }, { name: 'Irani Bun Maska + Adrak Masala Chai', qty: 1, price: 40 }], deliveryFee: 12, total: 132 }
  ];

  const created = rush.map((tpl) => {
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === tpl.locationId) || CAMPUS_LOCATIONS[0];
    return {
      id: `ZWK-${store.nextOrderNum++}`,
      ...tpl,
      locationName: tpl.fulfillment === 'pickup' ? 'Sandip Xerox Hub (Self-Pickup)' : loc.name,
      status: 'placed',
      discount: 0,
      paymentMethod: 'UPI',
      runner: RUNNERS[store.nextOrderNum % RUNNERS.length],
      etaMins: tpl.fulfillment === 'pickup' ? 10 : loc.zwinkitEtaMins,
      createdAt: nowIso,
      updatedAt: nowIso
    };
  });

  store.orders = [...created, ...store.orders].slice(0, 60);
  writeLocalStore(store);
  return { createdCount: created.length, orders: created };
}

export function onOrdersSynced(cb) {
  if (!syncChannel) return;
  syncChannel.addEventListener('message', (e) => {
    if (e.data?.type === 'orders_updated') cb();
  });
}

export function initThemeToggle(btnEl) {
  const saved = localStorage.getItem('zwinkit_theme');
  if (saved === 'dark' || saved === 'light') {
    document.documentElement.dataset.theme = saved;
  }
  const syncLabel = () => {
    if (!btnEl) return;
    const isDark =
      document.documentElement.dataset.theme === 'dark' ||
      (!document.documentElement.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    btnEl.textContent = isDark ? '☀️ Light Glass' : '🌙 Dark Glass';
    btnEl.setAttribute('aria-pressed', String(isDark));
  };
  syncLabel();
  btnEl?.addEventListener('click', () => {
    const isDarkNow =
      document.documentElement.dataset.theme === 'dark' ||
      (!document.documentElement.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const next = isDarkNow ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('zwinkit_theme', next);
    syncLabel();
  });
}

export function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
