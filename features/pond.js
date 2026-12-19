import { box, joint, pick, random, signs } from './shared.js';
import { TAU } from '../constants.js';

// Stair-stepped shoreline. Each row has an independent sand and turf margin.
export const WATER = 0.055;
export function shore(u) {
  const offset = 0.26 * Math.sin(4.5 * u) - 0.07;
  const radius = 3.14 * Math.sqrt(1 - u * u) * (1 + 0.059 * Math.sin(8 * u + 2));
  return [offset - radius, offset + radius];
}

export function build(root) {
  const rand = random(7238);
  const w = 0.19;
  const ripples = [];
  for (let j = -10; j <= 10; j++) {
    const z = j * w, u = j / 10.3;
    const [left, right] = shore(u);
    const center = (left + right) / 2;
    box(root, 0xb18a52, center, 0.014, z, right - left + 0.48, 0.046, w).setCastShadow(false);
    box(root, 0x41bdbd, center, 0.035, z, right - left, 0.035, w).setCastShadow(false);
    const width = (right - left) * (0.83 + rand() * 0.065) * (1 - 0.33 * u * u);
    box(root, 0x239db7, center, 0.043, z, width, 0.024, w).setReflection(0.18).setCastShadow(false);
    for (const x of [left, right]) {
      const px = x + Math.sign(x) * 0.12;
      if (rand() > 0.15) {
        const h = 0.13 + rand() * 0.15;
        box(root, pick([0xa19886, 0xab9b82, 0x837e76], rand()), px, h * 0.44, z, h * 1.6, h, h * 1.3, 'brick').rotationY = rand() * 2;
      }
    }
    for (let k = 0; k < 2; k++) {
      const x = center + width * (rand() - 0.5) * 0.89;
      const line = box(root, k ? 0x99f4ed : 0x5bcdd3, x, WATER + 0.009, z + rand() * 0.12, rand() * 0.36 + 0.12, 0.01, 0.045);
      line.setCastShadow(false);
      ripples.push({ line, x, phase: rand() * TAU });
    }
  }
  // Grass and small stones soften the two shallow, concave banks.
  for (let i = 0; i < 80; i++) {
    const a = i * TAU / 80;
    const z = 2.02 * Math.sin(a);
    const x = shore(Math.min(0.99, Math.max(-0.99, z / 1.99)))[Math.cos(a) > 0 ? 1 : 0];
    const radius = 0.12 + rand() * 0.13;
    box(root, pick([0x879a57, 0xb4a681, 0x9a927a], rand()), x + Math.sign(x) * 0.09, 0.044, z, radius * 1.6, radius * 0.56, radius, 'brick').rotationY = a;
  }
  for (const s of signs) {
    for (let j = 0; j < 11; j++) {
      box(root, pick([0xb4a181, 0xaa967b, 0x92867c], rand()), (j - 5) * 0.28, 0.046, s * (1.85 + 0.19 * Math.sin(Math.PI * j / 10)), 0.4, 0.15 + rand() * 0.1, 0.27, 'brick').rotationY = rand();
    }
  }
  for (const [x, z] of [[-2.6,-0.75], [2.67,0.65], [2.36,-1.02], [1.32,-1.67], [-2.24,1.13]]) {
    for (let i = 0; i < 10; i++) {
      const reed = joint(root, x + rand() * 0.44 - 0.22, 0, z + rand() * 0.32 - 0.16);
      reed.rotationZ = rand() * 0.47 - 0.22;
      const h = rand() * 0.53 + 0.32;
      box(reed, 0x639236, 0, h/2, 0, 0.053, h, 0.05);
      if (i % 4 === 1) box(reed, 0x85482a, 0, h, 0, 0.081, 0.22, 0.085);
    }
  }
  for (const [x,z] of [[-1.6, 0.95], [-1.16, 1.1], [1.6,-0.91], [1.94,-0.71], [1.32,1.18]]) {
    const pad = joint(root, x, WATER + 0.03, z);
    pad.rotationY = rand() * TAU;
    box(pad, 0x75b435, 0, 0, 0, 0.36, 0.04, 0.34);
    box(pad, 0x80bb39, 0, 0.006, 0, 0.44, 0.038, 0.19);
    if (rand() > 0.42) box(pad, 0xff9ec2, 0, 0.09, 0, 0.16, 0.12, 0.16);
  }
  return (t) => {
    for (const { line, x, phase } of ripples) {
      line.scaleX = 0.64 + 0.36 * Math.sin(t * 2.45 + phase);
      line.x = x + Math.sin(t * 1.4 + phase) * 0.085;
    }
  };
}
