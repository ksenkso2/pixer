// models3d.js — every feature type as a 3D model built from World3D
// primitives (boxes, cylinders, spheres, cones, lathes/extrudes). No 2D
// sprites: parts are hinged containers (leg pivots, wing pivots, cloth
// segments) so motion reads as joints, not sliding. Models face +z
// (toward the camera) at rotationY = 0.
//
// buildFeature(world, feature, env) -> { root, update(t, env), size,
//   lights, emitters }. `root` is a container built at the origin, then
// placed; `update` moves it from the pure motion3d.js helpers so drawn
// position and picking bounds always agree. env = { features }.

import { toWorld, groundHeight } from './coord3d.js';
import { hexToNumber } from './textures3d.js';
import {
  npcMotion, snailMotion, duckMotion, birdMotion, butterflyMotion, cloudMotion, POND_WATER_Y,
} from './motion3d.js';

export const ROOF_GEOMETRY = 'roofGable';

export function ensureGeometries(world) {
  if (world.getGeometry(ROOF_GEOMETRY)) return;
  // Gable roof outline in x/y, extruded along z (depth centred).
  world.createExtrude(ROOF_GEOMETRY, [ -1.9, 0, 1.9, 0, 0, 1.3 ], 2.9);
}

function tinted(mesh, tint) {
  if (tint) mesh.setTint(hexToNumber(tint));
  return mesh;
}

function part(world, parent, mesh) {
  parent.add(mesh);
  return mesh;
}

function box(world, parent, x, y, z, w, h, d, texture, tint) {
  return tinted(part(world, parent, world.addBox(x, y, z, w, h, d, texture)), tint);
}

function cyl(world, parent, x, y, z, r, h, texture, tint, segments = 10) {
  return tinted(part(world, parent, world.addCylinder(x, y, z, r, h, texture, null, segments)), tint);
}

function sph(world, parent, x, y, z, r, texture, tint, segments = 10, flat = false) {
  const key = flat ? `sphere${segments}flat` : `sphere${segments}`;
  const mesh = part(world, parent, world.addMesh(x, y, z, key, texture));
  mesh.setSize(r * 2, r * 2, r * 2);
  return tinted(mesh, tint);
}

function cone(world, parent, x, y, z, r, h, texture, tint, segments = 10) {
  return tinted(part(world, parent, world.addCone(x, y, z, r, h, texture, null, segments)), tint);
}

function quad(world, parent, x, y, z, w, h, texture, tint) {
  return tinted(part(world, parent, world.addQuad(x, y, z, w, h, texture)), tint);
}

function pivot(parent, x, y, z) {
  const p = parent.world.addContainer(x, y, z);
  parent.add(p);
  return p;
}

function place(root, feature) {
  const { x, z } = toWorld(feature);
  root.setPosition(x, groundHeight(x, z), z);
  return { x, z };
}

function swayRoot(root, t, phase, amp = 0.04) {
  root.rotationZ = Math.sin(t * 0.9 + phase) * amp;
  root.rotationX = Math.sin(t * 0.7 + phase * 1.3) * amp * 0.6;
}

const FEATURE_BUILDERS = {
  house(world, feature) {
    const root = world.addContainer(0, 0, 0);
    box(world, root, 0, 0.125, 0, 3.4, 0.25, 2.8, 'stone');
    box(world, root, 0, 1.25, 0, 3.2, 2.0, 2.6, 'plaster');
    const roof = part(world, root, world.addMesh(0, 2.25, 0, ROOF_GEOMETRY, 'roof'));
    roof.setTextureRepeat(2, 1);
    box(world, root, 0.9, 3.15, -0.6, 0.4, 0.9, 0.4, 'stone', '#c96f4a');
    box(world, root, 0, 0.8, 1.33, 0.55, 1.1, 0.08, 'wood');
    box(world, root, 0, 0.06, 1.5, 0.8, 0.12, 0.4, 'stone');
    const windows = [
      quad(world, root, -0.95, 1.55, 1.31, 0.5, 0.5, 'glass'),
      quad(world, root, 0.95, 1.55, 1.31, 0.5, 0.5, 'glass'),
    ];
    for (const w of windows) w.setLighting(false);
    const pos = place(root, feature);
    return {
      root, size: { w: 3.8, h: 3.6 }, lights: [], emitters: [],
      update(t, env) {
        const night = env.night;
        for (const w of windows) w.setGlow(night > 0.35 ? 1 : 0);
        void pos;
      },
    };
  },

  buildTree(world, feature, big) {
    const root = world.addContainer(0, 0, 0);
    const h = big ? 1.1 : 0.8;
    cyl(world, root, 0, h / 2, 0, big ? 0.16 : 0.13, h, 'bark', null, 8);
    const canopy = pivot(root, 0, h - 0.05, 0);
    if (big) {
      sph(world, canopy, 0, 0.7, 0, 0.95, 'leaf', null, 8, true);
      sph(world, canopy, -0.6, 0.45, 0.1, 0.6, 'leaf', null, 8, true);
      sph(world, canopy, 0.6, 0.45, 0.1, 0.6, 'leaf', null, 8, true);
      sph(world, canopy, 0, 1.3, -0.1, 0.55, 'leaf', null, 8, true);
    } else {
      sph(world, canopy, 0, 0.55, 0, 0.7, 'leaf', '#cfe8b0', 8, true);
      sph(world, canopy, -0.45, 0.35, 0.05, 0.47, 'leaf', '#cfe8b0', 8, true);
      sph(world, canopy, 0.45, 0.35, 0.05, 0.47, 'leaf', '#cfe8b0', 8, true);
    }
    place(root, feature);
    const phase = feature.x * 0.7;
    return {
      root, size: { w: big ? 2.4 : 1.8, h: big ? 3.1 : 2.3 }, lights: [], emitters: [],
      update(t) { swayRoot(canopy, t, phase, 0.02); },
    };
  },

  rock(world, feature) {
    const root = world.addContainer(0, 0, 0);
    const r = sph(world, root, 0, 0.28, 0, 0.6, 'stone', null, 8, true);
    r.setScale(1.3, 0.75, 1.0);
    place(root, feature);
    return { root, size: { w: 1.6, h: 0.8 }, lights: [], emitters: [], update() {} };
  },

  sign(world, feature) {
    const root = world.addContainer(0, 0, 0);
    box(world, root, 0, 0.5, 0, 0.1, 1.0, 0.1, 'wood');
    const board = box(world, root, 0, 1.15, 0, 1.0, 0.45, 0.08, 'wood');
    board.rotationZ = 0.05;
    place(root, feature);
    return { root, size: { w: 1.1, h: 1.5 }, lights: [], emitters: [], update() {} };
  },

  well(world, feature) {
    const root = world.addContainer(0, 0, 0);
    cyl(world, root, 0, 0.425, 0, 0.75, 0.85, 'stone', null, 12);
    cyl(world, root, 0, 0.78, 0, 0.62, 0.05, 'water');
    box(world, root, -0.6, 0.75, 0, 0.1, 1.5, 0.1, 'wood');
    box(world, root, 0.6, 0.75, 0, 0.1, 1.5, 0.1, 'wood');
    const left = box(world, root, -0.38, 1.62, 0, 1.7, 0.08, 0.7, 'roof');
    left.rotationZ = 0.5;
    const right = box(world, root, 0.38, 1.62, 0, 1.7, 0.08, 0.7, 'roof');
    right.rotationZ = -0.5;
    box(world, root, 0, 1.1, 0, 0.5, 0.08, 0.08, 'wood');
    place(root, feature);
    return { root, size: { w: 1.8, h: 2.1 }, lights: [], emitters: [], update() {} };
  },

  garden(world, feature) {
    const root = world.addContainer(0, 0, 0);
    box(world, root, 0, 0.175, 0, 2.2, 0.35, 1.0, 'wood');
    box(world, root, 0, 0.38, 0, 2.0, 0.08, 0.8, 'soil');
    const plants = [];
    for (let i = 0; i < 6; i++) {
      const p = pivot(root, -0.8 + i * 0.32, 0.42, i % 2 === 0 ? -0.18 : 0.18);
      cyl(world, p, 0, 0.17, 0, 0.035, 0.34, 'leaf');
      if (i % 3 === 0) sph(world, p, 0, 0.42, 0, 0.11, 'petal', feature.color || '#ff7eb6', 8);
      else if (i % 3 === 1) box(world, p, 0, 0.38, 0, 0.28, 0.08, 0.08, 'leaf', '#5aa843');
      else { sph(world, p, -0.06, 0.38, 0, 0.07, 'petal', '#c94a4a', 8); sph(world, p, 0.07, 0.32, 0, 0.07, 'petal', '#c94a4a', 8); }
      plants.push(p);
    }
    place(root, feature);
    return {
      root, size: { w: 2.3, h: 0.8 }, lights: [], emitters: [],
      update(t) { plants.forEach((p, i) => { p.rotationZ = Math.sin(t * 2 + i * 1.7) * 0.07; }); },
    };
  },

  fountain(world, feature) {
    const root = world.addContainer(0, 0, 0);
    cyl(world, root, 0, 0.275, 0, 1.15, 0.55, 'stone', '#d8d0c4', 16);
    const water = cyl(world, root, 0, 0.52, 0, 1.02, 0.07, 'water', null, 16);
    cyl(world, root, 0, 0.75, 0, 0.18, 0.75, 'stone', null, 10);
    cyl(world, root, 0, 1.15, 0, 0.45, 0.15, 'stone', null, 12);
    const { x, z } = place(root, feature);
    const emitter = world.addParticles(x, 1.28, z, 'droplet', {
      maxParticles: 120, frequency: 40, quantity: 2,
      lifespan: { min: 400, max: 700 }, speed: { min: 2.6, max: 3.4 },
      direction: { x: 0, y: 1, z: 0 }, spread: 14, gravityY: -9.8,
      size: { start: 0.14, end: 0.05 }, alpha: { start: 0.95, end: 0.6 },
      tint: { start: 0xa8dff0, end: 0x6ec1e4 }, blendMode: 'ADD',
    });
    return {
      root, size: { w: 2.4, h: 1.5 }, lights: [], emitters: [emitter],
      update(t) { water.setTextureScroll(t * 0.1, 0); },
    };
  },

  lamp(world, feature) {
    const root = world.addContainer(0, 0, 0);
    cyl(world, root, 0, 0.075, 0, 0.18, 0.15, 'metal', null, 10);
    cyl(world, root, 0, 0.95, 0, 0.08, 1.7, 'metal', null, 8);
    const bulb = box(world, root, 0, 1.95, 0, 0.42, 0.42, 0.42, 'glass');
    bulb.setLighting(false);
    cone(world, root, 0, 2.22, 0, 0.28, 0.2, 'metal', null, 8);
    const { x, z } = place(root, feature);
    const light = world.addLight(x, 2.0, z, 5.5, 0xffaa66, 0);
    return {
      root, size: { w: 0.6, h: 2.4 }, lights: [light], emitters: [],
      update(t, env) {
        light.setIntensity(env.night * 1.8);
        light.setVisible(env.night > 0.15);
        bulb.setGlow(env.night > 0.15 ? 1 : 0);
        bulb.setTint(env.night > 0.15 ? 0xffd98a : 0xffffff);
      },
    };
  },

  npc(world, feature) {
    const root = world.addContainer(0, 0, 0);
    const hip = 0.62;
    const legs = [];
    for (const sx of [-0.09, 0.09]) {
      const leg = pivot(root, sx, hip, 0);
      box(world, leg, 0, -hip / 2, 0, 0.11, hip, 0.11, 'metal', '#2b2118');
      box(world, leg, 0, -hip + 0.03, 0.03, 0.12, 0.06, 0.2, 'metal', '#1a1410');
      legs.push(leg);
    }
    box(world, root, 0, hip + 0.28, 0, 0.42, 0.55, 0.26, 'petal', feature.color || '#e8792e');
    const arms = [];
    for (const sx of [-0.27, 0.27]) {
      const arm = pivot(root, sx, 1.12, 0);
      box(world, arm, 0, -0.25, 0, 0.09, 0.5, 0.09, 'petal', feature.color || '#e8792e');
      arms.push(arm);
    }
    const headPivot = pivot(root, 0, 1.18, 0);
    sph(world, headPivot, 0, 0.17, 0, 0.17, 'skin', null, 10);
    box(world, headPivot, 0, 0.3, 0, 0.36, 0.1, 0.36, 'metal', '#5a3a22');
    return {
      root, size: { w: 0.6, h: 1.45 }, lights: [], emitters: [],
      update(t) {
        const m = npcMotion(feature, t);
        root.setPosition(m.x, m.y, m.z);
        root.rotationY = m.rotationY;
        legs[0].rotationX = m.gait * 0.6;
        legs[1].rotationX = -m.gait * 0.6;
        arms[0].rotationX = -m.gait * 0.5;
        arms[1].rotationX = m.gait * 0.5;
      },
    };
  },

  bird(world, feature) {
    const root = world.addContainer(0, 0, 0);
    const body = sph(world, root, 0, 0, 0, 0.28, 'bird', null, 10);
    body.setScale(0.9, 0.75, 1.5);
    sph(world, root, 0, 0.14, 0.38, 0.16, 'bird', null, 8);
    const beak = cone(world, root, 0, 0.13, 0.55, 0.06, 0.18, 'petal', '#e8792e', 8);
    beak.rotationX = Math.PI / 2;
    const tail = box(world, root, 0, 0.05, -0.45, 0.22, 0.04, 0.3, 'bird');
    tail.rotationX = -0.2;
    const wings = [];
    for (const s of [-1, 1]) {
      const wp = pivot(root, s * 0.22, 0.12, 0);
      box(world, wp, s * 0.3, 0, 0, 0.55, 0.03, 0.28, 'bird');
      wings.push({ wp, s });
    }
    return {
      root, size: { w: 1.6, h: 0.6 }, lights: [], emitters: [],
      update(t) {
        const m = birdMotion(feature, t);
        root.setPosition(m.x, m.y, m.z);
        root.rotationY = m.rotationY;
        root.rotationZ = -m.bank;
        for (const { wp, s } of wings) wp.rotationZ = -s * m.flap * 0.85;
      },
    };
  },

  cloud(world, feature) {
    const billboard = world.addBillboard(0, 0, 0, 'cloud').setSize(4.5, 2.25);
    return {
      root: billboard, size: { w: 4.5, h: 2.25 }, lights: [], emitters: [],
      update(t, env) {
        const m = cloudMotion(feature, t);
        billboard.setPosition(m.x, m.y, m.z);
        billboard.setTint(0xffffff - Math.round(env.night * 0x2e2e3f));
      },
    };
  },

  flower(world, feature) {
    const root = world.addContainer(0, 0, 0);
    cyl(world, root, 0, 0.25, 0, 0.03, 0.5, 'leaf', null, 6);
    sph(world, root, 0, 0.54, 0, 0.12, 'petal', feature.color || '#ff7eb6', 8);
    sph(world, root, 0, 0.54, 0.1, 0.06, 'petal', '#ffd76a', 8);
    box(world, root, -0.12, 0.14, 0, 0.16, 0.04, 0.08, 'leaf');
    box(world, root, 0.12, 0.18, 0, 0.16, 0.04, 0.08, 'leaf');
    place(root, feature);
    const phase = feature.x * 1.1;
    return {
      root, size: { w: 0.4, h: 0.7 }, lights: [], emitters: [],
      update(t) { swayRoot(root, t, phase, 0.08); },
    };
  },

  pond(world, feature) {
    const root = world.addContainer(0, 0, 0);
    const water = cyl(world, root, 0, 0.09, 0, 1.6, 0.14, 'water', null, 18);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const r = 0.16 + ((i * 37) % 5) * 0.015;
      sph(world, root, Math.cos(a) * 1.6, 0.08, Math.sin(a) * 1.6, r, 'stone', null, 8, true);
    }
    place(root, feature);
    return {
      root, size: { w: 3.3, h: 0.3 }, lights: [], emitters: [],
      update(t) { water.setTextureScroll(t * 0.08, t * 0.02); },
    };
  },

  duck(world, feature, env) {
    const root = world.addContainer(0, 0, 0);
    const body = sph(world, root, 0, 0, 0, 0.3, 'petal', '#ffd76a', 10);
    body.setScale(1, 0.7, 1.25);
    sph(world, root, 0, 0.16, 0.32, 0.16, 'petal', '#ffd76a', 8);
    const beak = cone(world, root, 0, 0.14, 0.5, 0.07, 0.16, 'petal', '#e8792e', 8);
    beak.rotationX = Math.PI / 2;
    const tail = cone(world, root, 0, 0.1, -0.38, 0.1, 0.2, 'petal', '#e8b84a', 8);
    tail.rotationX = -Math.PI / 2;
    // Nearest pond in legacy coordinates, if any; otherwise swim in place.
    let center = null;
    let best = Infinity;
    for (const f of env.features || []) {
      if (f.type !== 'pond') continue;
      const d = Math.hypot(f.x - feature.x, f.y - feature.y);
      if (d < best) { best = d; center = toWorld(f); }
    }
    if (!center || best > 40) center = null;
    return {
      root, size: { w: 0.8, h: 0.45 }, lights: [], emitters: [],
      update(t) {
        const m = duckMotion(feature, center, t);
        root.setPosition(m.x, m.y, m.z);
        root.rotationY = m.rotationY;
        root.rotationZ = m.bob * 0.06;
      },
    };
  },

  butterfly(world, feature) {
    const root = world.addContainer(0, 0, 0);
    const body = cyl(world, root, 0, 0, 0, 0.05, 0.22, 'metal', '#2b2118', 6);
    body.rotationX = Math.PI / 2;
    const wings = [];
    for (const s of [-1, 1]) {
      const wp = pivot(root, s * 0.04, 0, 0);
      box(world, wp, s * 0.16, 0, 0, 0.3, 0.02, 0.2, 'petal', feature.color || '#ff7eb6');
      wings.push({ wp, s });
    }
    return {
      root, size: { w: 0.8, h: 0.3 }, lights: [], emitters: [],
      update(t) {
        const m = butterflyMotion(feature, t);
        root.setPosition(m.x, m.y, m.z);
        root.rotationY = m.rotationY;
        for (const { wp, s } of wings) wp.rotationZ = -s * m.flap * 0.9;
      },
    };
  },

  mushroom(world, feature) {
    const root = world.addContainer(0, 0, 0);
    cyl(world, root, 0, 0.2, 0, 0.1, 0.4, 'skin', null, 8);
    const cap = sph(world, root, 0, 0.42, 0, 0.32, 'cap', null, 10);
    cap.setScale(1.15, 0.65, 1.15);
    place(root, feature);
    return { root, size: { w: 0.8, h: 0.65 }, lights: [], emitters: [], update() {} };
  },

  bush(world, feature) {
    const root = world.addContainer(0, 0, 0);
    sph(world, root, 0, 0.3, 0, 0.5, 'leaf', null, 8, true);
    sph(world, root, 0.4, 0.25, 0.1, 0.38, 'leaf', null, 8, true);
    sph(world, root, -0.4, 0.22, -0.1, 0.35, 'leaf', null, 8, true);
    place(root, feature);
    return { root, size: { w: 1.5, h: 0.85 }, lights: [], emitters: [], update() {} };
  },

  cat(world, feature) {
    const root = world.addContainer(0, 0, 0);
    const body = sph(world, root, 0, 0.32, 0, 0.32, 'petal', '#4a4a5a', 10);
    body.setScale(1, 1.15, 0.9);
    const headPivot = pivot(root, 0, 0.78, 0);
    sph(world, headPivot, 0, 0.1, 0.06, 0.22, 'petal', '#4a4a5a', 10);
    cone(world, headPivot, -0.12, 0.3, 0.06, 0.07, 0.16, 'petal', '#4a4a5a', 6);
    cone(world, headPivot, 0.12, 0.3, 0.06, 0.07, 0.16, 'petal', '#4a4a5a', 6);
    box(world, headPivot, -0.08, 0.1, 0.26, 0.05, 0.05, 0.03, 'petal', '#ffd76a');
    box(world, headPivot, 0.08, 0.1, 0.26, 0.05, 0.05, 0.03, 'petal', '#ffd76a');
    const tailSegments = [];
    let parent = pivot(root, 0, 0.18, -0.28);
    for (let i = 0; i < 3; i++) {
      box(world, parent, 0, 0, -0.11, 0.09, 0.09, 0.22, 'petal', '#4a4a5a');
      tailSegments.push(parent);
      parent = pivot(parent, 0, 0, -0.22);
    }
    place(root, feature);
    return {
      root, size: { w: 0.7, h: 1.05 }, lights: [], emitters: [],
      update(t) {
        tailSegments.forEach((seg, i) => { seg.rotationY = Math.sin(t * 2 - i * 0.6) * 0.35; });
        headPivot.rotationY = Math.sin(t * 0.5) * 0.5;
        body.setScale(1, 1.15 + Math.sin(t * 1.2) * 0.02, 0.9);
      },
    };
  },

  flag(world, feature) {
    const root = world.addContainer(0, 0, 0);
    cyl(world, root, 0, 0.05, 0, 0.16, 0.1, 'metal', null, 10);
    cyl(world, root, 0, 1.2, 0, 0.04, 2.4, 'metal', null, 8);
    const segments = [];
    let parent = pivot(root, 0.04, 2.25, 0);
    for (let i = 0; i < 4; i++) {
      box(world, parent, 0.18, 0, 0, 0.36, 0.28, 0.02, 'cloth', feature.color || '#c96f4a');
      segments.push(parent);
      parent = pivot(parent, 0.36, 0, 0);
    }
    place(root, feature);
    return {
      root, size: { w: 1.6, h: 2.5 }, lights: [], emitters: [],
      update(t) { segments.forEach((seg, i) => { seg.rotationY = Math.sin(t * 4 - i * 0.7) * 0.45; }); },
    };
  },

  sunflower(world, feature) {
    const root = world.addContainer(0, 0, 0);
    cyl(world, root, 0, 0.8, 0, 0.04, 1.6, 'leaf', null, 8);
    const headPivot = pivot(root, 0, 1.6, 0);
    headPivot.rotationX = -0.25;
    const disc = cyl(world, headPivot, 0, 0, 0, 0.34, 0.06, 'petal', '#ffd76a', 12);
    disc.rotationX = Math.PI / 2;
    sph(world, headPivot, 0, 0, 0.05, 0.18, 'petal', '#7a4a2e', 10);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = box(world, headPivot, Math.cos(a) * 0.44, Math.sin(a) * 0.44, -0.02, 0.14, 0.24, 0.04, 'petal', '#ffd76a');
      petal.rotationZ = a - Math.PI / 2;
    }
    place(root, feature);
    return {
      root, size: { w: 1.1, h: 2.0 }, lights: [], emitters: [],
      update(t) { swayRoot(root, t, feature.x * 0.9, 0.05); },
    };
  },

  snail(world, feature) {
    const root = world.addContainer(0, 0, 0);
    box(world, root, 0, 0.06, 0, 0.5, 0.12, 0.2, 'petal', '#7a9a5a');
    const shell = sph(world, root, -0.05, 0.24, 0, 0.22, 'stone', '#c96f4a', 10);
    shell.setScale(1, 0.9, 1);
    box(world, root, 0, 0.14, 0.3, 0.16, 0.14, 0.16, 'petal', '#7a9a5a');
    for (const sx of [-0.05, 0.05]) {
      cyl(world, root, sx, 0.28, 0.36, 0.015, 0.14, 'petal', '#7a9a5a', 6);
      sph(world, root, sx, 0.36, 0.36, 0.03, 'petal', '#2b2118', 6);
    }
    return {
      root, size: { w: 0.6, h: 0.45 }, lights: [], emitters: [],
      update(t) {
        const m = snailMotion(feature, t);
        root.setPosition(m.x, m.y, m.z);
        root.rotationY = m.rotationY;
      },
    };
  },

  fence(world, feature) {
    const root = world.addContainer(0, 0, 0);
    for (const px of [-0.7, 0, 0.7]) box(world, root, px, 0.35, 0, 0.12, 0.7, 0.12, 'wood');
    box(world, root, 0, 0.45, 0.06, 1.7, 0.09, 0.05, 'wood');
    box(world, root, 0, 0.25, 0.06, 1.7, 0.09, 0.05, 'wood');
    place(root, feature);
    return { root, size: { w: 1.8, h: 0.75 }, lights: [], emitters: [], update() {} };
  },

  bench(world, feature) {
    const root = world.addContainer(0, 0, 0);
    for (const px of [-0.55, 0.55]) box(world, root, px, 0.2, 0, 0.1, 0.4, 0.45, 'wood');
    box(world, root, 0, 0.45, 0, 1.4, 0.09, 0.45, 'wood');
    for (const px of [-0.68, 0.68]) box(world, root, px, 0.62, 0, 0.07, 0.3, 0.45, 'wood');
    const back = box(world, root, 0, 0.75, -0.2, 1.4, 0.35, 0.07, 'wood');
    back.rotationX = -0.12;
    for (const px of [-0.55, 0.55]) box(world, root, px, 0.55, -0.2, 0.08, 0.5, 0.08, 'wood');
    place(root, feature);
    return { root, size: { w: 1.5, h: 0.95 }, lights: [], emitters: [], update() {} };
  },

  lantern(world, feature) {
    const root = world.addContainer(0, 0, 0);
    cyl(world, root, 0, 0.7, 0, 0.07, 1.4, 'metal', null, 8);
    box(world, root, 0.12, 1.35, 0, 0.3, 0.06, 0.06, 'metal');
    const glassBox = box(world, root, 0.24, 1.15, 0, 0.24, 0.3, 0.24, 'glass');
    glassBox.setLighting(false);
    const { x, z } = place(root, feature);
    const light = world.addLight(x + 0.24, 1.15, z, 4, 0xffcc88, 0);
    return {
      root, size: { w: 0.5, h: 1.5 }, lights: [light], emitters: [],
      update(t, env) {
        light.setIntensity(env.night * 1.5);
        light.setVisible(env.night > 0.15);
        glassBox.setGlow(env.night > 0.15 ? 1 : 0);
        glassBox.setTint(env.night > 0.15 ? 0xffd98a : 0xffffff);
      },
    };
  },
};

const buildTree = FEATURE_BUILDERS.buildTree;
FEATURE_BUILDERS.tree2 = (world, feature) => buildTree(world, feature, false);
FEATURE_BUILDERS.tree = (world, feature) => buildTree(world, feature, true);
delete FEATURE_BUILDERS.buildTree;

export function featureTypes() {
  return Object.keys(FEATURE_BUILDERS);
}

export function buildFeature(world, feature, env = {}) {
  const builder = FEATURE_BUILDERS[feature.type];
  if (!builder) {
    console.warn('unknown feature type:', feature.type);
    return null;
  }
  const entry = builder(world, feature, env);
  entry.feature = feature;
  return entry;
}
