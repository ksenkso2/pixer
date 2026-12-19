// game.js — the orchestrator.
//
// Owns updates loading, the DOM shell (toolbar, changelog, toast, feature card,
// tour, debug panel) and the world state the Phaser scene renders from.
// Rendering itself lives in the Phaser scene (world-scene.js); this file wires
// the DOM and state around it.

import Phaser from './node_modules/phaser/dist/phaser.esm.js';
import { WorldScene } from './world-scene.js';
import { startTour } from './tour.js';
import { daylight } from './world.js';
import { initDebugPanel } from './debug.js';
import { createDebugApi } from './debug-api.js';
import {
  fetchUpdates,
  markSeen,
  worldAgeDays,
  allFeatures,
  unseenUpdates,
} from './updates.js';

import { worldState } from './world-state.js';

const worldAgeEl = document.getElementById('world-age');
const refreshBtn = document.getElementById('refresh-btn');
const changelogBtn = document.getElementById('changelog-btn');
const changelog = document.getElementById('changelog');
const changelogList = document.getElementById('changelog-list');
const changelogClose = document.getElementById('changelog-close');
const changelogBadge = document.getElementById('changelog-badge');
const changelogFooter = document.getElementById('changelog-footer');
const toast = document.getElementById('toast');
const toastTour = document.getElementById('toast-tour');
const toastDismiss = document.getElementById('toast-dismiss');
const featureCard = document.getElementById('feature-card');
const featureCardLabel = document.getElementById('feature-card-label');
const featureCardNote = document.getElementById('feature-card-note');
const featureCardClose = document.getElementById('feature-card-close');
const plantBtn = document.getElementById('plant-btn');

const game = new Phaser.Game({
  type: Phaser.AUTO,
  scale: { mode: Phaser.Scale.RESIZE },
  parent: 'game-container',
  pixelArt: true,
  backgroundColor: '#80c6ee',
  banner: false,
  scene: [WorldScene],
});

// The Phaser canvas element — created on boot, so always looked up lazily.
function worldCanvas() {
  return document.querySelector('canvas');
}

let updates = [];
let tourActive = false;
const spawnedFlowers = [];

// ---------- updates / toast ----------

async function load() {
  try {
    updates = await fetchUpdates();
  } catch (err) {
    console.error(err);
    updates = [];
  }
  // keep any flowers the user planted — they live in the world, not in the updates
  worldState.features = allFeatures(updates).concat(spawnedFlowers);
  renderWorldAge();
  renderChangelog();
  checkToast();
}

function renderWorldAge() {
  const days = worldAgeDays(updates);
  worldAgeEl.textContent = `Day ${days + 1}`;
}

function checkToast() {
  const unseen = unseenUpdates(updates);
  changelogBadge.hidden = unseen.length === 0;
  changelogBadge.textContent = String(unseen.length);
  if (unseen.length === 0) {
    toast.hidden = true;
    return;
  }
  const latest = unseen[unseen.length - 1];
  toast.hidden = false;
  toast.dataset.updateId = latest.id;
}

function hideToast() {
  toast.hidden = true;
}

// ---------- changelog ----------

function renderChangelog() {
  changelogList.innerHTML = '';
  const totalFeatures = updates.reduce(
    (sum, u) => sum + (u.features || []).length, 0
  );
  changelogFooter.textContent = `${updates.length} update${updates.length === 1 ? '' : 's'} · ${totalFeatures} feature${totalFeatures === 1 ? '' : 's'}`;
  if (!updates.length) {
    const li = document.createElement('li');
    li.className = 'changelog-item';
    li.innerHTML = '<p>No updates yet. Add one with <code>npm run update -- --file payload.json</code>.</p>';
    changelogList.appendChild(li);
    return;
  }
  const ordered = updates.slice().reverse();
  for (const update of ordered) {
    const li = document.createElement('li');
    li.className = 'changelog-item';
    const featureCount = (update.features || []).length;
    li.innerHTML = `
      <div class="date">${update.date}</div>
      <h3>${escapeHtml(update.title)}</h3>
      <p>${escapeHtml(update.description || '')}</p>
      <span class="feat-count">${featureCount} feature${featureCount === 1 ? '' : 's'}</span>
      <button class="btn btn-dark btn-small" data-update-id="${escapeHtml(update.id)}">tour</button>
    `;
    const btn = li.querySelector('button');
    btn.addEventListener('click', () => tourUpdate(update));
    changelogList.appendChild(li);
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function tourUpdate(update) {
  if (tourActive || !worldState.view) return;
  const features = worldState.features.filter(f => f.updateId === update.id);
  if (!features.length) return;
  tourActive = true;
  changelog.hidden = true;
  hideFeatureCard();
  setPlantMode(false);
  hideToast();
  startTour({
    view: worldState.view,
    features,
    onDone: () => {
      tourActive = false;
      markSeen(update.id);
      checkToast();
      renderChangelog();
    },
  });
}

// ---------- interactivity ----------

const FLOWER_COLORS = ['#ff7eb6', '#ffd76a', '#a8dff0', '#c96f4a', '#ff9eb6', '#9ed07a'];

let selected = null;

function placeCard() {
  const b = worldState.view?.rect(selected);
  if (!b || b.left + b.width < 0 || b.left > innerWidth || b.top > innerHeight || b.top + b.height < 0) {
    hideFeatureCard();
    return;
  }
  const w = featureCard.offsetWidth, h = featureCard.offsetHeight;
  const x = b.left + b.width + w + 20 < innerWidth ? b.left + b.width + 12 : b.left - w - 12;
  const nearTop = b.top - h - 10;
  const y = x < 8 ? (nearTop > 8 ? nearTop : b.top + b.height + 10) : b.top + (b.height - h) / 2;
  featureCard.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px';
  featureCard.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px';
}

function showFeatureCard(feature) {
  selected = feature;
  featureCardLabel.textContent = feature.label || feature.type;
  featureCardNote.textContent = feature.note || '';
  featureCard.hidden = false;
  placeCard();
}

function hideFeatureCard() {
  selected = null;
  featureCard.hidden = true;
}

function spawnFlower(x, y) {
  const flower = {
    type: 'flower',
    x: Math.round(x),
    y: Math.round(y),
    color: FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)],
    label: 'A flower you planted',
    note: 'You planted this one.',
    updateId: 'spawned',
  };
  spawnedFlowers.push(flower);
  worldState.features.push(flower);
  debugPanel.refresh();
}

let plantMode = false;

function setPlantMode(on) {
  plantMode = on;
  plantBtn.classList.toggle('active', on);
  plantBtn.setAttribute('aria-pressed', String(on));
  document.body.classList.toggle('plant-mode', on);
  if (on) hideFeatureCard();
}

plantBtn.addEventListener('click', () => setPlantMode(!plantMode));

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !plantMode) return;
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (!document.getElementById('tour-overlay').hidden) return;
  setPlantMode(false);
});

worldState.onSelect = (feature, ground) => {
  if (tourActive) return;
  if (plantMode) {
    if (ground) spawnFlower(ground.x, ground.y);
    return;
  }
  if (feature) showFeatureCard(feature);
  else hideFeatureCard();
};

const period = document.getElementById('period');
worldState.onFrame = (t) => {
  if (selected) placeCard();
  const { elevation, phase } = daylight(t);
  const name = elevation < -0.1 ? 'Night' : elevation < 0.28
    ? (Math.cos(phase) > 0 ? 'Dawn' : 'Dusk')
    : (Math.cos(phase) > 0 ? 'Morning' : 'Afternoon');
  if (period.textContent !== name) {
    period.textContent = name;
    document.body.classList.toggle('night', name === 'Night');
  }
};

document.getElementById('zoom-in').onclick = () => worldState.view?.controls.magnify(1.2);
document.getElementById('zoom-out').onclick = () => worldState.view?.controls.magnify(1/1.2);
document.getElementById('reset-view').onclick = () => worldState.view?.controls.reset();

featureCardClose.addEventListener('click', () => {
  hideFeatureCard();
});

document.addEventListener('click', (e) => {
  // clicking outside the card hides it
  if (!featureCard.hidden && !featureCard.contains(e.target) && e.target !== worldCanvas()) {
    hideFeatureCard();
  }
});

// ---------- wiring ----------

refreshBtn.addEventListener('click', async () => {
  await load();
  debugPanel.refresh();
});

changelogBtn.addEventListener('click', () => {
  changelog.hidden = !changelog.hidden;
});

changelogClose.addEventListener('click', () => {
  changelog.hidden = true;
});

toastTour.addEventListener('click', () => {
  const id = toast.dataset.updateId;
  const update = updates.find((u) => u.id === id);
  if (update) {
    changelog.hidden = true;
    tourUpdate(update);
  }
});

toastDismiss.addEventListener('click', () => {
  hideToast();
});

// ---------- start ----------

// ── debug API — the same operations as the debug panel, exposed for scripting ──
const debugApi = createDebugApi({
  getFeatures: () => worldState.features,
  setFeatures: (newFeatures) => { worldState.features = newFeatures; },
  getSpawnedFlowers: () => spawnedFlowers,
  setSpawnedFlowers: (flowers) => { spawnedFlowers.splice(0, spawnedFlowers.length, ...flowers); },
  getPerspectiveGrid: () => worldState.perspectiveGrid,
  setPerspectiveGrid: (visible) => { worldState.perspectiveGrid = visible; },
});
// Reads the WebGL snapshot via the running game — used by the golden check and
// the e2e test to inspect the rendered world.
window.pixer = debugApi;
window.pixer.bounds = index => worldState.view?.rect(worldState.features[index]);
window.pixer.snapshot = (callback) => game.renderer.snapshot(callback);

const debugPanel = initDebugPanel({ api: debugApi });

load().then(() => {
  debugPanel.refresh();
});
