const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3456;

const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Safe Multer file storage for Printout Studio uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const base = path.basename(file.originalname, path.extname(file.originalname))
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

const CAMPUS_LOCATIONS = [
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

const VENDORS = [
  {
    id: 'main-canteen',
    name: 'Sandip Main Canteen',
    type: 'Food & Mess Alternative',
    eta: '12-15 mins',
    rating: 4.7,
    location: 'Near Central Quad',
    badge: 'Popular Mess Skipper'
  },
  {
    id: 'sitrc-cafe',
    name: 'SITRC Hangout Café',
    type: 'Fast Food & Shakes',
    eta: '10-14 mins',
    rating: 4.6,
    location: 'SITRC Courtyard',
    badge: 'Student Favorite'
  },
  {
    id: 'campus-mart',
    name: 'Mahiravani Quick Mart',
    type: 'Snacks, Drinks & Stationery',
    eta: '8-12 mins',
    rating: 4.8,
    location: 'Main Gate Arcade',
    badge: '10-Min Drop'
  },
  {
    id: 'xerox-hub',
    name: 'Sandip Xerox & Print Studio',
    type: 'Printouts, Binding & Records',
    eta: '10 mins ready',
    rating: 4.9,
    location: 'Beside Central Library',
    badge: 'Zero-Queue Print'
  },
  {
    id: 'night-canteen',
    name: 'Hostel Night Canteen',
    type: 'Late-Night Cravings (8 PM - 1 AM)',
    eta: '8-10 mins',
    rating: 4.8,
    location: 'Hostel Road',
    badge: 'Exam Fuel'
  }
];

const CATALOG_ITEMS = [
  // Quick Essentials (Blinkit side)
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

  // Campus Food & Mess Skipper (Zomato side)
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

const PRINT_PRICING = {
  bwPerPage: 2,
  colorPerPage: 8,
  doubleSidedDiscountPerPage: 0.5,
  spiralBindingFee: 15,
  deliveryFee: 12,
  pickupFee: 0
};

const RUNNERS = [
  { name: 'Aarav Kulkarni', year: 'TY B.Tech CSE', phone: '+91 98XXX 21401' },
  { name: 'Sneha Patil', year: 'SY MBA', phone: '+91 97XXX 88310' },
  { name: 'Rohan Deshmukh', year: 'TY B.Tech Mech', phone: '+91 99XXX 45129' },
  { name: 'Pratiksha Shinde', year: 'SY B.Pharm', phone: '+91 96XXX 73014' }
];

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
        items: [
          { name: 'Printout: DBMS_Unit3_Notes.pdf (18 pages, B&W, Double-sided)', qty: 1, price: 27 }
        ],
        printSpec: {
          fileName: 'DBMS_Unit3_Notes.pdf',
          storedFile: null,
          pages: 18,
          copies: 1,
          colorMode: 'bw',
          sides: 'double',
          binding: false
        },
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

function readStore() {
  if (!fs.existsSync(STORE_PATH)) {
    const seed = createSeedStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch {
    const seed = createSeedStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeStore(store) {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function pickRunner(indexSeed) {
  return RUNNERS[indexSeed % RUNNERS.length];
}

function computePrintTotal({ pages, copies, colorMode, sides, binding, fulfillment }) {
  const safePages = Math.max(1, Math.min(500, Number(pages) || 1));
  const safeCopies = Math.max(1, Math.min(50, Number(copies) || 1));
  const rate = colorMode === 'color' ? PRINT_PRICING.colorPerPage : PRINT_PRICING.bwPerPage;
  const sideSaving = sides === 'double' && safePages > 1 ? PRINT_PRICING.doubleSidedDiscountPerPage : 0;
  const perCopyPrint = Math.max(2, Math.round(safePages * (rate - sideSaving)));
  const bindingCost = binding ? PRINT_PRICING.spiralBindingFee * safeCopies : 0;
  const subtotal = perCopyPrint * safeCopies + bindingCost;
  const deliveryFee = fulfillment === 'delivery' ? PRINT_PRICING.deliveryFee : 0;
  return {
    pages: safePages,
    copies: safeCopies,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee
  };
}

// API: Get catalog, campus locations, and print rates
app.get('/api/catalog', (_req, res) => {
  res.json({
    campus: {
      name: 'Sandip University, Nashik',
      area: 'Mahiravani, Trimbak Road, Nashik - 422213',
      acres: '250+ Acres',
      avgWalkSavedKm: 1.7
    },
    locations: CAMPUS_LOCATIONS,
    vendors: VENDORS,
    items: CATALOG_ITEMS,
    printPricing: PRINT_PRICING
  });
});

// API: Get orders + live metrics
app.get('/api/orders', (_req, res) => {
  const store = readStore();
  const orders = store.orders;
  const activeCount = orders.filter((o) => o.status !== 'completed').length;
  const printCount = orders.filter((o) => o.kind === 'print').length;
  const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const kmSaved = orders.reduce((sum, o) => {
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === o.locationId);
    return sum + (loc ? loc.distanceKm : 1.4);
  }, 0);

  res.json({
    orders,
    metrics: {
      totalOrders: orders.length,
      activeOrders: activeCount,
      printJobs: printCount,
      totalRevenue,
      kmWalkSaved: Number(kmSaved.toFixed(1)),
      busyCallsEliminated: orders.length * 2
    }
  });
});

// API: Place standard cart order (food, essentials, or mixed)
app.post('/api/orders', (req, res) => {
  const { studentName, studentPhone, locationId, roomNote, items, promoCode, paymentMethod } = req.body || {};

  if (!studentName || !String(studentName).trim()) {
    return res.status(400).json({ error: 'Student name is required.' });
  }
  const location = CAMPUS_LOCATIONS.find((l) => l.id === locationId);
  if (!location) {
    return res.status(400).json({ error: 'Please select a valid Sandip University campus drop point.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  const normalizedItems = [];
  const verticals = new Set();
  const vendorIds = new Set();

  for (const entry of items) {
    const catalogItem = CATALOG_ITEMS.find((c) => c.id === entry.id);
    if (!catalogItem) continue;
    const qty = Math.max(1, Math.min(20, Number(entry.qty) || 1));
    normalizedItems.push({
      id: catalogItem.id,
      name: catalogItem.name,
      qty,
      unitPrice: catalogItem.price,
      price: catalogItem.price * qty
    });
    verticals.add(catalogItem.vertical);
    vendorIds.add(catalogItem.vendorId);
  }

  if (normalizedItems.length === 0) {
    return res.status(400).json({ error: 'No valid catalog items found in order.' });
  }

  const subtotal = normalizedItems.reduce((sum, i) => sum + i.price, 0);
  const baseDeliveryFee = subtotal >= 199 ? 0 : 12;
  const promoApplied = String(promoCode || '').trim().toUpperCase() === 'SANDIPFIRST';
  const discount = promoApplied ? baseDeliveryFee : 0;
  const deliveryFee = baseDeliveryFee;
  const total = Math.max(0, subtotal + deliveryFee - discount);

  const vendorNames = Array.from(vendorIds)
    .map((vid) => VENDORS.find((v) => v.id === vid)?.name || vid)
    .join(' + ');

  const kind = verticals.size > 1 ? 'mixed' : Array.from(verticals)[0];
  const store = readStore();
  const orderId = `ZWK-${store.nextOrderNum++}`;
  const nowIso = new Date().toISOString();

  const newOrder = {
    id: orderId,
    kind,
    studentName: String(studentName).trim().slice(0, 80),
    studentPhone: String(studentPhone || 'On-Campus').trim().slice(0, 20),
    locationId: location.id,
    locationName: location.name,
    roomNote: String(roomNote || 'Main Entrance').trim().slice(0, 100),
    fulfillment: 'delivery',
    status: 'placed',
    vendorName: vendorNames,
    items: normalizedItems,
    deliveryFee,
    discount,
    total,
    paymentMethod: paymentMethod || 'UPI',
    runner: pickRunner(store.nextOrderNum),
    etaMins: location.zwinkitEtaMins,
    createdAt: nowIso,
    updatedAt: nowIso
  };

  store.orders.unshift(newOrder);
  writeStore(store);

  res.status(201).json({ order: newOrder });
});

// API: Upload & submit Printout job (Pickup or Campus Delivery)
app.post('/api/print-jobs', (req, res) => {
  upload.single('document')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }

    const {
      studentName,
      studentPhone,
      locationId,
      roomNote,
      pages,
      copies,
      colorMode,
      sides,
      binding,
      fulfillment,
      paymentMethod,
      sampleFileName
    } = req.body || {};

    if (!studentName || !String(studentName).trim()) {
      return res.status(400).json({ error: 'Student name is required for print orders.' });
    }

    const mode = fulfillment === 'delivery' ? 'delivery' : 'pickup';
    const location = CAMPUS_LOCATIONS.find((l) => l.id === locationId) || CAMPUS_LOCATIONS[0];
    const fileLabel = req.file ? req.file.originalname : (sampleFileName || 'Campus_Assignment_Demo.pdf');
    const storedFile = req.file ? req.file.filename : null;

    const pricing = computePrintTotal({
      pages,
      copies,
      colorMode: colorMode === 'color' ? 'color' : 'bw',
      sides: sides === 'double' ? 'double' : 'single',
      binding: binding === 'true' || binding === true,
      fulfillment: mode
    });

    const store = readStore();
    const orderId = `ZWK-${store.nextOrderNum++}`;
    const nowIso = new Date().toISOString();
    const specSummary = `${pricing.pages}p x ${pricing.copies} ${colorMode === 'color' ? 'Color' : 'B&W'}, ${sides === 'double' ? 'Double-sided' : 'Single-sided'}${binding === 'true' || binding === true ? ' + Spiral Bind' : ''}`;

    const newOrder = {
      id: orderId,
      kind: 'print',
      studentName: String(studentName).trim().slice(0, 80),
      studentPhone: String(studentPhone || 'On-Campus').trim().slice(0, 20),
      locationId: mode === 'pickup' ? 'central-library' : location.id,
      locationName: mode === 'pickup' ? 'Sandip Xerox Hub (Self-Pickup)' : location.name,
      roomNote: mode === 'pickup'
        ? 'Counter Pickup — No Queue Wait'
        : String(roomNote || 'Main Entrance').trim().slice(0, 100),
      fulfillment: mode,
      status: 'placed',
      vendorName: 'Sandip Xerox & Print Studio',
      items: [
        {
          name: `Printout: ${fileLabel} (${specSummary})`,
          qty: pricing.copies,
          price: pricing.subtotal
        }
      ],
      printSpec: {
        fileName: fileLabel,
        storedFile,
        pages: pricing.pages,
        copies: pricing.copies,
        colorMode: colorMode === 'color' ? 'color' : 'bw',
        sides: sides === 'double' ? 'double' : 'single',
        binding: binding === 'true' || binding === true
      },
      deliveryFee: pricing.deliveryFee,
      discount: 0,
      total: pricing.total,
      paymentMethod: paymentMethod || 'UPI',
      runner: pickRunner(store.nextOrderNum),
      etaMins: mode === 'pickup' ? 10 : location.zwinkitEtaMins + 4,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    store.orders.unshift(newOrder);
    writeStore(store);

    res.status(201).json({ order: newOrder });
  });
});

// API: Update order status from Vendor Portal
app.patch('/api/orders/:id/status', (req, res) => {
  const { status } = req.body || {};
  const allowed = ['placed', 'accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'completed'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }

  const store = readStore();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  order.status = status;
  order.updatedAt = new Date().toISOString();
  if (status === 'completed' || status === 'ready_for_pickup') {
    order.etaMins = 0;
  }
  writeStore(store);

  res.json({ order });
});

// API: Simulate 5 simultaneous rush-hour student orders (demonstrating zero busy lines)
app.post('/api/simulate-rush', (_req, res) => {
  const store = readStore();
  const nowIso = new Date().toISOString();

  const rushTemplates = [
    {
      kind: 'essentials',
      studentName: 'Tanvi Deshpande',
      studentPhone: '9822011900',
      locationId: 'soet',
      roomNote: 'SOET Lab 204',
      fulfillment: 'delivery',
      vendorName: 'Mahiravani Quick Mart',
      items: [
        { id: 'pen-single', name: 'Single Gel / Ball Pen (Blue or Black)', qty: 2, price: 20 },
        { id: 'a4-sheets', name: 'A4 Assignment Sheets (50 Ruled/Unruled)', qty: 1, price: 45 }
      ],
      deliveryFee: 12,
      total: 77
    },
    {
      kind: 'food',
      studentName: 'Omkar Jadhav',
      studentPhone: '9890123456',
      locationId: 'boys-hostel-a',
      roomNote: 'Room 112',
      fulfillment: 'delivery',
      vendorName: 'Sandip Main Canteen',
      items: [
        { id: 'veg-thali', name: 'Deluxe Student Veg Thali (3 Roti, 2 Sabji, Dal, Rice)', qty: 1, price: 110 },
        { id: 'thumsup-can', name: 'Thums Up / Sprite Chilled (300ml Can)', qty: 1, price: 40 }
      ],
      deliveryFee: 12,
      total: 162
    },
    {
      kind: 'print',
      studentName: 'Neha Kulkarni',
      studentPhone: '9764123980',
      locationId: 'central-library',
      roomNote: 'Counter Pickup — No Queue Wait',
      fulfillment: 'pickup',
      vendorName: 'Sandip Xerox & Print Studio',
      items: [
        { name: 'Printout: Entrepreneurship_Lean_Canvas.pdf (12p x 1 Color, Single-sided + Spiral Bind)', qty: 1, price: 111 }
      ],
      printSpec: {
        fileName: 'Entrepreneurship_Lean_Canvas.pdf',
        storedFile: null,
        pages: 12,
        copies: 1,
        colorMode: 'color',
        sides: 'single',
        binding: true
      },
      deliveryFee: 0,
      total: 111
    },
    {
      kind: 'mixed',
      studentName: 'Siddharth Pawar',
      studentPhone: '9623441109',
      locationId: 'socse',
      roomNote: 'SOCSE Seminar Hall',
      fulfillment: 'delivery',
      vendorName: 'SITRC Hangout Café + Mahiravani Quick Mart',
      items: [
        { id: 'paneer-roll', name: 'Tandoori Paneer Kathi Roll', qty: 1, price: 85 },
        { id: 'sting-energy', name: 'Sting Energy Drink (250ml Chilled)', qty: 2, price: 40 }
      ],
      deliveryFee: 12,
      total: 137
    },
    {
      kind: 'food',
      studentName: 'Ananya Nair',
      studentPhone: '9552008877',
      locationId: 'girls-hostel',
      roomNote: 'Wing 1, Room 109',
      fulfillment: 'delivery',
      vendorName: 'Hostel Night Canteen',
      items: [
        { id: 'aloo-paratha', name: '2 Stuffed Aloo Paratha + Amul Butter + Curd', qty: 1, price: 80 },
        { id: 'bun-maska-chai', name: 'Irani Bun Maska + Adrak Masala Chai', qty: 1, price: 40 }
      ],
      deliveryFee: 12,
      total: 132
    }
  ];

  const created = rushTemplates.map((tpl) => {
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === tpl.locationId) || CAMPUS_LOCATIONS[0];
    const orderId = `ZWK-${store.nextOrderNum++}`;
    return {
      id: orderId,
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
      runner: pickRunner(store.nextOrderNum),
      etaMins: tpl.fulfillment === 'pickup' ? 10 : loc.zwinkitEtaMins,
      createdAt: nowIso,
      updatedAt: nowIso
    };
  });

  store.orders = [...created, ...store.orders].slice(0, 60);
  writeStore(store);

  res.status(201).json({ createdCount: created.length, orders: created });
});

// Safe download for uploaded printout files in Vendor Portal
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

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'zwinkit-campus' });
});

app.listen(PORT, () => {
  console.log(`Zwinkit Campus Server running at http://localhost:${PORT}`);
});
