import { test } from 'node:test';
import assert from 'node:assert';
import { readFile } from 'node:fs/promises';
import { featureTypes, createModel } from '../features/index.js';
import { circuit, walk, footfall } from '../features/npc.js';
import { flight as bird } from '../features/bird.js';
import { duckPosition } from '../features/duck.js';
import { shore } from '../features/pond.js';
import { jet, flight } from '../features/fountain.js';
import { daylight } from '../world.js';
import { pathEdge } from '../landscape.js';
import { makeWorld } from './world-fixture.mjs';

const EXPECTED_TYPES = [
  'house', 'tree', 'tree2', 'rock', 'sign', 'well', 'garden', 'fountain', 'lamp', 'npc',
  'bird', 'cloud', 'flower', 'pond', 'duck', 'butterfly', 'mushroom', 'bush', 'cat', 'flag',
  'sunflower', 'snail', 'fence', 'bench', 'lantern',
];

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

test('all 25 models have solid geometry and deterministic, nonempty world bounds', async () => {
  const { updates } = JSON.parse(await readFile(new URL('../updates.json', import.meta.url), 'utf8'));
  const world = makeWorld();
  for (const f of updates.flatMap(u => u.features)) {
    const model = createModel(world, f);
    assert.ok(model.parts.length > 0, f.type);
    assert.ok(model.parts.every(m => m.world === world && m.geometry), f.type);
    let initial;
    for (const t of [0, 3.75, 12, 300, 0]) {
      model.animate?.(t, daylight(t).day);
      const b = model.bounds();
      assert.ok(Object.values(b).every(Number.isFinite), f.type);
      assert.ok(b.maxX > b.minX && b.maxY > b.minY && b.maxZ > b.minZ, f.type);
      if (t === 0 && initial) assert.deepEqual(b, initial, f.type);
      initial ??= b;
    }
  }
  assert.equal(createModel(world, { type: 'unknown' }), null);
});

test('motion and selection share one set of articulated meshes', () => {
  const world = makeWorld();
  for (const type of ['duck', 'cat', 'npc', 'flag', 'bird', 'butterfly', 'snail', 'cloud']) {
    const model = createModel(world, { type, x: 240, y: 190 });
    model.animate(0, 1);
    const first = model.parts.map(m => m.getBounds());
    const count = world.meshes.length;
    model.animate(2, 1);
    assert.notDeepEqual(model.parts.map(m => m.getBounds()), first, type);
    assert.equal(world.meshes.length, count);
  }
});

test('the traveller stays on the path through both turns with a planted stance foot', () => {
  const dt = 1 / 60;
  for (let t = 0; t < circuit / 0.88; t += dt) {
    const a = walk(t), b = walk(t + dt);
    assert.ok(pathEdge(a.x, a.z) < -0.3);
    const speed = Math.hypot(a.x - b.x, a.z - b.z) / dt;
    assert.ok(speed > 0.84 && speed < 0.89);
    const turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
    assert.ok(Math.abs(turn) < 3.5 * dt);
    const feet = [-1, 1].map(side => footfall(a.distance, side));
    assert.ok(feet.some(p => p.y === 0));
    assert.ok(Math.hypot(feet[0].x - feet[1].x, feet[0].z - feet[1].z) > 0.25);
    for (const side of [-1, 1]) {
      const f = footfall(a.distance, side), next = footfall(b.distance, side);
      if (f.y === 0 && next.y === 0) assert.ok(Math.hypot(f.x - next.x, f.z - next.z) < 1e-10);
    }
  }
});

test('duck stays in water and both duck and bird face along their velocity', () => {
  for (let t = -3; t < 35; t += 0.07) {
    const p = duckPosition(t);
    const [left, right] = shore(p.z / 1.95);
    assert.ok(p.x - 0.6 > left && p.x + 0.6 < right);
    for (const path of [duckPosition, bird]) {
      const a = path(t), b = path(t + 0.0001);
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);
      assert.ok(Math.cos(yaw - a.yaw) > 0.99999);
    }
  }
});

test('fountain streams accelerate downwards and land inside the basin', () => {
  const dt = 0.01;
  const acceleration = (jet(2*dt).y - 2*jet(dt).y + jet(0).y) / dt ** 2;
  assert.ok(Math.abs(acceleration + 9.81) < 1e-9);
  assert.ok(jet(dt).y > jet(0).y);
  assert.ok(Math.abs(jet(flight).y - 0.47) < 1e-8);
  assert.ok(jet(flight).radius < 1.16);
});

test('light and fog follow the same continuous eight-minute day', () => {
  assert.equal(daylight(12).day, 1);
  assert.equal(daylight(300).day, 0);
  for (let t = 0; t < 480; t++) {
    assert.ok(Math.abs(daylight(t).elevation - daylight(t + 480).elevation) < 1e-12);
    assert.ok(Math.abs(daylight(t).day - daylight(t + 1).day) < 0.03);
  }
});

test('removing the pond leaves the duck resting on the ground without a wake', () => {
  const world = makeWorld();
  const model = createModel(world, { type: 'duck', x: 240, y: 190 });
  model.animate(1, 1, []);
  const rest = model.bounds();
  assert.ok(Math.abs(rest.minY) < 0.001);
  assert.ok(world.meshes.filter(m => m.name === 'transient').every(m => !m.visible));
  model.animate(4, 1, []);
  assert.deepEqual(rest, model.bounds());
  model.animate(4, 1, [{ x: 0, z: 0 }]);
  assert.notDeepEqual(rest, model.bounds());
});
