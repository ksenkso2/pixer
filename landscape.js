import { crown, greens } from './features/tree.js';
import { cumulus } from './features/cloud.js';
import { mountains } from './mountains.js';
import { hash01 } from './noise.js';
import { clamp, mapPoint } from './constants.js';
import { box, joint, pick, random, mix } from './features/shared.js';

export function pathX(z) {
  return -1.6 * Math.sin(z * 0.41 + 0.3) + 0.34 * Math.sin(z * 0.8);
}

function segment(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
  return Math.hypot(x - ax - dx * u, z - az - dz * u);
}

// A side trail exists only if there is something at its end. Offsets
// locate the front step, the seat and the basin relative to their pivots.
export function trails(features) {
  const links = [];
  for (const f of features) {
    const { x, z } = mapPoint(f.x, f.y);
    if (f.type === 'house') links.push([x + 1.65, z + 2.67, z + 4.3, 0.84]);
    if (f.type === 'bench') links.push([x + 0.5, z + 0.36, z + 0.1, 0.54]);
    if (f.type === 'fountain') links.push([x, z, z + 0.6, 0.78]);
  }
  return links.map(([x, z, startZ, width]) => [pathX(startZ), startZ, x, z, width]);
}

// The same signed edge controls soil colours, planting and grass placement.
export function pathEdge(x, z, links = []) {
  let edge = Math.abs(x - pathX(z)) - (1.04 + 0.11 * Math.sin(z * 2.6));
  for (const [ax, az, bx, bz, width] of links) {
    if (Math.abs(x - bx) > Math.abs(bx - ax) + width + 1) continue;
    edge = Math.min(edge, segment(x, z, ax, az, bx, bz) - width);
  }
  return edge;
}

const turf = [0x518f42, 0x62a146, 0x70ae49, 0x7ab549, 0x84b94c, 0x8dbd4a];
const earth = [0xb87a4c, 0xc98b57, 0xd79c62, 0xe9b474, 0xedbc83];

export function paintLand(ctx, links) {
  const n = ctx.canvas.width;
  const data = ctx.createImageData(n, n);
  for (let j = 0; j < n; j++) {
    const z = (j / n - 0.5) * 48;
    const curve = pathX(z);
    for (let i = 0; i < n; i++) {
      const x = (i / n - 0.5) * 48;
      const a = hash01(i, j);
      const b = hash01(i >> 2, j >> 2);
      const patch = Math.sin(x * 2.6 + Math.sin(z * 3)) + Math.sin(z * 1.7 - x) + Math.cos(x * 0.9 + z);
      const e = pathEdge(x, z, links) + (a - 0.5) * 0.17 + (b - 0.5) * 0.3;
      let c;
      if (e < 0) {
        const wheel = Math.abs(Math.abs(x - curve) - 0.58);
        c = earth[clamp(Math.round(2.6 + (a - 0.5) * 1.2 + (b - 0.5) * 1.5 + (wheel < 0.19 ? 0.48 : 0) - 1.6 * clamp(e * 6 + 1)), 0, 4)];
        if (a < 0.034) c = 0xba8856;
      } else {
        c = turf[clamp(Math.round(2.3 + patch * 0.65 + b + (a - 0.5) * 1.3 - clamp(1 - e * 4)), 0, 5)];
        if (a < 0.035) c = 0x76ad45;
      }
      const k = (j * n + i) * 4;
      data.data[k] = c >> 16;
      data.data[k + 1] = (c >> 8) & 255;
      data.data[k + 2] = c & 255;
      data.data[k + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
}

function fir(parent, x, y, z, h, rand) {
  const tree = joint(parent, x, y, z);
  tree.rotationY = rand() * 1.6;
  box(tree, 0x71533d, 0, h * 0.22, 0, h * 0.085, h * 0.46, h * 0.085);
  const c = pick([0x25736a, 0x287a58, 0x328865, 0x459467, 0x35815d], rand());
  for (let j = 0; j < 6; j++) {
    const w = h * [0.39, 0.32, 0.34, 0.25, 0.18, 0.09][j];
    const branch = box(tree, mix(c, 0x93bd64, j * 0.065), 0, h * (0.31 + j * 0.123), 0, w, h * 0.152, w);
    branch.rotationY = j * 0.5;
  }
}

function windmill(parent) {
  const mill = joint(parent, 5, 0, -21);
  for (let i = 0; i < 6; i++) box(mill, 0xffedc4, 0, i + 0.5, 0, 3.2 - i * 0.21, 1, 3.2 - i * 0.21);
  for (let j = 0; j < 4; j++) box(mill, 0xb9462f, 0, 6 + 0.4 * j, 0, 3.2 - j * 0.69, 0.4, 3.2 - j * 0.69);
  box(mill, 0x75452b, 0, 0.87, 1.63, 1.1, 1.74, 0.19, 'bark');
  box(mill, 0x90412b, 0, 1.86, 1.78, 1.58, 0.23, 0.77);
  box(mill, 0x84563e, 0, 3.52, 1.35, 0.88, 1.07, 0.21);
  const pane = box(mill, 0xffc867, 0, 3.52, 1.5, 0.55, 0.78, 0.15);
  for (const s of [-1, 1]) box(mill, 0x814537, s * 1.39, 2.21, 0, 0.19, 0.24, 3.01);
  box(mill, 0x814537, 0, 2.21, 1.45, 2.96, 0.24, 0.34);
  const rotor = joint(mill, 0, 5.3, 1.95);
  box(rotor, 0x78472f, 0, 0, -0.4, 0.5, 0.5, 1.5);
  for (let i = 0; i < 4; i++) {
    const blade = joint(rotor);
    blade.rotationZ = i * Math.PI / 2;
    box(blade, 0x724032, 0, 1.86, 0, 0.14, 3.72, 0.17);
    box(blade, 0xfff8d7, 0.36, 2.42, 0, 0.6, 2.54, 0.08);
    for (let k = 0; k < 5; k++) box(blade, 0xb98150, 0.36, 1.17 + k * 0.62, 0.03, 0.7, 0.063, 0.09);
  }
  return (t, day) => {
    rotor.rotationZ = 0.56 - 0.27 * t;
    pane.setLighting(day > 0.7);
  };
}

export function buildValley(world) {
  const rand = random(837);
  const base = world.addContainer(0, 0, 0);
  world.addPlane(0, -0.06, 0, 160, 160).setTint(0x89b456).setCastShadow(false);
  world.addPlane(0, 0, 0, 48, 48, 'meadow').setCastShadow(false);
  mountains(world);
  for (let i = 0; i < 195; i++) {
    const a = (rand() - 0.5) * 4.1;
    const r = 17 + rand() * 18;
    const x = Math.sin(a) * r, z = -Math.cos(a) * r;
    if ((Math.abs(x - 5) < 3 || Math.abs(x) < 2.4) && z > -26) continue;
    fir(base, x, -0.2, z, 2.3 + rand() * 5.6, rand);
  }
  for (let i = 0; i < 90; i++) {
    const x = (rand() - 0.5) * 48, z = -8 - rand() * 9;
    if (Math.abs(x) < 4 || (x > 3 && x < 8)) continue;
    fir(base, x, 0, z, 2.6 + rand() * 4.8, rand);
  }
  // The pasture fence closes the far field without crossing the trail.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = side * (2.65 + 1.6 * i);
      box(base, 0x97633b, x, 0.62, -10.14, 0.17, 1.24, 0.18);
      for (const y of [0.46, 0.92]) box(base, 0xc88b4d, x + side * 0.8, y, -10.2, 1.6, 0.16, 0.13);
    }
  }
  const turn = windmill(base);
  const clouds = [-1, 1].map(s => cumulus(base, 787 + s).setScale(0.79));
  for (let i = 0; i < 24; i++) {
    const x = i % 2 ? 10 + rand() * 5 : -11 - rand() * 5;
    crown(base, x, 0.42, -8 + rand() * 10, 0.7 + rand() * 0.62, greens, rand, 0.42);
  }
  for (let i = 0; i < 25; i++) {
    const x = (rand() - 0.5) * 30;
    if (Math.abs(x) > 2.2 && Math.abs(x - 5) > 1.5) crown(base, x, 0.55, -11.8 - rand() * 5, rand() * 1.38 + 0.81, greens, rand, 0.58);
  }
  return (t, day) => {
    turn(t, day);
    clouds.forEach((cloud, i) => cloud.setPosition((i ? 20 : -27) + 10 * Math.sin(t * 0.014), 16.9 + i * 0.3, -42));
  };
}

export function groundCover(world, ponds, links) {
  const parent = world.addContainer(0, 0, 0);
  const rand = random(471);
  const grass = [0x42812e, 0x5d9b36, 0x83b535, 0x97be3c, 0xbada54];
  for (let i = 0; i < 3850; i++) {
    const x = (rand() - 0.5) * 35, z = rand() * 32 - 12;
    if (ponds.some(p => ((x - p.x) / 3.35) ** 2 + ((z - p.z) / 2.26) ** 2 < 1.05)) continue;
    const edge = pathEdge(x, z, links);
    if (edge < 0) {
      if (rand() < 0.62) box(parent, pick([0xd39958,0xffdb91,0xaf794c], rand()), x, 0.005, z, rand() * 0.18 + 0.05, 0.025, rand() * 0.1 + 0.045).setCastShadow(false);
      continue;
    }
    const flower = rand() < 0.105;
    if (!flower && edge > 0.42 && Math.sin(x * 1.9 - z * 2.3) + Math.cos(z * 3.1 + x) < -0.02) continue;
    const h = 0.065 + rand() ** 2 * 0.21;
    const c = pick(grass, rand());
    for (let j = 0; j < 3; j++) {
      const blade = box(parent, c, x + (j-1)*0.079, h * 0.4, z + rand()*0.06, 0.054, h * (j === 1 ? 1.3 : 0.88), 0.049);
      blade.rotationZ = (1 - j) * 0.39;
      blade.setCastShadow(false);
    }
    if (flower) {
      const color = pick([0xfffaf0, 0xffc72d, 0xff8667, 0xfff1b9, 0xffefd2, 0xff6082, 0xb282ff], rand());
      box(parent, color, x, h * 1.04, z, 0.14, 0.094, 0.14).setCastShadow(false);
      box(parent, 0xffc92f, x, h * 1.04 + 0.05, z, 0.067, 0.04, 0.067).setCastShadow(false);
    }
  }
  for (let i = 0; i < 48; i++) {
    const x = (rand() - 0.5) * 27, z = 7.92 + rand() * 10;
    if (pathEdge(x, z, links) > 1.65) crown(parent, x, 0.23, z, 0.48 + rand() * 0.8, greens, rand, 0.32);
  }
  return parent;
}
