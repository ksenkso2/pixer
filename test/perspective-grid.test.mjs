import { test } from 'node:test';
import assert from 'node:assert';
import { buildGrid } from '../world.js';
import { makeWorld } from './world-fixture.mjs';
import { positionCamera, groundPoint, screenRect } from '../camera.js';
import { mapPoint, editorPoint } from '../constants.js';
import { mountains, elevation } from '../mountains.js';
import { createDebugApi } from '../debug-api.js';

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

test('the 1m terrain grid converges under perspective and rotates with the camera', () => {
  const w = makeWorld();
  const grid = buildGrid(w);
  assert.equal(grid.children.length, 62);
  assert.ok(grid.children.every(m => m.getBounds().minY > 0 && m.getBounds().maxY < 0.04));
  for (const yaw of [0, 0.72, -0.72]) {
    positionCamera(w, { zoom: 1.2, yaw, tilt: 1 });
    const depth = z => w.camera.project(0, 0, z).y;
    assert.ok(depth(4) - depth(3) > depth(-6) - depth(-7));
  }
});

test('projection, picking and editor coordinates round-trip at phone and desktop sizes', () => {
  for (const w of [makeWorld(), makeWorld(225, 490)]) {
    for (const yaw of [0, -0.6, 0.6]) {
      positionCamera(w, { zoom: 1.25, yaw, tilt: 0.4 });
      const { x, z } = mapPoint(308, 192);
      const p = w.camera.project(x, 0, z);
      assert.deepEqual(groundPoint(w.camera.getRay(p.x, p.y)), editorPoint(x, z));
      const projected = screenRect(w.addBox(x, 1, z, 1, 2, 1).getBounds(), w,
        { left: 5, top: 12, width: w.width * 2, height: w.height * 2 });
      assert.ok(projected.left <= p.x * 2 + 5 && projected.left + projected.width >= p.x * 2 + 5);
      assert.ok(projected.top <= p.y * 2 + 12 && projected.top + projected.height >= p.y * 2 + 12);
    }
  }
  for (const [x, y] of [[0, 1], [0, -1], [25, -1]]) {
    assert.equal(groundPoint({ origin: {x,y:5,z:0}, direction: {x:0,y,z:0} }), null);
  }
});

test('the valley floor is clear and all mountain faces fit indexed WebGL buffers', () => {
  assert.equal(elevation(0, 0), 0);
  let faces = 0;
  mountains({
    createGeometry(key, vertices, uvs, indices, normals, colors) {
      assert.ok(vertices.length / 3 <= 65535);
      assert.equal(colors.length, vertices.length / 3);
      assert.ok(indices.every(i => i >= 0 && i < colors.length));
      faces += indices.length / 6;
    },
    addMesh() { return { setCastShadow() {} }; },
  });
  assert.ok(faces > 10000);
});
