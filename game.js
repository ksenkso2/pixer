import { drawWorld } from './world.js';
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
import { WORLD_W, WORLD_H } from './constants.js';

const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const worldAgeEl = document.getElementById('world-age');
const refreshBtn = document.getElementById('refresh-btn');
const changelogBtn = document.getElementById('changelog-btn');
const changelog = document.getElementById('changelog');
const changelogList = document.getElementById('changelog-list');
const changelogClose = document.getElementById('changelog-close');
const toast = document.getElementById('toast');
const toastTour = document.getElementById('toast-tour');
const toastDismiss = document.getElementById('toast-dismiss');
const featureCard = document.getElementById('feature-card');
const featureCardLabel = document.getElementById('feature-card-label');
const featureCardNote = document.getElementById('feature-card-note');
const featureCardClose = document.getElementById('feature-card-close');
const hint = document.getElementById('hint');

// Scale the canvas with an integer factor so the pixels stay crisp.
// Non-integer scales make the browser use smooth scaling, which blurs the world.
function fitCanvas() {
  const stage = document.querySelector('.stage');
  const rect = stage.getBoundingClientRect();
  const scale = Math.max(1, Math.floor(Math.min(rect.width / WORLD_W, rect.height / WORLD_H)));
  canvas.style.width = `${WORLD_W * scale}px`;
  canvas.style.height = `${WORLD_H * scale}px`;
}

let updates = [];
let features = [];
let tourActive = false;
const spawnedFlowers = [];

// ---------- loop ----------

function loop(now) {
  const t = time.getTime(now);
  drawWorld(ctx, features, t);
  requestAnimationFrame(loop);
}

// ---------- updates / toast ----------

async function load() {
  try {
    updates = await fetchUpdates();
  } catch (err) {
    console.error(err);
    updates = [];
  }
  // keep any flowers the user planted — they live in the world, not in the updates
  features = allFeatures(updates).concat(spawnedFlowers);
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
      <button class="btn" data-update-id="${escapeHtml(update.id)}">tour</button>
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
    canvas,
    features,
    getTime: () => time.getTime(performance.now()),
    onDone: () => {
      tourActive = false;
      markSeen(update.id);
      hideToast();
      renderChangelog();
    },
  });
}

// ---------- interactivity ----------

const FLOWER_COLORS = ['#ff7eb6', '#ffd76a', '#a8dff0', '#c96f4a', '#ff9eb6', '#9ed07a'];

function canvasRect() {
  return canvas.getBoundingClientRect();
}

function screenToWorld(clientX, clientY) {
  const rect = canvasRect();
  const scale = rect.width / WORLD_W;
  return {
    x: (clientX - rect.left) / scale,
    y: (clientY - rect.top) / scale,
  };
}

function featureAt(wx, wy, t) {
  // iterate in reverse so the front-most feature wins
  for (let i = features.length - 1; i >= 0; i--) {
    const f = features[i];
    const b = featureBounds(f, t);
    if (wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h) {
      return f;
    }
  }
  return null;
}

function showFeatureCard(feature, wx, wy) {
  featureCardLabel.textContent = feature.label || feature.type;
  featureCardNote.textContent = feature.note || '';
  const rect = canvasRect();
  const scale = rect.width / WORLD_W;
  // position the card near the feature, clamped to the viewport
  const cardLeft = Math.min(Math.max(rect.left + wx * scale - 100, 8), window.innerWidth - 260);
  const cardTop = Math.min(Math.max(rect.top + wy * scale - 80, 8), window.innerHeight - 140);
  featureCard.style.left = `${cardLeft}px`;
  featureCard.style.top = `${cardTop}px`;
  featureCard.hidden = false;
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
  features.push(flower);
}

canvas.addEventListener('click', (e) => {
  const t = time.getTime(performance.now());
  const { x, y } = screenToWorld(e.clientX, e.clientY);
  const feature = featureAt(x, y, t);
  if (feature) {
    showFeatureCard(feature, x, y);
  } else {
    hideFeatureCard();
    spawnFlower(x, y);
    hint.hidden = true;
  }
});

featureCardClose.addEventListener('click', () => {
  hideFeatureCard();
});

document.addEventListener('click', (e) => {
  // clicking outside the card hides it
  if (!featureCard.hidden && !featureCard.contains(e.target) && e.target !== canvas) {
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

window.addEventListener('resize', fitCanvas);
fitCanvas();

// ── debug API — the same operations as the debug panel, exposed for scripting ──
const debugApi = createDebugApi({
  getFeatures: () => features,
  setFeatures: (newFeatures) => { features = newFeatures; },
  getSpawnedFlowers: () => spawnedFlowers,
  setSpawnedFlowers: (newFlowers) => {
    spawnedFlowers.length = 0;
    spawnedFlowers.push(...newFlowers);
  },
});
window.pixer = debugApi;

const debugPanel = initDebugPanel({ api: debugApi });

load().then(() => {
  debugPanel.refresh();
  requestAnimationFrame(loop);
  // show the hint after the world loads — it tells the user they can plant flowers
  hint.hidden = false;
  // hide it after 8 seconds if the user hasn't planted anything yet
  setTimeout(() => { hint.hidden = true; }, 8000);
});
