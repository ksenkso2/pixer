import { test } from 'node:test';
import assert from 'node:assert';
import { drawPerspectiveGrid } from '../world.js';
import { createDebugApi } from '../debug-api.js';

function recordingCtx() {
  const calls = [];
  return {
    calls,
    fillStyle: '#000000',
    fillRect(x, y, w, h) { calls.push({ x, y, w, h }); },
  };
}

test('perspective grid draws only on the ground, in integer 1px steps', () => {
  const ctx = recordingCtx();
  drawPerspectiveGrid(ctx);
  assert.ok(ctx.calls.length > 100, 'grid has many pixels');
  for (const c of ctx.calls) {
    assert.ok(Number.isInteger(c.x) && Number.isInteger(c.y), `integer coords: ${JSON.stringify(c)}`);
    assert.ok(c.w >= 1 && c.h >= 1, `positive-size rects only: ${JSON.stringify(c)}`);
    assert.ok(c.y >= 180, `grid stays at/below the horizon: ${JSON.stringify(c)}`);
    assert.ok(c.x >= 0 && c.x < 540, `grid stays on canvas: ${JSON.stringify(c)}`);
  }
});

test('perspective grid fans from the vanishing point and spaces rows in depth', () => {
  const ctx = recordingCtx();
  drawPerspectiveGrid(ctx);
  // vanishing point marker at canvas center on the horizon
  assert.ok(ctx.calls.some((c) => c.x === 268 && c.y === 180), 'VP marker present');
  // every longitudinal reaches the bottom edge
  assert.ok(ctx.calls.some((c) => c.y === 269), 'longitudinals reach the bottom');
  // transverse rows: first near the horizon, last spread toward the viewer
  const rowYs = [...new Set(ctx.calls.filter((c) => c.x === 0).map((c) => c.y))].sort((a, b) => a - b);
  assert.ok(rowYs.length >= 7, `transverse rows present: ${rowYs}`);
  assert.ok(rowYs[1] - rowYs[0] < rowYs[rowYs.length - 1] - rowYs[rowYs.length - 2], 'row spacing grows toward the viewer');
});

test('debug api grid get/set/toggle', () => {
  let visible = false;
  const api = createDebugApi({
    getFeatures: () => [],
    setFeatures: () => {},
    getSpawnedFlowers: () => [],
    setSpawnedFlowers: () => {},
    getPerspectiveGrid: () => visible,
    setPerspectiveGrid: (v) => { visible = v; },
  });
  assert.equal(api.grid.get(), false);
  assert.equal(api.grid.set(true), true);
  assert.equal(api.grid.get(), true);
  assert.equal(api.grid.toggle(), false);
  assert.equal(api.grid.set(1), true, 'set coerces to boolean');
});
