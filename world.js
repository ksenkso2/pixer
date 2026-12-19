import { TAU, clamp } from './constants.js';
import { buildValley } from './landscape.js';
import { box, mix, random } from './features/shared.js';

function texture(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return scene.textures.get(key);
  const tex = scene.textures.createCanvas(key, w, h);
  draw(tex.context);
  tex.refresh();
  return tex;
}

function materials(scene) {
  texture(scene, 'meadow', 768, 768, () => {});
  const rand = random(93);
  for (const [key, w, h, grain] of [['bark', 5, 14, 0.21], ['shingles', 6, 4, 0.12], ['brick', 9, 3, 0.22], ['leaves', 4, 8, 0.21], ['plaster', 40, 26, 0.08]]) {
    texture(scene, key, w, h, (ctx) => {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < w * h * 0.55; i++) {
        ctx.fillStyle = 'rgba(32,16,42,' + rand() * grain + ')';
        ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 1, key === 'bark' ? 5 : 1);
      }
    });
  }
}

export function daylight(t) {
  const phase = TAU * (t / 480 + 0.137);
  const elevation = Math.sin(phase);
  return { phase, elevation, day: clamp((elevation + 0.13) * 2.15), warmth: clamp(1 - Math.abs(elevation) * 2) };
}

function atmosphere(scene, world) {
  const tex = texture(scene, 'sky', 1024, 512, () => {});
  world.setSky('sky');
  const ctx = tex.context;
  let previous;
  return (t) => {
    const { day, phase, elevation, warmth } = daylight(t);
    const haze = mix(mix(0x445484, 0xd3f6f7, day), 0xff9770, warmth * 0.81);
    const sky = mix(mix(0x121836, 0x338be3, day), 0xb16c99, warmth * 0.7);
    world.setFog(haze, 22, 113);
    world.setAmbientColor(mix(0x465483, 0x8596ad, day));
    world.setDirectionalLight(-Math.cos(phase), -Math.max(0.075, elevation), -0.54, mix(0xffedb6, 0xff9a52, warmth), 0.74 * clamp(elevation * 4));
    if (previous !== haze + sky) {
      previous = haze + sky;
      for (let i = 0; i < 512; i++) {
        const c = mix(sky, haze, clamp((i - 189) / 67) ** 1.24);
        ctx.fillStyle = '#' + c.toString(16).padStart(6, '0');
        ctx.fillRect(0, i, 1024, 1);
      }
      if (day < 1) {
        const rand = random(22);
        ctx.fillStyle = 'rgba(255,244,204,' + (1 - day) + ')';
        for (let i = 0; i < 840; i++) ctx.fillRect(Math.floor(rand() * 1024), Math.floor(rand() * 248), 1, 1);
      }
      tex.refresh();
    }
    return day;
  };
}

export function buildWorld(scene, world) {
  materials(scene);
  const sky = atmosphere(scene, world);
  const valley = buildValley(world);
  world.setShadows(32, 1024, 0.94);
  world.shadowTarget = { x: 0, y: 1, z: 0 };
  return (t) => {
    const day = sky(t);
    valley(t, day);
    return day;
  };
}

// A one-metre grid shares the terrain transform and the perspective camera.
export function buildGrid(world) {
  const grid = world.addContainer(0, 0.024, 0);
  for (let i = -15; i <= 15; i++) {
    const color = i === 0 ? 0xff794d : 0xe7fff7;
    box(grid, color, 0, 0, i, 30, 0.008, 0.039).setCastShadow(false).setLighting(false);
    box(grid, color, i, 0, 0, 0.039, 0.008, 30).setCastShadow(false).setLighting(false);
  }
  return grid;
}
