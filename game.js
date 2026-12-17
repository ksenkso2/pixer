import { drawFeature, featureBounds } from './features.js';
import { startTour } from './tour.js';
import { time } from './time.js';
import { initDebugPanel } from './debug.js';
import { createDebugApi } from './debug-api.js';
import {
  fetchUpdates,
  newestUpdate,
  lastSeenId,
  markSeen,
  worldAgeDays,
  allFeatures,
  unseenUpdates,
} from './updates.js';

const WORLD_W = 480;
const WORLD_H = 270;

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
let lastSeen = lastSeenId();
let tourActive = false;
const spawnedFlowers = [];

// ---------- world drawing ----------

// deterministic pseudo-random noise — stable per position, doesn't flicker
function noise(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

// pre-rendered noise texture for a specific surface — drawn only on that surface
// fadeTop — the noise fades in from the top over this many pixels, so the far
// part of a surface doesn't look as grainy as the near part
const noiseTextures = {};
function getNoiseTexture(surface, y0, y1, density, lightColor, darkColor, fadeTop = 0) {
  const key = `${surface}-${y0}-${y1}-${density}-${fadeTop}`;
  if (noiseTextures[key]) return noiseTextures[key];
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = y1 - y0;
  const nctx = c.getContext('2d');
  for (let y = 0; y < y1 - y0; y++) {
    const fade = fadeTop > 0 ? Math.min(1, (y + 1) / fadeTop) : 1;
    for (let x = 0; x < WORLD_W; x++) {
      const n = noise(x, y + y0);
      if (n > 1 - density) {
        nctx.globalAlpha = fade;
        nctx.fillStyle = lightColor;
        nctx.fillRect(x, y, 1, 1);
      } else if (n < density) {
        nctx.globalAlpha = fade;
        nctx.fillStyle = darkColor;
        nctx.fillRect(x, y, 1, 1);
      }
    }
  }
  nctx.globalAlpha = 1;
  noiseTextures[key] = c;
  return c;
}

function drawNoise(surface, y0, y1, density, lightColor, darkColor, fadeTop = 0) {
  const tex = getNoiseTexture(surface, y0, y1, density, lightColor, darkColor, fadeTop);
  ctx.drawImage(tex, 0, y0);
}

function lerpColor(c1, c2, t) {
  const p = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const [r1, g1, b1] = p(c1);
  const [r2, g2, b2] = p(c2);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

function dayness(t) {
  // 0 = dawn/dusk (horizon), 1 = noon
  const cycle = (t * 0.008) % 1;
  return Math.sin(cycle * Math.PI);
}

function drawSky(t) {
  // stepped gradient — pixel-art sky, no smooth banding
  // colors interpolate between night and day based on the cycle
  const day = dayness(t);
  const bands = [
    { y: 0,   h: 30, day: '#5ba8d8', night: '#1a1a3e' },
    { y: 30,  h: 30, day: '#6eb8e0', night: '#23234e' },
    { y: 60,  h: 30, day: '#8ec8e8', night: '#2e2e5e' },
    { y: 90,  h: 30, day: '#b0d8e8', night: '#38385e' },
    { y: 120, h: 30, day: '#d8e8c0', night: '#3e3a5e' },
    { y: 150, h: 30, day: '#f0d898', night: '#453a5a' },
  ];
  for (const { y, h, day: dayColor, night } of bands) {
    ctx.fillStyle = lerpColor(night, dayColor, day);
    ctx.fillRect(0, y, WORLD_W, h);
  }
  // stars appear at night — varied sizes and brightness
  if (day < 0.4) {
    const alpha = (0.4 - day) / 0.4;
    const stars = [
      [30, 20, 2, 0.7], [90, 40, 1, 0.5], [150, 15, 2, 0.6], [210, 35, 1, 0.4], [260, 25, 2, 0.7], [320, 45, 1, 0.5], [380, 20, 2, 0.6], [430, 40, 1, 0.4], [60, 60, 2, 0.7], [180, 55, 1, 0.5], [340, 60, 2, 0.6], [450, 60, 1, 0.4],
      [45, 35, 1, 0.5], [120, 25, 2, 0.6], [200, 50, 1, 0.4], [280, 15, 2, 0.7], [360, 35, 1, 0.5], [410, 55, 2, 0.6], [15, 50, 1, 0.4], [230, 40, 2, 0.7], [300, 55, 1, 0.5], [400, 15, 2, 0.6],
    ];
    for (const [sx, sy, size, brightness] of stars) {
      ctx.fillStyle = `rgba(255, 255, 255, ${brightness * alpha})`;
      ctx.fillRect(sx, sy, size, size);
    }
  }
}

function drawSun(t) {
  // the sun travels an arc that dips below the horizon at both ends of the cycle —
  // it rises from behind the hills at the left and sets behind them at the right
  const cycle = (t * 0.008) % 1; // full cycle every 125 seconds
  const cx = Math.round(-30 + cycle * (WORLD_W + 60));
  const cy = Math.round(185 - Math.sin(cycle * Math.PI) * 165);
  const day = dayness(t); // 0 at the horizon, 1 at noon
  // color like the real sun — deep orange at the horizon, bright warm white at noon
  const disc = day < 0.5
    ? lerpColor('#ff7a3c', '#ffc84d', day / 0.5)
    : lerpColor('#ffc84d', '#fff3b0', (day - 0.5) / 0.5);
  const spot = lerpColor('#d95f2e', '#e8a84a', day);
  const highlight = lerpColor('#ffb37a', '#fff7d0', day);
  // pixelated glow — stepped rings, fainter further out
  for (const [r, alpha] of [[14, 0.18], [19, 0.10], [25, 0.05]]) {
    ctx.globalAlpha = alpha * (0.25 + day * 0.75);
    ctx.fillStyle = disc;
    for (let dy = -r; dy <= r; dy += 2) {
      const w = Math.round(2 * Math.sqrt(r * r - dy * dy));
      ctx.fillRect(Math.round(cx - w / 2), cy + dy, w, 2);
    }
  }
  ctx.globalAlpha = 1;
  // disc — proper stepped circle, 1px bands
  ctx.fillStyle = disc;
  const r = 10;
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.round(2 * Math.sqrt(r * r - dy * dy));
    ctx.fillRect(Math.round(cx - w / 2), cy + dy, w, 1);
  }
  // disc texture — darker spots in the sun
  ctx.fillStyle = spot;
  ctx.fillRect(cx - 4, cy - 3, 2, 2);
  ctx.fillRect(cx + 2, cy + 1, 2, 2);
  ctx.fillRect(cx - 1, cy + 4, 2, 1);
  // disc highlight — lighter spot in the upper-left
  ctx.fillStyle = highlight;
  ctx.fillRect(cx - 3, cy - 5, 3, 2);
  ctx.fillRect(cx - 2, cy - 4, 2, 1);
}

// The actual shapes of the hills and the path — noise and speckles are clipped
// to these, never to a bounding rectangle, so texture lands only on the surface.
const BACK_HILL_RECTS = [
  { x: 0, y: 150, w: 100, h: 30 },
  { x: 20, y: 140, w: 60, h: 10 },
  { x: 40, y: 132, w: 20, h: 8 },
  { x: 340, y: 148, w: 140, h: 32 },
  { x: 370, y: 140, w: 60, h: 8 },
  { x: 100, y: 156, w: 240, h: 24 },
];
const FRONT_HILL_RECTS = [
  { x: 0, y: 165, w: 120, h: 15 },
  { x: 30, y: 155, w: 60, h: 10 },
  { x: 280, y: 160, w: 200, h: 20 },
  { x: 320, y: 152, w: 80, h: 8 },
];
const PATH_RECTS = [
  { x: 235, y: 192, w: 65, h: 10 },
  { x: 225, y: 202, w: 80, h: 18 },
  { x: 215, y: 220, w: 100, h: 20 },
  { x: 205, y: 240, w: 120, h: 30 },
];

function clipToRects(rects) {
  ctx.save();
  ctx.beginPath();
  for (const { x, y, w, h } of rects) ctx.rect(x, y, w, h);
  ctx.clip();
}

function drawRects(rects) {
  for (const { x, y, w, h } of rects) ctx.fillRect(x, y, w, h);
}

function drawHills() {
  // back hill — stepped
  ctx.fillStyle = '#9ed07a';
  drawRects(BACK_HILL_RECTS);
  // per-surface noise on the hills
  clipToRects(BACK_HILL_RECTS);
  drawNoise('hills', 130, 180, 0.08, 'rgba(255, 255, 255, 0.10)', 'rgba(0, 0, 0, 0.10)');
  ctx.restore();
  // back hill speckles — varied sizes and colors, only on the hills
  clipToRects(BACK_HILL_RECTS);
  for (let i = 0; i < 60; i++) {
    const x = (i * 31 + 5) % WORLD_W;
    const y = 132 + (i * 11) % 48;
    const n = noise(x, y);
    if (n > 0.6) {
      ctx.fillStyle = '#8ec060';
      ctx.fillRect(x, y, 3, 2);
    } else if (n > 0.3) {
      ctx.fillStyle = '#7ab050';
      ctx.fillRect(x, y, 2, 2);
    } else {
      ctx.fillStyle = '#9ed070';
      ctx.fillRect(x, y, 2, 1);
    }
  }
  ctx.restore();

  // front hill — stepped
  ctx.fillStyle = '#7ec850';
  drawRects(FRONT_HILL_RECTS);
  // per-surface noise on the front hills
  clipToRects(FRONT_HILL_RECTS);
  drawNoise('hills-front', 150, 180, 0.08, 'rgba(255, 255, 255, 0.10)', 'rgba(0, 0, 0, 0.10)');
  ctx.restore();
  // front hill speckles — varied sizes and colors, only on the hills
  clipToRects(FRONT_HILL_RECTS);
  for (let i = 0; i < 50; i++) {
    const x = (i * 41 + 3) % WORLD_W;
    const y = 152 + (i * 9) % 28;
    const n = noise(x, y);
    if (n > 0.6) {
      ctx.fillStyle = '#6ab040';
      ctx.fillRect(x, y, 3, 2);
    } else if (n > 0.3) {
      ctx.fillStyle = '#7ec850';
      ctx.fillRect(x, y, 2, 2);
    } else {
      ctx.fillStyle = '#5a9a30';
      ctx.fillRect(x, y, 2, 1);
    }
  }
  ctx.restore();
}

function drawGround(t) {
  ctx.fillStyle = '#6ab04c';
  ctx.fillRect(0, 180, WORLD_W, 90);
  // per-surface noise — subtle, not grainy; fades out toward the horizon so the far meadow doesn't look damaged
  drawNoise('ground', 180, 270, 0.05, 'rgba(255, 255, 255, 0.06)', 'rgba(0, 0, 0, 0.06)', 25);
  // ground speckles — varied sizes and colors
  for (let i = 0; i < 160; i++) {
    const x = (i * 37 + 11) % WORLD_W;
    const y = 186 + (i * 13 + 7) % 78;
    const n = noise(x, y);
    if (n > 0.7) {
      ctx.fillStyle = '#5aa843';
      ctx.fillRect(x, y, 3, 2);
    } else if (n > 0.4) {
      ctx.fillStyle = '#7ec850';
      ctx.fillRect(x, y, 2, 2);
    } else if (n > 0.2) {
      ctx.fillStyle = '#4e8f3a';
      ctx.fillRect(x, y, 2, 1);
    } else {
      ctx.fillStyle = '#8ed060';
      ctx.fillRect(x, y, 2, 1);
    }
  }
  // swaying grass tufts — varied heights and widths
  for (let i = 0; i < 50; i++) {
    const x = (i * 43 + 7) % WORLD_W;
    const y = 190 + (i * 17) % 70;
    const sway = Math.round(Math.sin(t * 1.5 + i) * 1);
    const n = noise(x, y);
    const height = n > 0.6 ? 5 : n > 0.3 ? 4 : 3;
    const width = n > 0.7 ? 3 : 2;
    // color varies — lighter and darker green
    ctx.fillStyle = n > 0.5 ? '#6ab04c' : '#5aa843';
    ctx.fillRect(x + sway, y, width, height);
    ctx.fillRect(x + width + sway, y + 1, width, height - 1);
    if (n > 0.4) {
      ctx.fillRect(x + width * 2 + sway, y, width, height);
    }
  }
  // dirt path — stepped
  ctx.fillStyle = '#d9b382';
  drawRects(PATH_RECTS);
  // path edge — darker border
  ctx.fillStyle = '#c9a06a';
  for (const { x, y, w } of PATH_RECTS) ctx.fillRect(x, y, w, 2);
  // per-surface noise on the path — brown speckles, only on the path
  clipToRects(PATH_RECTS);
  drawNoise('path', 192, 270, 0.12, 'rgba(255, 255, 255, 0.10)', 'rgba(0, 0, 0, 0.10)');
  ctx.restore();
  // path speckles — varied sizes and colors, only on the path
  clipToRects(PATH_RECTS);
  for (let i = 0; i < 70; i++) {
    const x = 205 + (i * 13) % 120;
    const y = 192 + (i * 7) % 78;
    const n = noise(x, y);
    if (n > 0.7) {
      ctx.fillStyle = '#b88a5a';
      ctx.fillRect(x, y, 3, 2);
    } else if (n > 0.4) {
      ctx.fillStyle = '#e0c090';
      ctx.fillRect(x, y, 2, 1);
    } else {
      ctx.fillStyle = '#c9a06a';
      ctx.fillRect(x, y, 2, 1);
    }
  }
  ctx.restore();
}

function drawWorld(t) {
  ctx.clearRect(0, 0, WORLD_W, WORLD_H);
  drawSky(t);
  drawSun(t);
  drawHills();
  drawGround(t);
  // features, sorted so clouds/birds draw behind ground-level features
  const back = features.filter((f) => f.type === 'cloud' || f.type === 'bird');
  const front = features.filter((f) => f.type !== 'cloud' && f.type !== 'bird');
  for (const f of back) drawFeature(ctx, f, t);
  for (const f of front) drawFeature(ctx, f, t);
}

// ---------- loop ----------

function loop(now) {
  const t = time.getTime(now);
  drawWorld(t);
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

function markAllSeen() {
  const unseen = unseenUpdates(updates);
  if (unseen.length) {
    markSeen(unseen[unseen.length - 1].id);
    lastSeen = unseen[unseen.length - 1].id;
  }
  hideToast();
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
      lastSeen = update.id;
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
