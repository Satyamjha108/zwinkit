import {
  getCatalog,
  getOrders,
  createOrder,
  createPrintOrder,
  onOrdersSynced,
  initThemeToggle,
  escapeHtml
} from './store.js';

const state = {
  appTab: 'catalog',
  category: 'all',
  searchQuery: '',
  selectedLocationId: 'boys-hostel-b',
  catalog: { locations: [], vendors: [], items: [] },
  orders: [],
  metrics: {},
  cart: loadCart(),
  promoApplied: false,
  sampleFileName: '',
  deferredInstallPrompt: null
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

let toastTimer = null;

function announce(message) {
  const el = document.getElementById('live-announcer');
  if (el) el.textContent = message;
  const toast = document.getElementById('toast-banner');
  if (toast) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3200);
  }
}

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

async function init() {
  installDialogClosedByFallback();
  initThemeToggle(document.getElementById('theme-toggle-btn'));
  registerPWA();
  bindEvents();

  const params = new URLSearchParams(window.location.search);
  const locParam = params.get('loc');

  state.catalog = await getCatalog();
  if (locParam && state.catalog.locations.some((l) => l.id === locParam)) {
    state.selectedLocationId = locParam;
  }

  await refreshOrders();
  renderLocationSelects();
  updatePrintSummary();
  updateCartUI();

  const hash = window.location.hash.replace('#', '');
  if (['food', 'essentials', 'print', 'orders', 'catalog'].includes(hash)) {
    switchAppTab(hash);
  } else {
    switchAppTab('catalog');
  }

  onOrdersSynced(async () => {
    await refreshOrders();
    renderStudentOrders();
  });

  setInterval(async () => {
    if (state.appTab === 'orders') {
      await refreshOrders();
      renderStudentOrders();
    }
  }, 6000);
}

async function refreshOrders() {
  const data = await getOrders();
  state.orders = data.orders || [];
  state.metrics = data.metrics || {};
  const badge = document.getElementById('active-orders-badge');
  if (badge) badge.textContent = String(state.metrics.activeOrders || 0);
  const syncPill = document.getElementById('sync-status-pill');
  if (syncPill && data.database) {
    const label = data.database === 'mongodb' ? 'MongoDB Synced' : 'Live Cloud Sync';
    syncPill.innerHTML = `<span class="dot-pulse" aria-hidden="true"></span> ${label}`;
  }
}

function switchAppTab(tabName) {
  state.appTab = tabName;

  document.querySelectorAll('[data-app-tab]').forEach((btn) => {
    const active = btn.dataset.appTab === tabName;
    btn.classList.toggle('is-active', active);
    if (btn.getAttribute('role') === 'tab') {
      btn.setAttribute('aria-selected', String(active));
    }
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
    refreshOrders().then(renderStudentOrders);
  }

  updateCartUI();
}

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
  const activeLoc = state.catalog.locations.find((l) => l.id === state.selectedLocationId);
  const pill = document.getElementById('active-eta-pill');
  if (activeLoc && pill) {
    pill.textContent = `⚡ ${activeLoc.zwinkitEtaMins} min ETA • Saves ${activeLoc.distanceKm} km walk`;
  }
}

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
      <div class="order-card glass-panel">
        <h3>No matching campus items</h3>
        <p class="order-meta-line">Try clearing your search or switching category pills.</p>
        <button type="button" class="btn-outline btn-sm" id="reset-catalog-filters-btn">Show All Items</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered
    .map((item) => {
      const qty = state.cart[item.id] || 0;
      const vendor = getVendorName(item.vendorId);
      const pctOff = item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;
      const actionHtml =
        qty > 0
          ? `<div class="qty-stepper" aria-label="Quantity for ${escapeHtml(item.name)}">
               <button type="button" class="qty-btn" data-qty-delta="-1" data-item-id="${escapeHtml(item.id)}" aria-label="Decrease quantity of ${escapeHtml(item.name)}">−</button>
               <span class="qty-val">${qty}</span>
               <button type="button" class="qty-btn" data-qty-delta="1" data-item-id="${escapeHtml(item.id)}" aria-label="Increase quantity of ${escapeHtml(item.name)}">+</button>
             </div>`
          : `<button type="button" class="btn-outline btn-sm" data-qty-delta="1" data-item-id="${escapeHtml(item.id)}">Add +</button>`;

      return `
        <article class="product-card-wrap glass-panel">
          <div class="product-top">
            <span class="product-emoji" aria-hidden="true">${item.emoji}</span>
            <span class="product-tag">${escapeHtml(item.tag)}</span>
          </div>
          <div class="product-body">
            <h3>${escapeHtml(item.name)}</h3>
            <p class="product-vendor">${escapeHtml(vendor)} &bull; ⚡ ${item.prepMins}m prep</p>
            <p class="product-unit">${escapeHtml(item.unit)}</p>
          </div>
          <div class="product-footer">
            <div class="price-group">
              <span class="price-now">₹${item.price}</span>
              ${item.mrp > item.price ? `<span class="price-mrp">₹${item.mrp}</span><span class="discount-badge">${pctOff}% OFF</span>` : ''}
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
  floatBar.hidden = !(count > 0 && state.appTab !== 'print');
  document.getElementById('float-cart-items').textContent = `${count} item${count === 1 ? '' : 's'} in bag`;
  document.getElementById('float-cart-total').textContent = `₹${total} total`;

  document.getElementById('cart-empty-state').hidden = count > 0;
  document.getElementById('cart-filled-state').hidden = count === 0;

  document.getElementById('cart-items-list').innerHTML = lineItems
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

    const data = await createPrintOrder(fd);
    await refreshOrders();
    renderStudentOrders();
    openReceiptDialog(data.order);
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
  }
}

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
    const data = await createOrder({
      studentName: form.studentName.value.trim(),
      studentPhone: form.studentPhone.value.trim(),
      locationId: form.locationId.value,
      roomNote: form.roomNote.value.trim(),
      promoCode: state.promoApplied ? 'SANDIPFIRST' : '',
      paymentMethod: form.querySelector('input[name="paymentMethod"]:checked')?.value || 'UPI',
      items: lineItems.map((i) => ({ id: i.id, qty: i.qty }))
    });

    state.cart = {};
    state.promoApplied = false;
    saveCart();
    renderCatalog();
    updateCartUI();

    document.getElementById('cart-dialog').close();
    await refreshOrders();
    renderStudentOrders();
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

const STATUS_LABELS = {
  placed: 'Order Placed',
  accepted: 'Shop Accepted',
  preparing: 'Preparing / Printing',
  ready_for_pickup: 'Ready for Pickup',
  out_for_delivery: 'Out with Runner',
  completed: 'Delivered / Collected'
};

function renderPipeline(order) {
  const flow =
    order.fulfillment === 'pickup'
      ? ['placed', 'accepted', 'preparing', 'ready_for_pickup']
      : ['placed', 'accepted', 'preparing', 'out_for_delivery'];
  const currentIdx = order.status === 'completed' ? 4 : flow.indexOf(order.status);
  const labels =
    order.fulfillment === 'pickup'
      ? ['Queued', 'Accepted', 'Printing', 'Ready']
      : ['Queued', 'Accepted', 'Packing', 'On Way'];

  return `
    <div class="status-pipeline" aria-label="Order progress">
      ${labels.map((lbl, idx) => `<span class="pipe-step ${idx <= currentIdx ? 'is-done' : ''}">${lbl}</span>`).join('')}
    </div>
  `;
}

function renderStudentOrders() {
  const container = document.getElementById('student-orders-list');
  if (!container) return;

  if (state.orders.length === 0) {
    container.innerHTML = `<div class="order-card glass-panel"><p>No orders placed yet. Add snacks, food, or printouts to get started!</p></div>`;
    return;
  }

  container.innerHTML = state.orders
    .slice(0, 15)
    .map(
      (o) => {
        const reorderable = o.items?.some((it) => it.id && state.catalog.items.some((c) => c.id === it.id));
        return `
      <article class="order-card glass-panel">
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
          <div style="display:flex;align-items:center;gap:0.55rem;">
            ${reorderable ? `<button type="button" class="btn-outline btn-sm" data-reorder-id="${escapeHtml(o.id)}">Order Again</button>` : ''}
            <strong>Total: ₹${o.total}</strong>
          </div>
        </div>
      </article>
    `;
      }
    )
    .join('');
}

function bindEvents() {
  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-app-tab]');
    if (tabBtn) {
      switchAppTab(tabBtn.dataset.appTab);
      return;
    }

    const catChip = e.target.closest('[data-category]');
    if (catChip) {
      state.category = catChip.dataset.category;
      renderCatalog();
      return;
    }

    if (e.target.closest('#reset-catalog-filters-btn')) {
      state.category = 'all';
      state.searchQuery = '';
      const searchInput = document.getElementById('catalog-search-input');
      if (searchInput) searchInput.value = '';
      switchAppTab('catalog');
      return;
    }

    const reorderBtn = e.target.closest('[data-reorder-id]');
    if (reorderBtn) {
      const ord = state.orders.find((o) => o.id === reorderBtn.dataset.reorderId);
      if (ord) {
        let added = 0;
        for (const it of ord.items || []) {
          if (it.id && state.catalog.items.some((c) => c.id === it.id)) {
            state.cart[it.id] = Math.min(20, (state.cart[it.id] || 0) + (Number(it.qty) || 1));
            added++;
          }
        }
        if (added > 0) {
          saveCart();
          updateCartUI();
          announce(`Added ${added} item(s) from ${ord.id} to your cart.`);
          document.getElementById('cart-dialog')?.showModal();
        }
      }
      return;
    }

    const qtyBtn = e.target.closest('[data-qty-delta]');
    if (qtyBtn) {
      adjustCart(qtyBtn.dataset.itemId, Number(qtyBtn.dataset.qtyDelta));
    }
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
    switchAppTab('orders');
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
    if (e.target.matches('input, select')) e.target.removeAttribute('aria-invalid');
  });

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

  document.getElementById('refresh-orders-btn')?.addEventListener('click', async () => {
    await refreshOrders();
    renderStudentOrders();
  });
}

function registerPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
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
