// game.js — the orchestrator.
//
// Owns updates loading, the DOM shell (toolbar, changelog, toast, feature card,
// tour, debug panel) and the world state the Phaser scene renders from.
// Rendering itself lives in the Phaser scene (world-scene.js); this file wires
// the DOM and state around it.

import Phaser from './node_modules/phaser/dist/phaser.esm.js';
import { WorldScene } from './world-scene.js';
import { featureBounds } from './features/index.js';
import { startTour } from './tour.js';
import { time } from './time.js';
import { initDebugPanel } from './debug.js';
import { createDebugApi } from './debug-api.js';
import {
  fetchUpdates,
  markSeen,
  worldAgeDays,
  allFeatures,
  unseenUpdates,
} from './updates.js';
import { WORLD_W, WORLD_H, CANVAS_W, CONTENT_OFFSET_X, DEVICE_W, DEVICE_H } from './constants.js';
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
  width: DEVICE_W,
  height: DEVICE_H,
  parent: 'game-container',
  pixelArt: true,
  backgroundColor: '#000000',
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
  worldAgeEl.textContent = `world age: ${days} day${days === 1 ? '' : 's'}`;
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
  toastTour.textContent = unseen.length > 1 ? `see what's new (${unseen.length})` : "see what's new";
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
  if (tourActive) return;
  const features = (update.features || []).map((f) => ({ ...f, updateId: update.id }));
  if (!features.length) return;
  tourActive = true;
  hideToast();
  startTour({
    canvas: worldCanvas(),
    features,
    getTime: () => time.getTime(performance.now()),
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

function canvasRect() {
  return worldCanvas().getBoundingClientRect();
}

function featureAt(wx, wy, t) {
  // iterate in reverse so the front-most feature wins
  for (let i = worldState.features.length - 1; i >= 0; i--) {
    const f = worldState.features[i];
    const b = featureBounds(f, t);
    if (wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h) {
      return f;
    }
  }
  return null;
}

function showFeatureCard(feature, t) {
  featureCardLabel.textContent = feature.label || feature.type;
  featureCardNote.textContent = feature.note || '';
  const rect = canvasRect();
  const scaleX = rect.width / CANVAS_W;
  const scaleY = rect.height / WORLD_H;
  const b = featureBounds(feature, t);
  const fx = rect.left + (b.x + CONTENT_OFFSET_X + b.w / 2) * scaleX;
  const fy = rect.top + (b.y + b.h / 2) * scaleY;
  featureCard.hidden = false;
  const cardW = featureCard.offsetWidth;
  const cardH = featureCard.offsetHeight;
  const margin = 12;
  // prefer the side of the feature with room; never cover the feature itself
  const roomRight = window.innerWidth - fx;
  let left = fx + b.w * scaleX / 2 + margin;
  if (left + cardW > window.innerWidth - 8 && roomRight < cardW + margin * 2) {
    left = fx - b.w * scaleX / 2 - cardW - margin;
  }
  left = Math.max(8, Math.min(left, window.innerWidth - cardW - 8));
  let top = fy - cardH / 2;
  top = Math.max(8, Math.min(top, window.innerHeight - cardH - 8));
  featureCard.style.left = `${left}px`;
  featureCard.style.top = `${top}px`;
}

function hideFeatureCard() {
  featureCard.hidden = true;
}

function spawnFlower(wx, wy) {
  // clamp the flower to the ground area
  const y = Math.max(185, Math.min(wy, WORLD_H - 14));
  const x = Math.max(0, Math.min(wx, WORLD_W - 10));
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

// The Phaser scene reports pointer-downs in world coordinates here.
worldState.onPointerDown = (x, y) => {
  const t = time.getTime(performance.now());
  if (plantMode) {
    spawnFlower(x, y);
    return;
  }
  const feature = featureAt(x, y, t);
  if (feature) {
    showFeatureCard(feature, t);
  } else {
    hideFeatureCard();
  }
};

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
  setSpawnedFlowers: (newFlowers) => {
    spawnedFlowers.length = 0;
    spawnedFlowers.push(...newFlowers);
  },
  getPerspectiveGrid: () => worldState.perspectiveGrid,
  setPerspectiveGrid: (visible) => { worldState.perspectiveGrid = visible; },
});
// Reads the WebGL snapshot via the running game — used by the golden check and
// the e2e test to inspect the rendered world.
window.pixer = debugApi;
window.pixer.snapshot = (callback) => game.renderer.snapshot(callback);

const debugPanel = initDebugPanel({ api: debugApi });

load().then(() => {
  debugPanel.refresh();
});
