import { CAMPUS_LOCATIONS, initThemeToggle } from './store.js';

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

let selectedMapId = 'boys-hostel-b';

function renderPins() {
  const container = document.getElementById('map-pin-buttons');
  if (!container) return;

  container.innerHTML = CAMPUS_LOCATIONS.map((loc) => {
    const coords = MAP_PIN_COORDS[loc.id];
    if (!coords) return '';
    return `
      <button
        type="button"
        class="map-pin-btn ${loc.id === selectedMapId ? 'is-selected' : ''}"
        style="left: ${coords.x}%; top: ${coords.y}%;"
        data-map-loc="${loc.id}"
      >
        ${coords.short}
      </button>
    `;
  }).join('');
}

function selectMapLocation(locId) {
  const loc = CAMPUS_LOCATIONS.find((l) => l.id === locId);
  if (!loc) return;
  selectedMapId = locId;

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
  document.getElementById('map-order-here-link').href = `./app.html?loc=${encodeURIComponent(loc.id)}`;
}

initThemeToggle(document.getElementById('theme-toggle-btn'));
renderPins();
selectMapLocation(selectedMapId);

document.getElementById('map-pin-buttons')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-map-loc]');
  if (btn) selectMapLocation(btn.dataset.mapLoc);
});
