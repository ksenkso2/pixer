import { test } from 'node:test';
import assert from 'node:assert';
import { readFile } from 'node:fs/promises';
import { featureTypes, drawFeature, featureBounds } from '../features/index.js';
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
    const b = featureBounds({ type, x: 10, y: 20 }, 0);
    assert.deepEqual(b, { x: 10, y: 20, w: m.size.w, h: m.size.h }, `${type} bounds equal its size`);
  }
});

test('cat bounds cover the drawn region (ears at y-2, tail to y+21)', () => {
  const feature = { type: 'cat', x: 180, y: 230 };
  for (const t of T_VALUES) {
    const b = featureBounds(feature, t);
    assert.equal(b.x, 180);
    assert.equal(b.y, 228);
    assert.equal(b.w, 20);
    assert.equal(b.y + b.h, 251); // bottom edge covers the tail tip at y+21
  }
});

test('butterfly bounds cover the antennae (drawn at by-2)', () => {
  const feature = { type: 'butterfly', x: 400, y: 190 };
  for (const t of T_VALUES) {
    const pos = butterflyPosition(feature, t);
    const b = featureBounds(feature, t);
    assert.equal(b.x, pos.x);
    assert.equal(b.y, pos.y - 2);
    assert.equal(b.w, 12);
    assert.equal(b.y + b.h, pos.y + 4); // spans to the body bottom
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
    const { ctx, calls } = stubCtx();
    drawFeature(ctx, feature, t);
    assert.ok(
      calls.some((c) => c.x === pos.x + 4 && c.y === pos.y + 8 && c.w === 10 && c.h === 10),
      `body not drawn at helper position (t=${t})`);
    assert.deepEqual(featureBounds(feature, t), { x: pos.x, y: pos.y, w: 18, h: 26 });
  }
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
    assert.deepEqual(featureBounds(feature, t), { x: headLeft, y: pos.y - 2, w: 16, h: 7 });
  }
});

test('snail draw and bounds use the shared snailPosition helper', () => {
  const feature = { type: 'snail', x: 360, y: 250 };
  for (const t of T_VALUES) {
    const pos = snailPosition(feature, t);
    const { ctx, calls } = stubCtx();
    drawFeature(ctx, feature, t);
    assert.ok(
      calls.some((c) => c.x === pos.x && c.y === pos.y + 5 && c.w === 14 && c.h === 5),
      `body not drawn at helper position (t=${t})`);
    assert.deepEqual(featureBounds(feature, t), { x: pos.x, y: pos.y, w: 18, h: 10 });
  }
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
  assert.deepEqual(b, { x: 10, y: 20, w: 24, h: 24 });
});
