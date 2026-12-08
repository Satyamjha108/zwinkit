import {
  getOrders,
  updateOrderStatus,
  simulateRushOrders,
  onOrdersSynced,
  initThemeToggle,
  escapeHtml,
  apiUrl
} from './store.js';

const state = {
  orders: [],
  metrics: {},
  kindFilter: 'all',
  shopFilter: 'all'
};

const STATUS_LABELS = {
  placed: 'Order Placed',
  accepted: 'Shop Accepted',
  preparing: 'Preparing / Printing',
  ready_for_pickup: 'Ready for Pickup',
  out_for_delivery: 'Out with Runner',
  completed: 'Delivered / Collected'
};

let toastTimer = null;

function announce(msg) {
  const el = document.getElementById('live-announcer');
  if (el) el.textContent = msg;
  const toast = document.getElementById('toast-banner');
  if (toast) {
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3200);
  }
}

function timeAgo(iso) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  return `${Math.round(mins / 60)}h ago`;
}

async function refresh() {
  const data = await getOrders();
  state.orders = data.orders || [];
  state.metrics = data.metrics || {};
  const syncPill = document.getElementById('sync-status-pill');
  if (syncPill && data.database) {
    const label = data.database === 'mongodb' ? 'MongoDB Synced' : 'Live Cloud Sync';
    syncPill.innerHTML = `<span class="dot-pulse" aria-hidden="true"></span> ${label}`;
  }
  render();
}

function render() {
  const m = state.metrics;
  document.getElementById('kpi-total-orders').textContent = String(m.totalOrders || 0);
  document.getElementById('kpi-active-orders').textContent = String(m.activeOrders || 0);
  document.getElementById('kpi-calls-saved').textContent = String(m.busyCallsEliminated || 0);
  document.getElementById('kpi-km-saved').textContent = `${m.kmWalkSaved || 0} km`;
  document.getElementById('kpi-gmv').textContent = `₹${m.totalRevenue || 0}`;

  const strip = document.getElementById('queue-summary-strip');
  if (strip) {
    const placed = state.orders.filter((o) => o.status === 'placed' || o.status === 'accepted').length;
    const prep = state.orders.filter((o) => o.status === 'preparing').length;
    const out = state.orders.filter((o) => o.status === 'out_for_delivery' || o.status === 'ready_for_pickup').length;
    const done = state.orders.filter((o) => o.status === 'completed').length;
    strip.innerHTML = `
      <span class="queue-pill">🟡 New / Accepted: ${placed}</span>
      <span class="queue-pill">🟣 Preparing / Printing: ${prep}</span>
      <span class="queue-pill">🟢 Ready / Out: ${out}</span>
      <span class="queue-pill">⚪ Completed: ${done}</span>
    `;
  }

  const grid = document.getElementById('vendor-orders-grid');
  if (!grid) return;

  const filtered = state.orders.filter((o) => {
    const matchKind = state.kindFilter === 'all' || o.kind === state.kindFilter;
    const matchShop =
      state.shopFilter === 'all' ||
      (o.vendorName && o.vendorName.toLowerCase().includes(state.shopFilter.toLowerCase()));
    return matchKind && matchShop;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="order-card glass-panel"><h3>No tickets in this filter</h3><p class="order-meta-line">Try switching shop or category filter, or simulate rush orders.</p></div>`;
    return;
  }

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
        ? `<a class="btn-outline btn-sm" href="${apiUrl(`/api/uploads/${encodeURIComponent(o.printSpec.storedFile)}`)}">Download File</a>`
        : '';

      return `
        <article class="order-card glass-panel">
          <div class="order-card-head">
            <span class="mono-id"><strong>${escapeHtml(o.id)}</strong> &bull; ${escapeHtml(o.kind.toUpperCase())} &bull; ${timeAgo(o.createdAt)}</span>
            <span class="status-badge status-${escapeHtml(o.status)}">${escapeHtml(STATUS_LABELS[o.status] || o.status)}</span>
          </div>
          <p class="order-meta-line"><strong>${escapeHtml(o.vendorName)}</strong></p>
          <p class="order-meta-line">Student: <strong>${escapeHtml(o.studentName)}</strong> (${escapeHtml(o.studentPhone)})</p>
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
            <strong class="ticket-total">₹${o.total}</strong>
          </div>
        </article>
      `;
    })
    .join('');
}

initThemeToggle(document.getElementById('theme-toggle-btn'));
refresh();

onOrdersSynced(refresh);
setInterval(refresh, 6000);

document.addEventListener('click', async (e) => {
  const filterChip = e.target.closest('[data-vendor-filter]');
  if (filterChip) {
    state.kindFilter = filterChip.dataset.vendorFilter;
    document.querySelectorAll('[data-vendor-filter]').forEach((c) => {
      c.classList.toggle('is-active', c.dataset.vendorFilter === state.kindFilter);
    });
    render();
    return;
  }

  const advanceBtn = e.target.closest('[data-advance-order]');
  if (advanceBtn) {
    advanceBtn.disabled = true;
    await updateOrderStatus(advanceBtn.dataset.advanceOrder, advanceBtn.dataset.nextStatus);
    await refresh();
    announce(`Updated order ${advanceBtn.dataset.advanceOrder}.`);
  }
});

document.getElementById('shop-selector')?.addEventListener('change', (e) => {
  state.shopFilter = e.target.value;
  render();
});

document.getElementById('refresh-vendor-btn')?.addEventListener('click', refresh);

document.getElementById('simulate-rush-btn')?.addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.textContent = 'Dispatching 5 Simultaneous Orders...';
  try {
    await simulateRushOrders();
    await refresh();
    announce('5 simultaneous campus orders queued without any busy phone lines.');
  } finally {
    btn.disabled = false;
    btn.textContent = '⚡ Simulate 5 Simultaneous Rush Orders';
  }
});
