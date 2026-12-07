const state = {
  view: 'website',
  appTab: 'catalog',
  vendorFilter: 'all',
  category: 'all',
  searchQuery: '',
  selectedLocationId: 'boys-hostel-b',
  mapLocationId: 'boys-hostel-b',
  catalog: { locations: [], vendors: [], items: [], printPricing: {} },
  orders: [],
  metrics: {},
  cart: loadCart(),
  promoApplied: false,
  sampleFileName: '',
  deferredInstallPrompt: null
};

const MAP_PIN_COORDS = {
  'boys-hostel-a': { x: 16, y: 20, svgX: 122, svgY: 84, short: "Boys' A" },
  'boys-hostel-b': { x: 18, y: 74, svgX: 137, svgY: 310, short: "Boys' B" },
  'girls-hostel': { x: 82, y: 22, svgX: 623, svgY: 92, short: "Girls' Hostel" },
  'soet': { x: 35, y: 26, svgX: 266, svgY: 109, short: 'SOET' },
  'socse': { x: 64, y: 26, svgX: 486, svgY: 109, short: 'SOCSE' },
  'sitrc': { x: 76, y: 55, svgX: 578, svgY: 231, short: 'SITRC' },
  'siem': { x: 83, y: 79, svgX: 631, svgY: 332, short: 'SIEM' },
  'sops': { x: 62, y: 76, svgX: 471, svgY: 319, short: 'SOPS' },
  'sol': { x: 32, y: 76, svgX: 243, svgY: 319, short: 'SOL' },
  'central-library': { x: 49, y: 22, svgX: 372, svgY: 92, short: 'Library' },
  'sports-ground': { x: 13, y: 48, svgX: 99, svgY: 202, short: 'Sports' }
};

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem('zwinkit_cart') || '{}');
  } catch {
    return {};
  }
}

function saveCart() {
  localStorage.setItem('zwinkit_cart', JSON.stringify(state.cart));
}

function announce(message) {
  const el = document.getElementById('live-announcer');
  if (el) el.textContent = message;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// =========================================================
// PROGRESSIVE ENHANCEMENT: <dialog closedby="any"> FALLBACK
// =========================================================
function installDialogClosedByFallback() {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
}

// =========================================================
// INITIALIZATION & DATA FETCHING
// =========================================================
async function init() {
  installDialogClosedByFallback();
  bindGlobalEvents();
  registerPWA();

  await Promise.all([fetchCatalog(), fetchOrders()]);
  renderLocationSelects();
  renderCampusMapPins();
  selectMapLocation(state.mapLocationId);
  renderCatalog();
  updatePrintSummary();
  updateCartUI();
  renderStudentOrders();
  renderVendorOrders();

  if (window.location.hash === '#app') {
    switchView('app');
  } else if (window.location.hash === '#vendor') {
    switchView('vendor');
  }

  setInterval(() => {
    if (state.view === 'vendor' || (state.view === 'app' && state.appTab === 'orders')) {
      fetchOrders().then(() => {
        renderStudentOrders();
        renderVendorOrders();
      });
    }
  }, 8000);
}

async function fetchCatalog() {
  const res = await fetch('/api/catalog');
  state.catalog = await res.json();
}

async function fetchOrders() {
  const res = await fetch('/api/orders');
  const data = await res.json();
  state.orders = data.orders || [];
  state.metrics = data.metrics || {};

  const activeBadge = document.getElementById('active-orders-badge');
  if (activeBadge) activeBadge.textContent = String(state.metrics.activeOrders || 0);
}

// =========================================================
// VIEW & TAB NAVIGATION
// =========================================================
function switchView(viewName, optionalAppTab) {
  state.view = viewName;

  document.querySelectorAll('.view-panel').forEach((panel) => {
    panel.hidden = panel.id !== `view-${viewName}`;
  });

  document.querySelectorAll('.nav-pill').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.viewTarget === viewName);
  });

  document.querySelectorAll('.mobile-nav-btn').forEach((btn) => {
    const matchesView = btn.dataset.viewTarget === viewName;
    const matchesTab = !btn.dataset.appTab || btn.dataset.appTab === (optionalAppTab || state.appTab);
    btn.classList.toggle('is-active', matchesView && (viewName !== 'app' || matchesTab));
  });

  if (viewName === 'app') {
    switchAppTab(optionalAppTab || state.appTab);
    document.title = 'Student App | Zwinkit — Sandip University, Nashik';
  } else if (viewName === 'vendor') {
    fetchOrders().then(renderVendorOrders);
    document.title = 'Shopkeeper Portal | Zwinkit — Sandip University, Nashik';
  } else {
    document.title = 'Zwinkit | Sandip University Nashik Campus Delivery & Print App';
  }

  updateCartUI();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchAppTab(tabName) {
  state.appTab = tabName;

  document.querySelectorAll('.subtab').forEach((btn) => {
    const active = btn.dataset.appTab === tabName;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const showCatalog = tabName === 'catalog' || tabName === 'food' || tabName === 'essentials';
  document.getElementById('app-panel-catalog').hidden = !showCatalog;
  document.getElementById('app-panel-print').hidden = tabName !== 'print';
  document.getElementById('app-panel-orders').hidden = tabName !== 'orders';

  if (tabName === 'food') {
    state.category = 'all';
    renderCatalog('food');
  } else if (tabName === 'essentials') {
    state.category = 'all';
    renderCatalog('essentials');
  } else if (tabName === 'catalog') {
    renderCatalog('all');
  } else if (tabName === 'orders') {
    fetchOrders().then(renderStudentOrders);
  }
  updateCartUI();
}

// =========================================================
// CAMPUS LOCATIONS & INTERACTIVE SVG MAP
// =========================================================
function renderLocationSelects() {
  const selects = [
    document.getElementById('active-location-select'),
    document.getElementById('checkout-location'),
    document.getElementById('print-location')
  ];

  const optionsHtml = state.catalog.locations
    .map(
      (loc) =>
        `<option value="${escapeHtml(loc.id)}">${escapeHtml(loc.name)} (${loc.zwinkitEtaMins} min ETA)</option>`
    )
    .join('');

  selects.forEach((sel) => {
    if (!sel) return;
    sel.innerHTML = optionsHtml;
    sel.value = state.selectedLocationId;
  });
  syncSelectedLocationEta();
}

function syncSelectedLocationEta() {
  const loc = state.catalog.locations.find((l) => l.id === state.selectedLocationId);
  const pill = document.getElementById('active-eta-pill');
  if (loc && pill) {
    pill.textContent = `⚡ ${loc.zwinkitEtaMins} min ETA • Saves ${loc.distanceKm} km walk`;
  }
}

function renderCampusMapPins() {
  const container = document.getElementById('map-pin-buttons');
  if (!container) return;

  container.innerHTML = state.catalog.locations
    .map((loc) => {
      const coords = MAP_PIN_COORDS[loc.id];
      if (!coords) return '';
      return `
        <button
          type="button"
          class="map-pin-btn ${loc.id === state.mapLocationId ? 'is-selected' : ''}"
          style="left: ${coords.x}%; top: ${coords.y}%;"
          data-map-loc="${escapeHtml(loc.id)}"
        >
          ${escapeHtml(coords.short)}
        </button>
      `;
    })
    .join('');
}

function selectMapLocation(locId) {
  const loc = state.catalog.locations.find((l) => l.id === locId);
  if (!loc) return;
  state.mapLocationId = locId;

  document.querySelectorAll('.map-pin-btn').forEach((btn) => {
    btn.classList.toggle('is-selected', btn.dataset.mapLoc === locId);
  });

  const coords = MAP_PIN_COORDS[locId];
  const routeLine = document.getElementById('map-route-line');
  if (coords && routeLine) {
    const midX = Math.round((380 + coords.svgX) / 2);
    const midY = Math.round((210 + coords.svgY) / 2) - 35;
    routeLine.setAttribute('d', `M 380 210 Q ${midX} ${midY} ${coords.svgX} ${coords.svgY}`);
  }

  document.getElementById('map-loc-name').textContent = loc.name;
  document.getElementById('map-loc-zone').textContent = `${loc.zone} • Sandip University, Nashik`;
  document.getElementById('map-loc-dist').textContent = `${loc.distanceKm} km (~${loc.walkMins} mins)`;
  document.getElementById('map-loc-eta').textContent = `${loc.zwinkitEtaMins} mins`;
}

// =========================================================
// CATALOG & CART
// =========================================================
function getVendorName(vendorId) {
  return state.catalog.vendors.find((v) => v.id === vendorId)?.name || 'Campus Partner';
}

function renderCatalog(verticalOverride) {
  const grid = document.getElementById('catalog-grid');
  if (!grid) return;

  const verticalFilter =
    verticalOverride || (state.appTab === 'food' || state.appTab === 'essentials' ? state.appTab : 'all');
  const query = state.searchQuery.trim().toLowerCase();

  document.querySelectorAll('.category-chips [data-category]').forEach((chip) => {
    chip.classList.toggle('is-active', chip.dataset.category === state.category);
  });

  const filtered = state.catalog.items.filter((item) => {
    if (verticalFilter !== 'all' && item.vertical !== verticalFilter) return false;
    if (state.category !== 'all' && item.category !== state.category) return false;
    if (query) {
      const hay = `${item.name} ${item.tag} ${getVendorName(item.vendorId)} ${item.category}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="order-card">
        <h3>No matching campus items</h3>
        <p class="order-meta-line">Try clearing your search or switching category pills.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered
    .map((item) => {
      const qty = state.cart[item.id] || 0;
      const vendor = getVendorName(item.vendorId);
      const actionHtml =
        qty > 0
          ? `
            <div class="qty-stepper" aria-label="Quantity for ${escapeHtml(item.name)}">
              <button type="button" class="qty-btn" data-qty-delta="-1" data-item-id="${escapeHtml(item.id)}" aria-label="Decrease quantity of ${escapeHtml(item.name)}">−</button>
              <span class="qty-val">${qty}</span>
              <button type="button" class="qty-btn" data-qty-delta="1" data-item-id="${escapeHtml(item.id)}" aria-label="Increase quantity of ${escapeHtml(item.name)}">+</button>
            </div>
          `
          : `<button type="button" class="btn-outline btn-sm" data-qty-delta="1" data-item-id="${escapeHtml(item.id)}">Add +</button>`;

      return `
        <article class="product-card-wrap">
          <div class="product-top">
            <span class="product-emoji" aria-hidden="true">${item.emoji}</span>
            <span class="product-tag">${escapeHtml(item.tag)}</span>
          </div>
          <div class="product-body">
            <h3>${escapeHtml(item.name)}</h3>
            <p class="product-vendor">${escapeHtml(vendor)} &bull; ~${item.prepMins}m prep</p>
            <p class="product-unit">${escapeHtml(item.unit)}</p>
          </div>
          <div class="product-footer">
            <div class="price-group">
              <span class="price-now">₹${item.price}</span>
              ${item.mrp > item.price ? `<span class="price-mrp">₹${item.mrp}</span>` : ''}
            </div>
            ${actionHtml}
          </div>
        </article>
      `;
    })
    .join('');
}

function adjustCart(itemId, delta) {
  const item = state.catalog.items.find((i) => i.id === itemId);
  if (!item) return;

  const next = Math.max(0, Math.min(20, (state.cart[itemId] || 0) + delta));
  if (next === 0) {
    delete state.cart[itemId];
    announce(`Removed ${item.name} from cart.`);
  } else {
    state.cart[itemId] = next;
    announce(`${item.name} quantity updated to ${next}.`);
  }

  saveCart();
  renderCatalog();
  updateCartUI();
}

function computeCartTotals() {
  let count = 0;
  let subtotal = 0;
  const lineItems = [];

  for (const [id, qty] of Object.entries(state.cart)) {
    const item = state.catalog.items.find((i) => i.id === id);
    if (!item || qty <= 0) continue;
    count += qty;
    subtotal += item.price * qty;
    lineItems.push({ ...item, qty, lineTotal: item.price * qty });
  }

  const deliveryFee = subtotal === 0 || subtotal >= 199 ? 0 : 12;
  const discount = state.promoApplied ? deliveryFee : 0;
  const total = Math.max(0, subtotal + deliveryFee - discount);
  return { count, subtotal, deliveryFee, discount, total, lineItems };
}

function updateCartUI() {
  const { count, subtotal, deliveryFee, discount, total, lineItems } = computeCartTotals();

  document.getElementById('header-cart-count').textContent = String(count);
  document.getElementById('header-cart-total').textContent = `₹${total}`;

  const floatBar = document.getElementById('floating-cart-bar');
  const showFloat = count > 0 && state.view === 'app' && state.appTab !== 'print';
  floatBar.hidden = !showFloat;
  document.getElementById('float-cart-items').textContent = `${count} item${count === 1 ? '' : 's'} in bag`;
  document.getElementById('float-cart-total').textContent = `₹${total} total`;

  const emptyState = document.getElementById('cart-empty-state');
  const filledState = document.getElementById('cart-filled-state');
  emptyState.hidden = count > 0;
  filledState.hidden = count === 0;

  const listEl = document.getElementById('cart-items-list');
  listEl.innerHTML = lineItems
    .map(
      (item) => `
      <li class="cart-row">
        <div class="cart-row-info">
          <strong>${item.emoji} ${escapeHtml(item.name)}</strong>
          <span>₹${item.price} &times; ${item.qty} = ₹${item.lineTotal}</span>
        </div>
        <div class="qty-stepper">
          <button type="button" class="qty-btn" data-qty-delta="-1" data-item-id="${escapeHtml(item.id)}" aria-label="Decrease ${escapeHtml(item.name)}">−</button>
          <span class="qty-val">${item.qty}</span>
          <button type="button" class="qty-btn" data-qty-delta="1" data-item-id="${escapeHtml(item.id)}" aria-label="Increase ${escapeHtml(item.name)}">+</button>
        </div>
      </li>
    `
    )
    .join('');

  document.getElementById('bill-subtotal').textContent = `₹${subtotal}`;
  document.getElementById('bill-delivery').textContent = deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`;
  document.getElementById('bill-discount-row').hidden = discount === 0;
  document.getElementById('bill-discount').textContent = `-₹${discount}`;
  document.getElementById('bill-total').textContent = `₹${total}`;
  document.getElementById('checkout-btn-total').textContent = `₹${total}`;
}

// =========================================================
// PRINT & XEROX STUDIO
// =========================================================
async function estimatePdfPages(file) {
  if (!file || !file.name.toLowerCase().endsWith('.pdf')) return null;
  try {
    const buffer = await file.slice(0, 2 * 1024 * 1024).arrayBuffer();
    const text = new TextDecoder('latin1').decode(buffer);
    const matches = text.match(/\/Type\s*\/Page\b/g);
    if (matches && matches.length > 0) return matches.length;
  } catch {
    return null;
  }
  return null;
}

function updatePrintSummary() {
  const form = document.getElementById('print-job-form');
  if (!form) return;

  const pages = Math.max(1, Math.min(500, Number(document.getElementById('print-pages').value) || 1));
  const copies = Math.max(1, Math.min(50, Number(document.getElementById('print-copies').value) || 1));
  const colorMode = form.querySelector('input[name="colorMode"]:checked')?.value || 'bw';
  const sides = form.querySelector('input[name="sides"]:checked')?.value || 'single';
  const binding = document.getElementById('print-binding').checked;
  const fulfillment = form.querySelector('input[name="fulfillment"]:checked')?.value || 'pickup';

  document.getElementById('print-delivery-fields').hidden = fulfillment !== 'delivery';

  const rate = colorMode === 'color' ? 8 : 2;
  const sideSave = sides === 'double' && pages > 1 ? 0.5 : 0;
  const perCopy = Math.max(2, Math.round(pages * (rate - sideSave)));
  const subtotal = perCopy * copies + (binding ? 15 * copies : 0);
  const delivery = fulfillment === 'delivery' ? 12 : 0;
  const total = subtotal + delivery;

  const fileInput = document.getElementById('print-file-input');
  const fileLabel = fileInput.files[0]?.name || state.sampleFileName || 'Upload PDF or use sample';

  document.getElementById('summary-file').textContent = fileLabel;
  document.getElementById('summary-pages').textContent = `${pages} × ${copies}`;
  document.getElementById('summary-mode').textContent = `${colorMode === 'color' ? 'Color' : 'B&W'}, ${sides === 'double' ? 'Double-sided' : 'Single-sided'}`;
  document.getElementById('summary-binding').textContent = binding ? `Spiral (+₹${15 * copies})` : 'None';
  document.getElementById('summary-subtotal').textContent = `₹${subtotal}`;
  document.getElementById('summary-delivery').textContent =
    fulfillment === 'delivery' ? '₹12 (Hostel/Block Drop)' : '₹0 (Self-Pickup)';
  document.getElementById('summary-total').textContent = `₹${total}`;
  document.getElementById('print-btn-total').textContent = `₹${total}`;
}

async function handlePrintSubmit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  if (!form.reportValidity()) return;

  const fileInput = document.getElementById('print-file-input');
  if (!fileInput.files[0] && !state.sampleFileName) {
    state.sampleFileName = 'Campus_Assignment_Demo.pdf';
  }

  const submitBtn = document.getElementById('submit-print-btn');
  submitBtn.disabled = true;

  try {
    const fd = new FormData(form);
    fd.set('binding', String(document.getElementById('print-binding').checked));
    if (!fileInput.files[0] && state.sampleFileName) {
      fd.set('sampleFileName', state.sampleFileName);
    }

    const res = await fetch('/api/print-jobs', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not queue print job.');

    await fetchOrders();
    renderStudentOrders();
    renderVendorOrders();
    openReceiptDialog(data.order);
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
  }
}

// =========================================================
// CHECKOUT & RECEIPT DIALOGS
// =========================================================
async function handleCheckoutSubmit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const errEl = document.getElementById('checkout-error');
  errEl.hidden = true;

  if (!form.checkValidity()) {
    const firstInvalid = form.querySelector(':invalid');
    if (firstInvalid) {
      firstInvalid.setAttribute('aria-invalid', 'true');
      firstInvalid.focus();
    }
    errEl.textContent = 'Please fill in your name, 10-digit phone number, and hostel/block room note.';
    errEl.hidden = false;
    return;
  }

  const btn = document.getElementById('place-order-btn');
  btn.disabled = true;

  try {
    const { lineItems } = computeCartTotals();
    const payload = {
      studentName: form.studentName.value.trim(),
      studentPhone: form.studentPhone.value.trim(),
      locationId: form.locationId.value,
      roomNote: form.roomNote.value.trim(),
      promoCode: state.promoApplied ? 'SANDIPFIRST' : '',
      paymentMethod: form.querySelector('input[name="paymentMethod"]:checked')?.value || 'UPI',
      items: lineItems.map((i) => ({ id: i.id, qty: i.qty }))
    };

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Order placement failed.');

    state.cart = {};
    state.promoApplied = false;
    saveCart();
    renderCatalog();
    updateCartUI();

    document.getElementById('cart-dialog').close();
    await fetchOrders();
    renderStudentOrders();
    renderVendorOrders();
    openReceiptDialog(data.order);
  } catch (err) {
    errEl.textContent = err.message;
    errEl.hidden = false;
  } finally {
    btn.disabled = false;
  }
}

function openReceiptDialog(order) {
  document.getElementById('receipt-id').textContent = order.id;
  document.getElementById('receipt-location').textContent = `${order.locationName} (${order.roomNote})`;
  document.getElementById('receipt-runner').textContent =
    order.fulfillment === 'pickup' ? 'Self-Pickup Counter' : `${order.runner.name} (${order.runner.year})`;
  document.getElementById('receipt-eta').textContent =
    order.fulfillment === 'pickup' ? 'Ready in ~10 mins' : `${order.etaMins} mins`;
  document.getElementById('receipt-total').textContent = `₹${order.total}`;
  document.getElementById('receipt-dialog').showModal();
  announce(`Order ${order.id} confirmed!`);
}

// =========================================================
// LIVE ORDERS & SHOPKEEPER PORTAL RENDERING
// =========================================================
const STATUS_LABELS = {
  placed: 'Order Placed',
  accepted: 'Shop Accepted',
  preparing: 'Preparing / Printing',
  ready_for_pickup: 'Ready for Pickup',
  out_for_delivery: 'Out with Runner',
  completed: 'Delivered / Collected'
};

function renderPipeline(order) {
  const orderFlow =
    order.fulfillment === 'pickup'
      ? ['placed', 'accepted', 'preparing', 'ready_for_pickup']
      : ['placed', 'accepted', 'preparing', 'out_for_delivery'];
  const currentIdx = order.status === 'completed' ? 4 : orderFlow.indexOf(order.status);

  const labels =
    order.fulfillment === 'pickup'
      ? ['Queued', 'Accepted', 'Printing', 'Ready']
      : ['Queued', 'Accepted', 'Packing', 'On Way'];

  return `
    <div class="status-pipeline" aria-label="Order progress">
      ${labels
        .map(
          (lbl, idx) =>
            `<span class="pipe-step ${idx <= currentIdx ? 'is-done' : ''}">${lbl}</span>`
        )
        .join('')}
    </div>
  `;
}

function renderStudentOrders() {
  const container = document.getElementById('student-orders-list');
  if (!container) return;

  if (state.orders.length === 0) {
    container.innerHTML = `<div class="order-card"><p>No orders placed yet. Try ordering snacks, food, or a printout!</p></div>`;
    return;
  }

  container.innerHTML = state.orders
    .slice(0, 15)
    .map(
      (o) => `
      <article class="order-card">
        <div class="order-card-head">
          <span class="mono-id"><strong>${escapeHtml(o.id)}</strong></span>
          <span class="status-badge status-${escapeHtml(o.status)}">${escapeHtml(STATUS_LABELS[o.status] || o.status)}</span>
        </div>
        <p class="order-meta-line"><strong>${escapeHtml(o.vendorName)}</strong> &bull; ${escapeHtml(o.locationName)}</p>
        <p class="order-meta-line">Note: ${escapeHtml(o.roomNote)} &bull; Runner: ${escapeHtml(o.runner?.name || 'Counter')}</p>
        <ul class="order-items-mini">
          ${o.items.map((it) => `<li>${it.qty} &times; ${escapeHtml(it.name)} (₹${it.price})</li>`).join('')}
        </ul>
        ${renderPipeline(o)}
        <div class="order-card-head">
          <span class="order-meta-line">${escapeHtml(o.paymentMethod)}</span>
          <strong>Total: ₹${o.total}</strong>
        </div>
      </article>
    `
    )
    .join('');
}

function renderVendorOrders() {
  const m = state.metrics;
  document.getElementById('kpi-total-orders').textContent = String(m.totalOrders || 0);
  document.getElementById('kpi-active-orders').textContent = String(m.activeOrders || 0);
  document.getElementById('kpi-calls-saved').textContent = String(m.busyCallsEliminated || 0);
  document.getElementById('kpi-km-saved').textContent = `${m.kmWalkSaved || 0} km`;
  document.getElementById('kpi-gmv').textContent = `₹${m.totalRevenue || 0}`;

  const grid = document.getElementById('vendor-orders-grid');
  if (!grid) return;

  const filtered = state.orders.filter(
    (o) => state.vendorFilter === 'all' || o.kind === state.vendorFilter
  );

  grid.innerHTML = filtered
    .map((o) => {
      const nextActions = [];
      if (o.status === 'placed') {
        nextActions.push({ status: 'accepted', label: 'Accept Ticket' });
      } else if (o.status === 'accepted') {
        nextActions.push({ status: 'preparing', label: o.kind === 'print' ? 'Start Printing' : 'Preparing Order' });
      } else if (o.status === 'preparing') {
        nextActions.push({
          status: o.fulfillment === 'pickup' ? 'ready_for_pickup' : 'out_for_delivery',
          label: o.fulfillment === 'pickup' ? 'Ready for Pickup' : 'Dispatch Runner'
        });
      } else if (o.status === 'ready_for_pickup' || o.status === 'out_for_delivery') {
        nextActions.push({ status: 'completed', label: 'Mark Completed' });
      }

      const fileDownloadBtn = o.printSpec?.storedFile
        ? `<a class="btn-outline btn-sm" href="/api/uploads/${encodeURIComponent(o.printSpec.storedFile)}">Download File</a>`
        : '';

      return `
        <article class="order-card">
          <div class="order-card-head">
            <span class="mono-id"><strong>${escapeHtml(o.id)}</strong> &bull; ${escapeHtml(o.kind.toUpperCase())}</span>
            <span class="status-badge status-${escapeHtml(o.status)}">${escapeHtml(STATUS_LABELS[o.status] || o.status)}</span>
          </div>
          <p class="order-meta-line"><strong>${escapeHtml(o.studentName)}</strong> (${escapeHtml(o.studentPhone)})</p>
          <p class="order-meta-line">📍 ${escapeHtml(o.locationName)} — ${escapeHtml(o.roomNote)}</p>
          <ul class="order-items-mini">
            ${o.items.map((it) => `<li>${it.qty} &times; ${escapeHtml(it.name)}</li>`).join('')}
          </ul>
          <div class="vendor-actions">
            ${nextActions
              .map(
                (act) =>
                  `<button type="button" class="btn-primary btn-sm" data-advance-order="${escapeHtml(o.id)}" data-next-status="${act.status}">${act.label}</button>`
              )
              .join('')}
            ${fileDownloadBtn}
            <strong style="margin-inline-start: auto;">₹${o.total}</strong>
          </div>
        </article>
      `;
    })
    .join('');
}

// =========================================================
// EVENT WIRING
// =========================================================
function bindGlobalEvents() {
  document.addEventListener('click', async (e) => {
    const viewTrigger = e.target.closest('[data-view-target]');
    if (viewTrigger) {
      e.preventDefault();
      switchView(viewTrigger.dataset.viewTarget, viewTrigger.dataset.appTab);
      return;
    }

    const tabTrigger = e.target.closest('[data-app-tab]');
    if (tabTrigger && !tabTrigger.hasAttribute('data-view-target')) {
      switchAppTab(tabTrigger.dataset.appTab);
      return;
    }

    const jumpTrigger = e.target.closest('[data-app-tab-jump]');
    if (jumpTrigger) {
      switchAppTab(jumpTrigger.dataset.appTabJump);
      return;
    }

    const mapPin = e.target.closest('[data-map-loc]');
    if (mapPin) {
      selectMapLocation(mapPin.dataset.mapLoc);
      return;
    }

    const catChip = e.target.closest('[data-category]');
    if (catChip) {
      state.category = catChip.dataset.category;
      renderCatalog();
      return;
    }

    const vendorChip = e.target.closest('[data-vendor-filter]');
    if (vendorChip) {
      state.vendorFilter = vendorChip.dataset.vendorFilter;
      document.querySelectorAll('[data-vendor-filter]').forEach((c) => {
        c.classList.toggle('is-active', c.dataset.vendorFilter === state.vendorFilter);
      });
      renderVendorOrders();
      return;
    }

    const qtyBtn = e.target.closest('[data-qty-delta]');
    if (qtyBtn) {
      adjustCart(qtyBtn.dataset.itemId, Number(qtyBtn.dataset.qtyDelta));
      return;
    }

    const advanceBtn = e.target.closest('[data-advance-order]');
    if (advanceBtn) {
      advanceBtn.disabled = true;
      await fetch(`/api/orders/${encodeURIComponent(advanceBtn.dataset.advanceOrder)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: advanceBtn.dataset.nextStatus })
      });
      await fetchOrders();
      renderVendorOrders();
      renderStudentOrders();
      announce(`Updated order ${advanceBtn.dataset.advanceOrder}.`);
    }
  });

  document.getElementById('map-order-here-btn')?.addEventListener('click', () => {
    state.selectedLocationId = state.mapLocationId;
    renderLocationSelects();
    switchView('app', 'catalog');
  });

  document.getElementById('active-location-select')?.addEventListener('change', (e) => {
    state.selectedLocationId = e.target.value;
    renderLocationSelects();
  });

  document.getElementById('catalog-search-input')?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderCatalog();
  });

  document.getElementById('catalog-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    renderCatalog();
  });

  // Cart & Receipt Dialogs
  const cartDialog = document.getElementById('cart-dialog');
  const receiptDialog = document.getElementById('receipt-dialog');

  const openCart = () => {
    updateCartUI();
    cartDialog.showModal();
  };

  document.getElementById('open-cart-btn')?.addEventListener('click', openCart);
  document.getElementById('float-open-cart-btn')?.addEventListener('click', openCart);
  document.getElementById('close-cart-dialog')?.addEventListener('click', () => cartDialog.close());

  cartDialog?.addEventListener('close', () => {
    cartDialog.returnValue = '';
  });
  receiptDialog?.addEventListener('close', () => {
    receiptDialog.returnValue = '';
  });

  document.getElementById('receipt-close-btn')?.addEventListener('click', () => receiptDialog.close());
  document.getElementById('receipt-track-btn')?.addEventListener('click', () => {
    receiptDialog.close();
    switchView('app', 'orders');
  });

  document.getElementById('apply-promo-btn')?.addEventListener('click', () => {
    const code = document.getElementById('promo-code-input').value.trim().toUpperCase();
    const fb = document.getElementById('promo-feedback');
    if (code === 'SANDIPFIRST') {
      state.promoApplied = true;
      fb.textContent = 'SANDIPFIRST applied! Campus delivery fee waived.';
    } else {
      state.promoApplied = false;
      fb.textContent = 'Invalid promo. Try SANDIPFIRST for free campus delivery.';
    }
    updateCartUI();
  });

  const checkoutForm = document.getElementById('checkout-form');
  checkoutForm?.addEventListener('submit', handleCheckoutSubmit);
  checkoutForm?.addEventListener('input', (e) => {
    if (e.target.matches('input, select')) {
      e.target.removeAttribute('aria-invalid');
    }
  });

  // Print Studio listeners
  const printForm = document.getElementById('print-job-form');
  printForm?.addEventListener('input', updatePrintSummary);
  printForm?.addEventListener('change', updatePrintSummary);
  printForm?.addEventListener('submit', handlePrintSubmit);

  const fileInput = document.getElementById('print-file-input');
  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    state.sampleFileName = '';
    document.getElementById('dropzone-filename').textContent = `Selected: ${file.name}`;
    const detectedPages = await estimatePdfPages(file);
    if (detectedPages) {
      document.getElementById('print-pages').value = String(detectedPages);
      announce(`Detected ${detectedPages} pages in ${file.name}.`);
    }
    updatePrintSummary();
  });

  document.getElementById('use-sample-pdf-btn')?.addEventListener('click', () => {
    state.sampleFileName = 'EE_Project_Report.pdf';
    document.getElementById('dropzone-filename').textContent = 'Ready: EE_Project_Report.pdf (14 pages)';
    document.getElementById('print-pages').value = '14';
    updatePrintSummary();
    announce('Sample document EE_Project_Report.pdf loaded with 14 pages.');
  });

  // Refresh & Rush Hour Simulator
  document.getElementById('refresh-orders-btn')?.addEventListener('click', async () => {
    await fetchOrders();
    renderStudentOrders();
  });

  document.getElementById('simulate-rush-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Dispatching 5 Simultaneous Orders...';
    try {
      await fetch('/api/simulate-rush', { method: 'POST' });
      await fetchOrders();
      renderVendorOrders();
      renderStudentOrders();
      announce('5 concurrent rush-hour student orders added to queue with zero busy calls.');
    } finally {
      btn.disabled = false;
      btn.textContent = '⚡ Simulate 5 Simultaneous Rush Orders';
    }
  });
}

function registerPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  const installBtn = document.getElementById('install-pwa-btn');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    if (installBtn) installBtn.hidden = false;
  });
  installBtn?.addEventListener('click', async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    installBtn.hidden = true;
  });
}

init();
