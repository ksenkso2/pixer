import { TAU } from '../constants.js';
import { pathX } from '../landscape.js';
import { box, joint, paint, signs } from './shared.js';

// Sample a continuous loop along the trail at equal distances. This keeps
// the stride length independent of the slope of the path in plan view.
function route(u) {
  // Straight sections with semicircular ends avoid pivoting in place.
  const radius = 0.58, length = 5.6, arc = Math.PI * radius;
  const d = u * 2 * (length + arc);
  let z, offset;
  if (d < length) {
    z = d;
    offset = radius;
  } else if (d < length + arc) {
    const a = (d - length) / radius;
    z = length + radius * Math.sin(a);
    offset = radius * Math.cos(a);
  } else if (d < 2 * length + arc) {
    z = 2 * length + arc - d;
    offset = -radius;
  } else {
    const a = (d - 2 * length - arc) / radius;
    z = -radius * Math.sin(a);
    offset = -radius * Math.cos(a);
  }
  z -= 2.4;
  return { x: pathX(z) + offset, z };
}

const waypoints = [{ ...route(0), distance: 0 }];
for (let i = 1; i <= 320; i++) {
  const p = route(i / 320);
  const prev = waypoints[i - 1];
  waypoints.push({ ...p, distance: prev.distance + Math.hypot(p.x - prev.x, p.z - prev.z) });
}
export const circuit = waypoints.at(-1).distance;
const stride = circuit / 19;

function along(distance) {
  const s = ((distance % circuit) + circuit) % circuit;
  let lo = 0, i = waypoints.length - 1;
  while (i - lo > 1) {
    const mid = (lo + i) >> 1;
    if (waypoints[mid].distance > s) i = mid;
    else lo = mid;
  }
  const a = waypoints[i - 1], b = waypoints[i];
  const u = (s - a.distance) / (b.distance - a.distance);
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
}

export function walk(t) {
  const distance = 0.88 * t + 3.55;
  const p = along(distance);
  const a = along(distance - 0.19), b = along(distance + 0.19);
  const yaw = Math.atan2(b.x - a.x, b.z - a.z);
  const phase = distance / stride;
  return { ...p, yaw, phase, distance };
}

// A foot holds its contact point through stance, then swings to the next
// footprint. Only the upper body rises and falls with the weight transfer.
export function footfall(distance, side) {
  const cycle = distance / stride + (side < 0 ? 0.5 : 0);
  const u = cycle - Math.floor(cycle);
  const swing = Math.max(0, 2 * u - 1);
  const s = distance + (0.25 - u + swing * swing * (3 - 2 * swing)) * stride;
  const a = along(s - 0.18), b = along(s + 0.18);
  const yaw = Math.atan2(b.x - a.x, b.z - a.z);
  const p = along(s);
  return { x: p.x + 0.147 * side * Math.cos(yaw), z: p.z - 0.147 * side * Math.sin(yaw), y: 0.105 * Math.sin(Math.PI * swing), yaw };
}

export function build(root, f) {
  const coat = paint(f, 0xee7330);
  const traveller = joint(root);
  root.tracking = { pivot: traveller, radius: 0.69, height: 1.03, lift: 1 };
  const body = joint(traveller);
  box(body, coat, 0, 0.82, 0, 0.59, 0.6, 0.39);
  box(body, 0x844022, 0, 0.57, 0, 0.61, 0.095, 0.42);
  box(body, 0x3c7881, 0, 1.09, 0, 0.65, 0.14, 0.51);
  box(body, 0x2d6871, 0.15, 0.97, 0.25, 0.13, 0.26, 0.08);
  box(body, 0x773e26, 0, 0.84, -0.3, 0.52, 0.48, 0.26);
  box(body, 0xc48138, 0, 0.96, -0.39, 0.55, 0.15, 0.16);
  const head = joint(body, 0, 1.39, 0);
  box(head, 0xf3b573, 0, 0, 0, 0.61, 0.52, 0.54);
  box(head, 0x673425, 0, 0.056, -0.19, 0.67, 0.48, 0.29);
  box(head, 0x713925, 0, 0.2, 0.19, 0.62, 0.13, 0.18);
  box(head, 0xf5bd4b, 0, 0.29, 0.015, 0.99, 0.096, 0.85);
  box(head, 0xc36126, 0, 0.385, 0, 0.7, 0.112, 0.63);
  box(head, 0xffc64e, 0, 0.5, 0, 0.65, 0.175, 0.59);
  const limbs = signs.map(s => {
    box(head, 0x312332, 0.148*s, 0, 0.279, 0.062, 0.091, 0.037);
    box(head, 0xe48355, 0.204*s, -0.086, 0.276, 0.105, 0.045, 0.028);
    box(head, 0x713627, s*0.302, 0.08, 0.07, 0.06, 0.23, 0.26);
    const arm = joint(body, s * 0.37, 1, 0);
    box(arm, coat, 0, -0.16, 0, 0.18, 0.38, 0.27);
    box(arm, 0xf9b975, 0, -0.415, 0, 0.16, 0.17, 0.2);
    const foot = joint(root);
    box(foot, 0x59302a, 0, 0.081, 0.047, 0.22, 0.162, 0.32);
    const leg = box(root, 0x344961, 0, 0, 0, 0.2, 1, 0.22);
    return { arm, foot, leg, s };
  });
  return t => {
    const { x, z, yaw, phase, distance } = walk(t);
    traveller.setPosition(x, 0, z);
    traveller.rotationY = yaw;
    body.y = 0.03 * Math.cos(phase * TAU * 2);
    head.rotationY = Math.sin(t * 1.93) * 0.14;
    for (const { arm, foot, leg, s } of limbs) {
      arm.rotationX = s * 0.5 * Math.cos(phase * TAU);
      const p = footfall(distance, s);
      foot.setPosition(p.x, p.y, p.z);
      foot.rotationY = p.yaw;
      const dx = x + s * 0.147 * Math.cos(yaw) - p.x;
      const dz = z - s * 0.147 * Math.sin(yaw) - p.z;
      const dy = 0.47 + body.y - p.y;
      leg.setPosition(p.x + dx / 2, p.y + 0.12 + dy / 2, p.z + dz / 2);
      leg.scaleY = Math.hypot(dx, dy, dz);
      leg.setRotation(Math.atan2(Math.hypot(dx, dz), dy), Math.atan2(dx, dz), 0);
    }
  };
}
