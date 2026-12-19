// coord3d.js — the one owner of the 2D-feature <-> 3D-world mapping, the
// ground heightfield, and the sun/day cycle. Pure: no Phaser, no DOM, so the
// physics properties are unit-testable.
//
// updates.json features keep their legacy (x, y) screen coordinates
// (x: 0..480, y: 140..270, horizon at y=140). The world is y-up, metres:
// the camera sits at +z looking toward -z, so larger legacy y (nearer the
// viewer) maps to larger z. Heights are real: everything in the meadow
// stands on y = 0 exactly, hills rise only outside the meadow.

export const VIEW_W = 540; // World3D render texture (logical pixels)
export const VIEW_H = 270;
export const DISPLAY_W = VIEW_W * 2; // supersampled canvas
export const DISPLAY_H = VIEW_H * 2;

// legacy -> world
export const X_SCALE = 0.07; // world units per legacy pixel (x)
export const Z_SCALE = 0.13; // world units per legacy pixel (y)
export const X_ORIGIN = 240; // legacy x of world x = 0
export const Z_ORIGIN_Y = 140; // legacy y of world z = -9
export const Z_ORIGIN = -9;

export function toWorld(feature) {
  return {
    x: (feature.x - X_ORIGIN) * X_SCALE,
    z: Z_ORIGIN + (feature.y - Z_ORIGIN_Y) * Z_SCALE,
  };
}

export function fromWorld(wx, wz) {
  return {
    x: wx / X_SCALE + X_ORIGIN,
    y: (wz - Z_ORIGIN) / Z_SCALE + Z_ORIGIN_Y,
  };
}

// Terrain extent and heightfield. The meadow (|x| < 17, |z| < 10.5) is
// perfectly flat at y = 0; beyond it the ground rises smoothly to 3.6
// units at the edges with gentle undulation. Every feature in updates.json
// lands inside the flat meadow, so features never float or sink.
export const TERRAIN_W = 64;
export const TERRAIN_D = 44;
export const TERRAIN_H = 3.6;

function smoothstep(a, b, v) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function groundHeight(x, z) {
  const rise = Math.max(
    smoothstep(17, 30, Math.abs(x)),
    smoothstep(10.5, 22, Math.abs(z)),
  );
  if (rise <= 0) return 0;
  const h = TERRAIN_H * Math.pow(rise, 1.3);
  return h + 0.45 * Math.sin(x * 0.35) * Math.cos(z * 0.3) * rise;
}

// Heightfield rows for World3D.addTerrain: first row is the far side
// (lowest z), each row runs along +x. Sampled from groundHeight so the
// rendered terrain and the analytic height agree.
export function terrainHeights(segments = 64) {
  const n = segments + 1;
  const rows = [];
  for (let j = 0; j < n; j++) {
    const z = -TERRAIN_D / 2 + (j / segments) * TERRAIN_D;
    const row = [];
    for (let i = 0; i < n; i++) {
      const x = -TERRAIN_W / 2 + (i / segments) * TERRAIN_W;
      row.push(Math.min(1, Math.max(0, groundHeight(x, z) / TERRAIN_H)));
    }
    rows.push(row);
  }
  return rows;
}

// --- Sun & day cycle (period 125 s, one owner of the cycle) ---

export const DAY_PERIOD = 125;

export function dayCycle(t) {
  return ((t / DAY_PERIOD) % 1 + 1) % 1; // 0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset
}

export function elevation(t) {
  return Math.sin((dayCycle(t) - 0.25) * Math.PI * 2); // -1 midnight, 0 at horizon, 1 at noon
}

// 0 at noon, 0.5 at the horizon, 1 at midnight.
export function nightFactor(t) {
  return 0.5 - 0.5 * elevation(t);
}

// Sun on a physical arc: east (-x) at dawn, overhead-ish at noon, west (+x)
// at dusk, always in front of the camera (negative z) at distance ~34.
export function sunPosition(t) {
  const cycle = dayCycle(t);
  const el = elevation(t);
  return {
    x: (cycle * 2 - 1) * 26,
    y: 2 + el * 12,
    z: -34,
  };
}

// Direction the directional light shines (from the sun toward the origin).
export function sunDirection(t) {
  const s = sunPosition(t);
  const d = Math.hypot(-s.x, -s.y, -s.z);
  return { x: -s.x / d, y: -s.y / d, z: -s.z / d };
}

export function sunIntensity(t) {
  return Math.min(1.35, Math.max(0, elevation(t) * 1.35));
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r, g, b) {
  return (r << 16) | (g << 8) | b;
}

export function lerpHex(a, b, f) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const n = rgbToHex(
    Math.round(ca[0] + (cb[0] - ca[0]) * f),
    Math.round(ca[1] + (cb[1] - ca[1]) * f),
    Math.round(ca[2] + (cb[2] - ca[2]) * f),
  );
  return `#${n.toString(16).padStart(6, '0')}`;
}

function hexNum(hex) {
  return parseInt(hex.slice(1), 16);
}

export function sunColor(t) {
  const el = Math.max(0, elevation(t));
  return hexNum(el < 0.3 ? lerpHex('#ff8a3c', '#ffd98a', el / 0.3) : lerpHex('#ffd98a', '#fff6e0', (el - 0.3) / 0.7));
}

export function skyColor(t) {
  return hexNum(lerpHex('#14142e', '#7ec8ee', Math.max(0, elevation(t))));
}

export function ambientColor(t) {
  return hexNum(lerpHex('#232c46', '#9fb6cc', Math.max(0, elevation(t))));
}
