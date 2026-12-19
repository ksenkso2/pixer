// motion3d.js — pure motion models: position, heading and gait of every
// moving feature as a function of (feature, t). Real-world constraints:
// feet stay on y = groundHeight, walkers turn around instead of teleporting,
// fliers keep altitude, the duck stays on the water, the snail is slow.
//
// Models build from these helpers and animate parts from the returned
// phase/gait values, so the drawn position and any picking bounds agree.

import { toWorld, groundHeight } from './coord3d.js';

const TAU = Math.PI * 2;

// rotationY for a model whose front (+z in local space) should point along
// a horizontal velocity (dx, dz).
export function headingFromVelocity(dx, dz) {
  return Math.atan2(dx, dz);
}

function phase0(feature, salt) {
  return (feature.x * 1.7 + feature.y * 0.9 + salt * 3.1) % TAU;
}

// NPC: walks back and forth along x at ~1.1 u/s, U-turns at the ends.
// z is fixed, feet on the ground. `gait` drives leg swing; `speed` is the
// instantaneous |velocity| (0 at the turnarounds).
export function npcMotion(feature, t) {
  const { x: cx, z } = toWorld(feature);
  const R = 3.2;
  const speed = 1.1;
  const phase = phase0(feature, 1) + (t * speed) / R;
  const x = cx + R * Math.sin(phase);
  const vx = speed * Math.cos(phase);
  return {
    x,
    y: groundHeight(x, z),
    z,
    heading: vx >= 0 ? 1 : -1,
    rotationY: vx >= 0 ? Math.PI / 2 : -Math.PI / 2,
    gait: Math.sin(t * 6 + phase0(feature, 2)),
    speed: Math.abs(vx),
  };
}

// Snail: same patrol shape, ten times slower, no bob — it glides.
export function snailMotion(feature, t) {
  const { x: cx, z } = toWorld(feature);
  const R = 2.2;
  const speed = 0.22;
  const phase = phase0(feature, 3) + (t * speed) / R;
  const x = cx + R * Math.sin(phase);
  const vx = speed * Math.cos(phase);
  return {
    x,
    y: groundHeight(x, z),
    z,
    heading: vx >= 0 ? 1 : -1,
    rotationY: vx >= 0 ? Math.PI / 2 : -Math.PI / 2,
    speed: Math.abs(vx),
  };
}

// Duck: circles on the pond surface. `center` is {x, z} of the pond (the
// duck's own anchor when there is no pond). Water surface sits at
// pondWaterY; the body is sunk slightly into it and bobs with the water.
export const POND_WATER_Y = 0.16;

export function duckMotion(feature, center, t) {
  const c = center || toWorld(feature);
  const r = 0.95;
  const speed = 0.55;
  const omega = speed / r;
  const a = phase0(feature, 4) + t * omega;
  const x = c.x + r * Math.cos(a);
  const z = c.z + r * Math.sin(a);
  // velocity is tangent: (-sin a, cos a) * speed
  return {
    x,
    y: POND_WATER_Y + Math.sin(t * 2 + phase0(feature, 5)) * 0.02,
    z,
    rotationY: headingFromVelocity(-Math.sin(a), Math.cos(a)),
    bob: Math.sin(t * 2 + phase0(feature, 5)),
  };
}

// Bird: flies a wide, nearly level circuit at altitude, banking into the
// turn. `flap` is the wing phase.
export function birdMotion(feature, t) {
  const phi = phase0(feature, 6);
  const r = 14 + 2 * Math.sin(t * 0.13 + phi);
  const a = phi + t * 0.22;
  const x = Math.cos(a) * r;
  const z = -2 + Math.sin(a) * r * 0.62;
  const y = 7.6 + Math.sin(t * 0.9 + phi) * 0.6;
  // tangent direction, scaled by dr/dt which is small
  const dx = -Math.sin(a) * r + Math.cos(a) * 2 * 0.13 * Math.cos(t * 0.13 + phi);
  const dz = Math.cos(a) * r * 0.62;
  return {
    x, y, z,
    rotationY: headingFromVelocity(dx, dz),
    bank: 0.35, // constant gentle bank into the circuit
    flap: Math.sin(t * 9 + phi),
  };
}

// Butterfly: hovers and darts in a small Lissajous volume above the
// meadow, always above the ground, heading along its velocity.
export function butterflyMotion(feature, t) {
  const { x: cx, z: cz } = toWorld(feature);
  const phi = phase0(feature, 7);
  const x = cx + Math.sin(t * 0.9 + phi) * 2.4 + Math.sin(t * 2.3) * 0.4;
  const z = cz + Math.cos(t * 0.7 + phi) * 1.8;
  const y = 1.05 + Math.sin(t * 3.1 + phi) * 0.25 + Math.sin(t * 1.3) * 0.15;
  const dx = Math.cos(t * 0.9 + phi) * 2.4 * 0.9 + Math.cos(t * 2.3) * 0.4 * 2.3;
  const dz = -Math.sin(t * 0.7 + phi) * 1.8 * 0.7;
  return {
    x, y, z,
    rotationY: headingFromVelocity(dx, dz),
    flap: Math.sin(t * 15 + phi),
  };
}

// Cloud: drifts with the wind at constant speed, wraps at the world edge,
// holds altitude (higher legacy y = higher in the sky).
export function cloudMotion(feature, t) {
  const { x: startX, z } = toWorld(feature);
  const speed = 0.7;
  const span = 60; // wrap range [-30, 30]
  const raw = startX + t * speed + 30;
  const x = ((raw % span) + span) % span - 30;
  const alt = Math.min(15.5, Math.max(11, 13 - (feature.y - 20) * 0.06));
  return {
    x,
    y: alt + Math.sin(t * 0.4 + feature.x) * 0.3,
    z: z * 0.5 - 2,
  };
}
