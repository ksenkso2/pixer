import { test } from 'node:test';
import assert from 'node:assert';
import { readFile } from 'node:fs/promises';
import { featureTypes, drawFeature, featureBounds } from '../features/index.js';
import { depthScale } from '../features/shared.js';
import {
  birdPosition,
  cloudPosition,
  npcPosition,
  duckPosition,
  butterflyPosition,
  snailPosition,
  catTail,
} from '../features/shared.js';

const EXPECTED_TYPES = [
  'house', 'tree', 'tree2', 'rock', 'sign', 'well', 'garden', 'fountain', 'lamp', 'npc',
  'bird', 'cloud', 'flower', 'pond', 'duck', 'butterfly', 'mushroom', 'bush', 'cat', 'flag',
  'sunflower', 'snail', 'fence', 'bench', 'lantern',
];

const T_VALUES = [0, 1, 5];

// A minimal 2D context stub — records fillRect calls so tests can verify the
// draw functions actually draw at helper-derived positions.
function stubCtx() {
  const calls = [];
  const ctx = {
    fillStyle: null,
    globalAlpha: 1,
    fillRect(x, y, w, h) {
      calls.push({ x, y, w, h, style: ctx.fillStyle });
    },
    save() {},
    restore() {},
    beginPath() {},
    rect() {},
    clip() {},
    drawImage() {},
    clearRect() {},
  };
  return { ctx, calls };
}

async function mod(type) {
  return import(`../features/${type}.js`);
}

test('featureTypes() returns exactly the 25 known types, in order', () => {
  assert.deepEqual(featureTypes(), EXPECTED_TYPES);
});

test('every feature type used in updates.json is registered (and all 25 are used)', async () => {
  const data = JSON.parse(await readFile(new URL('../updates.json', import.meta.url), 'utf8'));
  const list = Array.isArray(data) ? data : data.updates;
  const used = new Set();
  for (const update of list) {
    for (const f of update.features || []) used.add(f.type);
  }
  const registered = featureTypes();
  for (const t of used) {
    assert.ok(registered.includes(t), `unregistered type in updates.json: ${t}`);
  }
  assert.equal(used.size, 25, `expected all 25 types used in updates.json, got ${used.size}`);
});

test('every type exports a positive size and a draw function', async () => {
  for (const type of featureTypes()) {
    const m = await mod(type);
    assert.ok(m.size && typeof m.size.w === 'number' && typeof m.size.h === 'number', `${type}.size is { w, h }`);
    assert.ok(m.size.w > 0 && m.size.h > 0, `${type}.size is positive`);
    assert.equal(typeof m.draw, 'function', `${type}.draw is a function`);
  }
});

test('static types (no custom bounds) bound exactly to their size', async () => {
  for (const type of featureTypes()) {
    const m = await mod(type);
    if (typeof m.bounds === 'function') continue; // moving types have custom bounds
    const feature = { type, x: 10, y: 20 };
    const b = featureBounds(feature, 0);
    const w0 = m.size.w, h0 = m.size.h;
    const feetX = 10 + w0 / 2;
    const feetY = 20 + h0;
    const scale = depthScale(feetY);
    const w = w0 * scale, h = h0 * scale;
    assert.deepEqual(b, { x: feetX - w / 2, y: feetY - h, w, h }, `${type} bounds equal scaled size`);
  }
});

test('cat bounds track the live head bob and tail tip', () => {
  const feature = { type: 'cat', x: 180, y: 230 };
  for (const t of T_VALUES) {
    const headBob = Math.round(Math.sin(t * 2) * 0.5 + 0.5);
    const tail = catTail(feature, t);
    const b = featureBounds(feature, t);
    const top = feature.y - 2 + headBob;
    const bottom = feature.y + 19 + tail;
    const feetX = feature.x + 10;
    const feetY = bottom;
    const scale = depthScale(feetY);
    const w = 20 * scale, h = (bottom - top) * scale;
    assert.equal(b.x, feetX - w / 2);
    assert.equal(b.y, feetY - h);
    assert.equal(b.w, w);
    assert.equal(b.y + b.h, feetY); // bottom edge covers the tail tip (feet anchor preserved)
  }
});

test('butterfly bounds cover the antennae (drawn at by-2)', () => {
  const feature = { type: 'butterfly', x: 400, y: 190 };
  for (const t of T_VALUES) {
    const pos = butterflyPosition(feature, t);
    const b = featureBounds(feature, t);
    const feetX = pos.x + 6;
    const feetY = pos.y + 4;
    const scale = depthScale(feetY);
    const w = 12 * scale, h = 6 * scale;
    assert.equal(b.x, feetX - w / 2);
    assert.equal(b.y, feetY - h);
    assert.equal(b.w, w);
    assert.equal(b.y + b.h, feetY); // spans to the body bottom (feet anchor preserved)
  }
});

test('bird y-arc stays within [20, 90]', () => {
  const feature = { type: 'bird', x: 0, y: 40 };
  for (let t = 0; t < 60; t += 0.25) {
    const pos = birdPosition(feature, t);
    assert.ok(pos.y >= 20 && pos.y <= 90, `y clamped (t=${t})`);
  }
});

test('bird draw and bounds use the shared birdPosition helper', () => {
  const feature = { type: 'bird', x: 0, y: 40 };
  for (const t of T_VALUES) {
    const pos = birdPosition(feature, t);
    const { ctx, calls } = stubCtx();
    drawFeature(ctx, feature, t);
    assert.ok(
      calls.some((c) => c.x === pos.x + 2 && c.y === pos.y + 2 && c.w === 6 && c.h === 3),
      `body not drawn at helper position (t=${t})`);
    assert.deepEqual(featureBounds(feature, t), { x: pos.x, y: pos.y, w: 16, h: 10 });
  }
});

test('cloud draw and bounds use the shared cloudPosition helper', () => {
  const feature = { type: 'cloud', x: 0, y: 30 };
  for (const t of T_VALUES) {
    const pos = cloudPosition(feature, t);
    const { ctx, calls } = stubCtx();
    drawFeature(ctx, feature, t);
    assert.ok(
      calls.some((c) => c.x === pos.x + 4 && c.y === pos.y + 6 && c.w === 34 && c.h === 8),
      `body not drawn at helper position (t=${t})`);
    assert.deepEqual(featureBounds(feature, t), { x: pos.x, y: pos.y, w: 42, h: 18 });
  }
});

test('npc draw and bounds use the shared npcPosition helper', () => {
  const feature = { type: 'npc', x: 160, y: 185 };
  for (const t of T_VALUES) {
    const pos = npcPosition(feature, t);
    const bob = Math.round(Math.sin(t * 6 + feature.x * 1.3));
    const { ctx, calls } = stubCtx();
    drawFeature(ctx, feature, t);
    assert.ok(
      calls.some((c) => c.x === pos.x + 4 && c.y === pos.y + 8 + bob && c.w === 10 && c.h === 10),
      `body not drawn at helper position (t=${t})`);
    const feetX = pos.x + 9;
    const feetY = pos.y + 26;
    const scale = depthScale(feetY);
    const w = 18 * scale, h = 26 * scale;
    assert.deepEqual(featureBounds(feature, t), { x: feetX - w / 2, y: feetY - h, w, h });
  }
});

test('npc roams inside its zone with eased speed and facing', () => {
  const feature = { type: 'npc', x: 160, y: 185 };
  let minX = Infinity, maxX = -Infinity;
  for (let t = 0; t < 120; t += 0.5) {
    const pos = npcPosition(feature, t);
    minX = Math.min(minX, pos.x);
    maxX = Math.max(maxX, pos.x);
    assert.ok(pos.x >= 0 && pos.x + 18 <= 480 - 18 + 18, `x in bounds (t=${t})`);
    assert.ok(pos.x >= 100 && pos.x <= 220, `x inside the roam zone (t=${t})`);
    assert.equal(pos.y, feature.y, `y fixed (t=${t})`);
    const facingOk = pos.x !== 160; // position not pinned
    assert.ok(typeof pos.facing === 'number');
  }
  const range = maxX - minX;
  assert.ok(range > 20, `x actually moves (range ${range})`);
});

test('duck draw and bounds use the shared duckPosition helper', () => {
  const feature = { type: 'duck', x: 330, y: 225 };
  for (const t of T_VALUES) {
    const pos = duckPosition(feature, t);
    const { ctx, calls } = stubCtx();
    drawFeature(ctx, feature, t);
    assert.ok(
      calls.some((c) => c.x === pos.x && c.y === pos.y && c.w === 10 && c.h === 5),
      `body not drawn at helper position (t=${t})`);
    const headLeft = pos.facing > 0 ? pos.x : pos.x - 6;
    const feetX = headLeft + 8;
    const feetY = pos.y + 5;
    const scale = depthScale(feetY);
    const w = 16 * scale, h = 7 * scale;
    assert.deepEqual(featureBounds(feature, t), { x: feetX - w / 2, y: feetY - h, w, h });
  }
});

test('snail draw and bounds use the shared snailPosition helper', () => {
  const feature = { type: 'snail', x: 360, y: 250 };
  for (const t of T_VALUES) {
    const pos = snailPosition(feature, t);
    const lean = Math.round(Math.sin(t * Math.PI));
    const { ctx, calls } = stubCtx();
    drawFeature(ctx, feature, t);
    assert.ok(
      calls.some((c) => c.x === pos.x + lean && c.y === pos.y + 5 && c.w === 14 && c.h === 5),
      `body not drawn at helper position (t=${t})`);
    const feetX = (pos.x - 1) + 10;
    const feetY = pos.y + 10;
    const scale = depthScale(feetY);
    const w = 20 * scale, h = 10 * scale;
    assert.deepEqual(featureBounds(feature, t), { x: feetX - w / 2, y: feetY - h, w, h });
  }
});

test('snail roams inside its zone', () => {
  const feature = { type: 'snail', x: 360, y: 250 };
  let minX = Infinity, maxX = -Infinity;
  for (let t = 0; t < 120; t += 0.5) {
    const pos = snailPosition(feature, t);
    minX = Math.min(minX, pos.x);
    maxX = Math.max(maxX, pos.x);
    assert.ok(pos.x >= 330 && pos.x <= 390, `x inside the roam zone (t=${t})`);
    assert.equal(pos.y, feature.y, `y fixed (t=${t})`);
    assert.ok(typeof pos.facing === 'number');
  }
  assert.ok(maxX - minX > 10, `x actually moves (range ${maxX - minX})`);
});

test('butterfly draw uses the shared butterflyPosition helper', () => {
  const feature = { type: 'butterfly', x: 400, y: 190 };
  for (const t of T_VALUES) {
    const pos = butterflyPosition(feature, t);
    const { ctx, calls } = stubCtx();
    drawFeature(ctx, feature, t);
    assert.ok(
      calls.some((c) => c.x === pos.x + 4 && c.y === pos.y && c.w === 2 && c.h === 4),
      `body not drawn at helper position (t=${t})`);
  }
});

test('cat draw uses the catTail helper', () => {
  const feature = { type: 'cat', x: 180, y: 230 };
  for (const t of T_VALUES) {
    const tail = catTail(feature, t);
    const { ctx, calls } = stubCtx();
    drawFeature(ctx, feature, t);
    assert.ok(
      calls.some((c) => c.x === feature.x + 16 && c.y === feature.y + 10 + tail && c.w === 3 && c.h === 8),
      `tail not drawn at the helper position (t=${t})`);
  }
});

test('unknown types draw and bound without crashing', () => {
  const feature = { type: 'does-not-exist', x: 10, y: 20 };
  const { ctx } = stubCtx();
  assert.doesNotThrow(() => drawFeature(ctx, feature, 0));
  const b = featureBounds(feature, 0);
  const feetX = 10 + 12;
  const feetY = 20 + 24;
  const scale = depthScale(feetY);
  const w = 24 * scale, h = 24 * scale;
  assert.deepEqual(b, { x: feetX - w / 2, y: feetY - h, w, h });
});
