import { SPRITES, spriteSize, drawSprite } from './sprites.js';

// World-space bounding box of each feature type (in pixels, at scale 1).
export const FEATURE_SIZE = {
  house: { w: 38, h: 38 },
  tree: { w: 32, h: 30 },
  tree2: { w: 36, h: 24 },
  rock: { w: 24, h: 12 },
  sign: { w: 28, h: 20 },
  well: { w: 44, h: 32 },
  garden: { w: 48, h: 16 },
  fountain: { w: 44, h: 26 },
  lamp: { w: 16, h: 30 },
  npc: { w: 18, h: 26 },
  bird: { w: 16, h: 10 },
  cloud: { w: 42, h: 18 },
  flower: { w: 10, h: 14 },
  pond: { w: 48, h: 16 },
  duck: { w: 14, h: 7 },
  butterfly: { w: 12, h: 5 },
  mushroom: { w: 12, h: 10 },
  bush: { w: 24, h: 14 },
  cat: { w: 20, h: 18 },
  flag: { w: 16, h: 28 },
  sunflower: { w: 12, h: 24 },
  snail: { w: 18, h: 10 },
  fence: { w: 32, h: 14 },
  bench: { w: 28, h: 16 },
  lantern: { w: 14, h: 22 },
};

// Actual world-space bounding box of a feature at time t.
// Static features return their base position; moving features return the
// position they are drawn at.
export function featureBounds(feature, t) {
  const { x, y } = feature;
  switch (feature.type) {
    case 'house': return { x, y, w: 38, h: 38 };
    case 'tree': return { x, y, w: 32, h: 30 };
    case 'tree2': return { x, y, w: 36, h: 24 };
    case 'rock': return { x, y, w: 24, h: 12 };
    case 'sign': return { x, y, w: 28, h: 20 };
    case 'well': return { x, y, w: 44, h: 32 };
    case 'garden': return { x, y, w: 48, h: 16 };
    case 'fountain': return { x, y, w: 44, h: 26 };
    case 'lamp': return { x, y, w: 16, h: 30 };
    case 'npc': {
      const bob = Math.sin(t * 3 + x) * 1.5;
      return { x, y: Math.round(y + bob), w: 18, h: 26 };
    }
    case 'bird': {
      const span = 480 + 60;
      const progress = ((t * 30 + x * 7) % span) - 30;
      const by = y + Math.sin(t * 2) * 4;
      return { x: Math.round(progress), y: Math.round(by), w: 16, h: 10 };
    }
    case 'cloud': {
      const span = 480 + 80;
      const progress = ((t * 8 + x * 3) % span) - 40;
      const cy = y + Math.sin(t * 0.7 + x) * 2;
      return { x: Math.round(progress), y: Math.round(cy), w: 42, h: 18 };
    }
    case 'flower': return { x, y, w: 10, h: 14 };
    case 'pond': return { x, y, w: 48, h: 16 };
    case 'duck': {
      const progress = Math.sin(t * 0.8) * 15;
      const dx = Math.round(x + 17 + progress);
      const dy = Math.round(y + 8 + Math.sin(t * 2) * 1);
      // head can extend past the body on either side
      const facing = Math.cos(t * 0.8) >= 0 ? 1 : -1;
      const headLeft = facing > 0 ? dx : dx - 6;
      return { x: headLeft, y: dy - 2, w: 16, h: 7 };
    }
    case 'butterfly': {
      const bx = Math.round(x + Math.sin(t * 1.5) * 20);
      const by = Math.round(y + Math.cos(t * 2.3) * 10);
      return { x: bx, y: by, w: 12, h: 5 };
    }
    case 'mushroom': return { x, y, w: 12, h: 10 };
    case 'bush': return { x, y, w: 24, h: 14 };
    case 'cat': {
      const tail = Math.round(Math.sin(t * 2) * 3);
      return { x, y, w: 20, h: 18 };
    }
    case 'flag': return { x, y, w: 16, h: 28 };
    case 'sunflower': return { x, y, w: 12, h: 24 };
    case 'snail': {
      const cycle = (t * 5 + x * 3) % 120;
      const progress = cycle < 60 ? cycle - 30 : 90 - cycle;
      const sx = Math.round(x + progress);
      return { x: sx, y, w: 18, h: 10 };
    }
    case 'fence': return { x, y, w: 32, h: 14 };
    case 'bench': return { x, y, w: 28, h: 16 };
    case 'lantern': return { x, y, w: 14, h: 22 };
    default: return { x, y, w: 24, h: 24 };
  }
}

export function drawFeature(ctx, feature, t) {
  switch (feature.type) {
    case 'house': return drawHouse(ctx, feature);
    case 'tree': return drawTree(ctx, feature, 'tree');
    case 'tree2': return drawTree(ctx, feature, 'tree2');
    case 'rock': return drawRock(ctx, feature);
    case 'sign': return drawSign(ctx, feature);
    case 'well': return drawWell(ctx, feature);
    case 'garden': return drawGarden(ctx, feature, t);
    case 'fountain': return drawFountain(ctx, feature, t);
    case 'lamp': return drawLamp(ctx, feature, t);
    case 'npc': return drawNpc(ctx, feature, t);
    case 'bird': return drawBird(ctx, feature, t);
    case 'cloud': return drawCloud(ctx, feature, t);
    case 'flower': return drawFlower(ctx, feature, t);
    case 'pond': return drawPond(ctx, feature, t);
    case 'duck': return drawDuck(ctx, feature, t);
    case 'butterfly': return drawButterfly(ctx, feature, t);
    case 'mushroom': return drawMushroom(ctx, feature, t);
    case 'bush': return drawBush(ctx, feature, t);
    case 'cat': return drawCat(ctx, feature, t);
    case 'flag': return drawFlag(ctx, feature, t);
    case 'sunflower': return drawSunflower(ctx, feature, t);
    case 'snail': return drawSnail(ctx, feature, t);
    case 'fence': return drawFence(ctx, feature, t);
    case 'bench': return drawBench(ctx, feature, t);
    case 'lantern': return drawLantern(ctx, feature, t);
    default:
      console.warn('unknown feature type:', feature.type);
  }
}

function drawTree(ctx, feature, spriteName) {
  const sprite = SPRITES[spriteName];
  if (!sprite) return;
  const { w, h } = spriteSize(sprite);
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // speckles — darker and lighter spots in the foliage only, not the trunk
  // foliage is in the top ~70% of the sprite (rows 0-10 of 15 for tree, 0-8 of 12 for tree2)
  const foliageRows = spriteName === 'tree' ? 11 : 9;
  for (let i = 0; i < 14; i++) {
    const sx = feature.x + 2 + (i * 5) % (w * 2 - 4);
    const sy = feature.y + 2 + (i * 3) % (foliageRows * 2 - 4);
    const n = Math.sin(sx * 12.9898 + sy * 78.233) * 43758.5453;
    const frac = n - Math.floor(n);
    if (frac > 0.5) {
      ctx.fillStyle = '#2c5c2a';
      ctx.fillRect(sx, sy, 2, 1);
    } else {
      ctx.fillStyle = '#5aa843';
      ctx.fillRect(sx, sy, 2, 1);
    }
  }
  return { w: w * 2, h: h * 2 };
}

function drawRock(ctx, feature) {
  const sprite = SPRITES.rock;
  if (!sprite) return;
  const { w, h } = spriteSize(sprite);
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // speckles — darker and lighter spots in the rock
  for (let i = 0; i < 10; i++) {
    const sx = feature.x + 2 + (i * 4) % (w * 2 - 4);
    const sy = feature.y + 2 + (i * 3) % (h * 2 - 4);
    const n = Math.sin(sx * 12.9898 + sy * 78.233) * 43758.5453;
    const frac = n - Math.floor(n);
    if (frac > 0.5) {
      ctx.fillStyle = '#6e6e6e';
      ctx.fillRect(sx, sy, 2, 1);
    } else {
      ctx.fillStyle = '#a8a8a8';
      ctx.fillRect(sx, sy, 2, 1);
    }
  }
  return { w: w * 2, h: h * 2 };
}

function drawSign(ctx, feature) {
  const sprite = SPRITES.sign;
  if (!sprite) return;
  const { w, h } = spriteSize(sprite);
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // speckles — darker and lighter spots in the wood
  for (let i = 0; i < 8; i++) {
    const sx = feature.x + 2 + (i * 4) % (w * 2 - 4);
    const sy = feature.y + 2 + (i * 3) % (h * 2 - 4);
    const n = Math.sin(sx * 12.9898 + sy * 78.233) * 43758.5453;
    const frac = n - Math.floor(n);
    if (frac > 0.5) {
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(sx, sy, 2, 1);
    } else {
      ctx.fillStyle = '#9a6a4a';
      ctx.fillRect(sx, sy, 2, 1);
    }
  }
  return { w: w * 2, h: h * 2 };
}

function drawSpriteFeature(ctx, feature, spriteName, scale) {
  const sprite = SPRITES[spriteName];
  if (!sprite) return;
  const { w, h } = spriteSize(sprite);
  drawSprite(ctx, sprite, feature.x, feature.y, scale);
  return { w: w * scale, h: h * scale };
}

function drawHouse(ctx, feature) {
  const sprite = SPRITES.house;
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // wall speckles — subtle texture on the walls, not on the door or windows
  for (let i = 0; i < 12; i++) {
    const sx = feature.x + 4 + (i * 5) % 30;
    const sy = feature.y + 20 + (i * 3) % 14;
    // skip speckles on the door (columns 8-10, rows 14-18)
    const col = Math.floor((sx - feature.x) / 2);
    const row = Math.floor((sy - feature.y) / 2);
    if (col >= 8 && col <= 10 && row >= 14) continue;
    // skip speckles on the windows (columns 4-5 and 12-13, rows 9-10)
    if ((col >= 4 && col <= 5) || (col >= 12 && col <= 13)) {
      if (row >= 9 && row <= 10) continue;
    }
    const n = Math.sin(sx * 12.9898 + sy * 78.233) * 43758.5453;
    const frac = n - Math.floor(n);
    if (frac > 0.5) {
      ctx.fillStyle = '#e8d0a8';
      ctx.fillRect(sx, sy, 2, 1);
    } else {
      ctx.fillStyle = '#d8c090';
      ctx.fillRect(sx, sy, 2, 1);
    }
  }
}

function drawWell(ctx, feature) {
  const sprite = SPRITES.well;
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // stone base speckles — darker and lighter spots in the stone
  for (let i = 0; i < 16; i++) {
    const sx = feature.x + 2 + (i * 5) % 40;
    const sy = feature.y + 24 + (i * 3) % 8;
    const n = Math.sin(sx * 12.9898 + sy * 78.233) * 43758.5453;
    const frac = n - Math.floor(n);
    if (frac > 0.5) {
      ctx.fillStyle = '#8a8278';
      ctx.fillRect(sx, sy, 2, 1);
    } else {
      ctx.fillStyle = '#c8c0b4';
      ctx.fillRect(sx, sy, 2, 1);
    }
  }
}

function drawGarden(ctx, feature, t) {
  const sprite = SPRITES.garden;
  drawSprite(ctx, sprite, feature.x, feature.y, 2);
  // dirt speckles — darker and lighter spots in the dirt
  for (let i = 0; i < 20; i++) {
    const sx = feature.x + 2 + (i * 7) % 44;
    const sy = feature.y + 2 + (i * 5) % 12;
    const n = Math.sin(sx * 12.9898 + sy * 78.233) * 43758.5453;
    const frac = n - Math.floor(n);
    if (frac > 0.5) {
      ctx.fillStyle = '#54331f';
      ctx.fillRect(sx, sy, 2, 1);
    } else {
      ctx.fillStyle = '#7a4a2e';
      ctx.fillRect(sx, sy, 2, 1);
    }
  }
  // sprouts sway — little plants with leaves, not crosses
  const sway = Math.round(Math.sin(t * 2 + feature.x) * 1.5);
  ctx.fillStyle = '#5aa843';
  for (let i = 0; i < 4; i++) {
    const sx = feature.x + 6 + i * 10 + sway;
    const sy = feature.y + 2;
    // stem
    ctx.fillRect(sx, sy, 2, 5);
    // leaves — angled, not symmetric crosses
    ctx.fillRect(sx - 2, sy + 2, 2, 2);
    ctx.fillRect(sx + 2, sy + 1, 2, 2);
    // leaf tip
    ctx.fillRect(sx, sy - 1, 2, 2);
  }
}

function drawFountain(ctx, feature, t) {
  const { x, y } = feature;
  // basin — stepped rim
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(x, y + 10, 44, 2);
  ctx.fillStyle = '#b8b0a4';
  ctx.fillRect(x + 1, y + 12, 42, 6);
  // basin edge — darker border
  ctx.fillStyle = '#8a8278';
  ctx.fillRect(x, y + 18, 44, 2);
  // basin speckles — stone texture
  for (let i = 0; i < 10; i++) {
    const sx = x + 2 + (i * 5) % 40;
    const sy = y + 12 + (i * 3) % 6;
    const n = Math.sin(sx * 12.9898 + sy * 78.233) * 43758.5453;
    const frac = n - Math.floor(n);
    if (frac > 0.5) {
      ctx.fillStyle = '#a09888';
      ctx.fillRect(sx, sy, 2, 1);
    } else {
      ctx.fillStyle = '#d0c8bc';
      ctx.fillRect(sx, sy, 2, 1);
    }
  }
  // spout — stepped
  ctx.fillStyle = '#b8b0a4';
  ctx.fillRect(x + 20, y + 2, 4, 8);
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(x + 19, y, 6, 2);
  // spout speckles
  ctx.fillStyle = '#a09888';
  ctx.fillRect(x + 21, y + 4, 2, 1);
  ctx.fillRect(x + 22, y + 7, 2, 1);
  // water — particles fall from the spout and spread out
  ctx.fillStyle = '#6ec1e4';
  for (let i = 0; i < 8; i++) {
    const phase = (t * 3 + i * 0.7) % 1;
    const spread = (i - 3.5) * 4;
    const fallX = x + 22 + spread * phase;
    const fallY = y - 6 + phase * 16;
    if (phase < 0.85) {
      ctx.fillRect(Math.round(fallX), Math.round(fallY), 2, 2);
    }
  }
  // water in basin — stepped with color variation
  ctx.fillStyle = '#6ec1e4';
  ctx.fillRect(x + 2, y + 11, 40, 3);
  ctx.fillStyle = '#4aa8d8';
  ctx.fillRect(x + 4, y + 14, 36, 2);
  // water ripple — animated shimmer
  const shimmer = Math.round(Math.sin(t * 4) * 2);
  ctx.fillStyle = '#a8dff0';
  ctx.fillRect(x + 8 + shimmer, y + 11, 6, 1);
  ctx.fillRect(x + 26 - shimmer, y + 12, 5, 1);
}

function drawLamp(ctx, feature, t) {
  const { x, y } = feature;
  // post — with texture
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 6, y + 8, 3, 22);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 6, y + 10, 1, 18);
  // head — with texture
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 3, y + 2, 9, 6);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 3, y + 2, 9, 1);
  // light
  const glow = 0.6 + Math.sin(t * 3) * 0.25;
  ctx.fillStyle = `rgba(255, 224, 138, ${glow})`;
  ctx.fillRect(x + 4, y + 3, 7, 4);
  // light detail — inner bright spot
  ctx.fillStyle = `rgba(255, 240, 180, ${glow * 0.8})`;
  ctx.fillRect(x + 5, y + 4, 5, 2);
  // glow halo — stepped, crisp
  ctx.fillStyle = `rgba(255, 224, 138, ${0.15 * glow})`;
  ctx.fillRect(x - 7, y - 9, 28, 28);
  ctx.fillStyle = `rgba(255, 224, 138, ${0.3 * glow})`;
  ctx.fillRect(x - 3, y - 5, 20, 20);
  ctx.fillStyle = `rgba(255, 224, 138, ${0.5 * glow})`;
  ctx.fillRect(x, y - 2, 14, 14);
}

function drawNpc(ctx, feature, t) {
  const { x, y } = feature;
  const bob = Math.sin(t * 3 + feature.x) * 1.5;
  const by = Math.round(y + bob);
  // body — with texture
  ctx.fillStyle = feature.color || '#e8792e';
  ctx.fillRect(x + 4, by + 8, 10, 10);
  // body stripe — darker line
  ctx.fillStyle = '#c95a1a';
  ctx.fillRect(x + 4, by + 12, 10, 1);
  // head
  ctx.fillStyle = '#f2c9a0';
  ctx.fillRect(x + 5, by, 8, 8);
  // hair — darker cap
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + 5, by, 8, 2);
  // eyes
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x + 7, by + 3, 1, 2);
  ctx.fillRect(x + 10, by + 3, 1, 2);
  // mouth
  ctx.fillRect(x + 8, by + 6, 2, 1);
  // legs
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x + 5, by + 18, 3, 6);
  ctx.fillRect(x + 10, by + 18, 3, 6);
  // shoes
  ctx.fillStyle = '#1a1410';
  ctx.fillRect(x + 5, by + 23, 3, 1);
  ctx.fillRect(x + 10, by + 23, 3, 1);
}

function drawBird(ctx, feature, t) {
  const { x, y } = feature;
  // bird flies across the sky, looping
  const span = 480 + 60;
  const progress = ((t * 30 + feature.x * 7) % span) - 30;
  const bx = Math.round(progress);
  const by = Math.round(y + Math.sin(t * 2) * 4);
  const flap = Math.sin(t * 12) > 0 ? 1 : 0;
  ctx.fillStyle = '#2b2118';
  // body — with texture
  ctx.fillRect(bx + 2, by + 2, 6, 3);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(bx + 3, by + 3, 4, 1);
  // head
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(bx + 7, by + 1, 2, 2);
  // beak
  ctx.fillStyle = '#e8792e';
  ctx.fillRect(bx + 9, by + 2, 1, 1);
  // wings
  if (flap) {
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(bx, by, 3, 3);
    ctx.fillRect(bx + 6, by, 3, 3);
  } else {
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(bx, by + 4, 3, 2);
    ctx.fillRect(bx + 6, by + 4, 3, 2);
  }
}

function drawCloud(ctx, feature, t) {
  const { x, y } = feature;
  // cloud drifts slowly, looping
  const span = 480 + 80;
  const progress = ((t * 8 + feature.x * 3) % span) - 40;
  const cx = Math.round(progress);
  const cy = Math.round(y + Math.sin(t * 0.7 + feature.x) * 2);
  // cloud — with subtle shading
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillRect(cx + 4, cy + 6, 34, 8);
  ctx.fillRect(cx + 8, cy + 2, 20, 6);
  ctx.fillRect(cx + 12, cy, 12, 4);
  ctx.fillRect(cx + 6, cy + 4, 8, 4);
  ctx.fillRect(cx + 26, cy + 4, 8, 4);
  // cloud shading — darker bottom edge
  ctx.fillStyle = 'rgba(220, 220, 230, 0.6)';
  ctx.fillRect(cx + 4, cy + 12, 34, 2);
  ctx.fillRect(cx + 8, cy + 6, 20, 1);
}

function drawFlower(ctx, feature, t) {
  const { x, y } = feature;
  const sway = Math.round(Math.sin(t * 2 + feature.x) * 1.5);
  // stem — with texture
  ctx.fillStyle = '#3e7c3a';
  ctx.fillRect(x + 4, y + 6, 2, 8);
  ctx.fillStyle = '#2c5c2a';
  ctx.fillRect(x + 4, y + 10, 1, 4);
  // leaves
  ctx.fillStyle = '#3e7c3a';
  ctx.fillRect(x + 1, y + 10, 3, 2);
  ctx.fillRect(x + 7, y + 10, 3, 2);
  // leaf highlights
  ctx.fillStyle = '#5aa843';
  ctx.fillRect(x + 1, y + 10, 2, 1);
  ctx.fillRect(x + 7, y + 10, 2, 1);
  // petals — with texture
  ctx.fillStyle = feature.color || '#ff7eb6';
  ctx.fillRect(x + 2 + sway, y, 6, 5);
  // petal highlight
  ctx.fillStyle = '#ffb8d0';
  ctx.fillRect(x + 2 + sway, y, 6, 1);
  // center
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x + 4 + sway, y + 2, 2, 2);
  // center detail
  ctx.fillStyle = '#e8b84a';
  ctx.fillRect(x + 4 + sway, y + 3, 1, 1);
}

function drawPond(ctx, feature, t) {
  const { x, y } = feature;
  // stepped water basin — darker rim, lighter water
  ctx.fillStyle = '#4aa8d8';
  ctx.fillRect(x + 2, y + 2, 44, 12);
  ctx.fillStyle = '#6ec1e4';
  ctx.fillRect(x + 4, y, 40, 4);
  ctx.fillRect(x, y + 4, 48, 10);
  ctx.fillRect(x + 4, y + 14, 40, 2);
  // darker water at bottom — depth
  ctx.fillStyle = '#3a8ec8';
  ctx.fillRect(x + 6, y + 9, 36, 5);
  // ripple — two animated shimmer bands
  const ripple = Math.round(Math.sin(t * 2) * 2);
  const ripple2 = Math.round(Math.sin(t * 2 + 1.5) * 2);
  ctx.fillStyle = '#a8dff0';
  ctx.fillRect(x + 10 + ripple, y + 6, 8, 2);
  ctx.fillRect(x + 28 + ripple2, y + 10, 6, 2);
  // water speckles — subtle texture
  ctx.fillStyle = '#8ed4f0';
  ctx.fillRect(x + 14 + ripple, y + 8, 2, 1);
  ctx.fillRect(x + 34 + ripple2, y + 7, 2, 1);
}

function drawDuck(ctx, feature, t) {
  const { x, y } = feature;
  // swims back and forth within the pond
  const progress = Math.sin(t * 0.8) * 15;
  const dx = Math.round(x + 17 + progress);
  const dy = Math.round(y + 8 + Math.sin(t * 2) * 1);
  // face the direction of movement
  const facing = Math.cos(t * 0.8) >= 0 ? 1 : -1;
  // body — with wing
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(dx, dy, 10, 5);
  // wing — darker stripe on the body
  ctx.fillStyle = '#e8b84a';
  ctx.fillRect(dx + 2, dy + 2, 6, 2);
  // head — on the side the duck is facing
  const headX = facing > 0 ? dx + 8 : dx - 4;
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(headX, dy - 2, 4, 4);
  // beak
  ctx.fillStyle = '#e8792e';
  ctx.fillRect(facing > 0 ? dx + 12 : dx - 6, dy, 2, 2);
  // eye
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(facing > 0 ? dx + 9 : headX + 1, dy - 1, 1, 1);
}

function drawButterfly(ctx, feature, t) {
  const { x, y } = feature;
  // flutters around a point
  const bx = Math.round(x + Math.sin(t * 1.5) * 20);
  const by = Math.round(y + Math.cos(t * 2.3) * 10);
  const flap = Math.sin(t * 15) > 0 ? 1 : 0;
  const color = feature.color || '#ff7eb6';
  // wings — with inner detail
  ctx.fillStyle = color;
  if (flap) {
    ctx.fillRect(bx, by, 4, 3);
    ctx.fillRect(bx + 6, by, 4, 3);
  } else {
    ctx.fillRect(bx, by + 1, 2, 2);
    ctx.fillRect(bx + 8, by + 1, 2, 2);
  }
  // wing spots — darker dots
  ctx.fillStyle = '#c94a7a';
  if (flap) {
    ctx.fillRect(bx + 1, by + 1, 1, 1);
    ctx.fillRect(bx + 7, by + 1, 1, 1);
  }
  // body
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(bx + 4, by, 2, 4);
  // antennae
  ctx.fillRect(bx + 3, by - 2, 1, 2);
  ctx.fillRect(bx + 6, by - 2, 1, 2);
}

function drawMushroom(ctx, feature, t) {
  const { x, y } = feature;
  // stem — with texture
  ctx.fillStyle = '#f2e2c4';
  ctx.fillRect(x + 4, y + 5, 4, 5);
  ctx.fillStyle = '#d8c8a8';
  ctx.fillRect(x + 5, y + 7, 2, 2);
  // cap — stepped
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(x + 2, y + 2, 8, 3);
  ctx.fillRect(x + 3, y, 6, 2);
  // cap highlight — lighter stripe on top
  ctx.fillStyle = '#e8956a';
  ctx.fillRect(x + 3, y, 6, 1);
  // spots — with variation
  ctx.fillStyle = '#f2e2c4';
  ctx.fillRect(x + 4, y + 2, 2, 2);
  ctx.fillRect(x + 7, y + 3, 2, 2);
  // extra spot
  ctx.fillRect(x + 5, y + 1, 1, 1);
}

function drawBush(ctx, feature, t) {
  const { x, y } = feature;
  // stepped bush — dark green base, lighter top
  ctx.fillStyle = '#2c5c2a';
  ctx.fillRect(x, y + 6, 24, 8);
  ctx.fillRect(x + 2, y + 3, 20, 4);
  ctx.fillStyle = '#3e7c3a';
  ctx.fillRect(x + 4, y + 1, 16, 3);
  ctx.fillRect(x + 8, y, 8, 2);
  // small highlights — lighter spots
  ctx.fillStyle = '#5aa843';
  ctx.fillRect(x + 5, y + 2, 3, 2);
  ctx.fillRect(x + 14, y + 2, 3, 2);
  ctx.fillRect(x + 10, y + 1, 2, 1);
  // darker spots — texture
  ctx.fillStyle = '#1e4a1e';
  ctx.fillRect(x + 3, y + 5, 2, 1);
  ctx.fillRect(x + 18, y + 5, 2, 1);
  ctx.fillRect(x + 8, y + 7, 3, 1);
}

function drawCat(ctx, feature, t) {
  const { x, y } = feature;
  // tail swish — animated
  const tail = Math.round(Math.sin(t * 2) * 3);
  // body — sitting, with stripes
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 4, y + 8, 12, 10);
  // stripes — darker lines across the body
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 4, y + 10, 12, 1);
  ctx.fillRect(x + 4, y + 13, 12, 1);
  ctx.fillRect(x + 4, y + 16, 12, 1);
  // head
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 6, y, 8, 8);
  // ears
  ctx.fillRect(x + 6, y - 2, 3, 3);
  ctx.fillRect(x + 11, y - 2, 3, 3);
  // ear inner — lighter
  ctx.fillStyle = '#6a6a7a';
  ctx.fillRect(x + 7, y - 1, 1, 1);
  ctx.fillRect(x + 12, y - 1, 1, 1);
  // eyes
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x + 7, y + 3, 2, 2);
  ctx.fillRect(x + 11, y + 3, 2, 2);
  // nose
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(x + 9, y + 5, 2, 1);
  // tail — animated, with tip
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 16, y + 10 + tail, 3, 8);
  ctx.fillRect(x + 16, y + 16 + tail, 3, 3);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 16, y + 18 + tail, 3, 1);
}

function drawFlag(ctx, feature, t) {
  const { x, y } = feature;
  // pole — with texture
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 7, y, 2, 28);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 7, y + 4, 1, 20);
  // flag — waving horizontally, each column sways with a phase offset
  ctx.fillStyle = feature.color || '#c96f4a';
  for (let col = 0; col < 7; col++) {
    const wave = Math.round(Math.sin(t * 4 - col * 0.7) * 2);
    ctx.fillRect(x + 9 + col, y + 1 + wave, 1, 5);
    ctx.fillRect(x + 9 + col, y + 6 + wave, 1, 3);
  }
  // flag highlight — lighter stripe at the top
  ctx.fillStyle = '#e8956a';
  for (let col = 0; col < 7; col++) {
    const wave = Math.round(Math.sin(t * 4 - col * 0.7) * 2);
    ctx.fillRect(x + 9 + col, y + 1 + wave, 1, 1);
  }
  // base — stepped
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 4, y + 26, 8, 2);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 3, y + 28, 10, 1);
}

function drawSunflower(ctx, feature, t) {
  const { x, y } = feature;
  // stem — with texture
  ctx.fillStyle = '#3e7c3a';
  ctx.fillRect(x + 5, y + 10, 2, 14);
  ctx.fillStyle = '#2c5c2a';
  ctx.fillRect(x + 5, y + 14, 1, 8);
  // leaves
  ctx.fillStyle = '#3e7c3a';
  ctx.fillRect(x + 2, y + 16, 3, 2);
  ctx.fillRect(x + 7, y + 16, 3, 2);
  // leaf highlights
  ctx.fillStyle = '#5aa843';
  ctx.fillRect(x + 2, y + 16, 2, 1);
  ctx.fillRect(x + 7, y + 16, 2, 1);
  // petals — stepped, with variation
  const sway = Math.round(Math.sin(t * 2 + feature.x) * 1.5);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x + 2 + sway, y, 8, 4);
  ctx.fillRect(x + 1 + sway, y + 2, 10, 4);
  ctx.fillRect(x + 2 + sway, y + 6, 8, 2);
  // petal highlight — lighter stripe
  ctx.fillStyle = '#ffe89a';
  ctx.fillRect(x + 2 + sway, y, 8, 1);
  // center — with texture
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x + 4 + sway, y + 2, 4, 4);
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + 5 + sway, y + 3, 2, 2);
}

function drawSnail(ctx, feature, t) {
  const { x, y } = feature;
  // body — crawls back and forth, bouncing at the ends
  const cycle = (t * 5 + x * 3) % 120;
  const progress = cycle < 60 ? cycle - 30 : 90 - cycle;
  const sx = Math.round(x + progress);
  // face the direction of movement
  const facing = cycle < 60 ? 1 : -1;
  // body — with texture
  ctx.fillStyle = '#c9a06a';
  ctx.fillRect(sx, y + 5, 14, 5);
  ctx.fillStyle = '#b88a5a';
  ctx.fillRect(sx + 2, y + 7, 10, 1);
  ctx.fillRect(sx + 4, y + 9, 6, 1);
  // shell — stepped circle with spiral
  ctx.fillStyle = '#c96f4a';
  ctx.fillRect(sx + 2, y, 10, 4);
  ctx.fillRect(sx + 1, y + 2, 12, 4);
  ctx.fillRect(sx + 2, y + 6, 10, 2);
  // spiral — darker stripe curving through the shell
  ctx.fillStyle = '#8a4a3a';
  ctx.fillRect(sx + 5, y + 1, 4, 6);
  ctx.fillRect(sx + 3, y + 3, 2, 2);
  ctx.fillRect(sx + 9, y + 4, 2, 2);
  // shell highlight
  ctx.fillStyle = '#e8956a';
  ctx.fillRect(sx + 3, y + 1, 3, 1);
  // eye stalks — on the side the snail is facing
  ctx.fillStyle = '#c9a06a';
  const stalkX = facing > 0 ? sx + 12 : sx;
  ctx.fillRect(stalkX, y + 2, 2, 4);
  ctx.fillRect(stalkX, y, 2, 2);
  // eye
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(stalkX, y, 1, 1);
}

function drawFence(ctx, feature, t) {
  const { x, y } = feature;
  // posts — stepped, with texture
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x, y, 3, 14);
  ctx.fillRect(x + 14, y, 3, 14);
  ctx.fillRect(x + 29, y, 3, 14);
  // post caps — lighter top
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x, y, 3, 1);
  ctx.fillRect(x + 14, y, 3, 1);
  ctx.fillRect(x + 29, y, 3, 1);
  // rails — with texture
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x, y + 4, 32, 2);
  ctx.fillRect(x, y + 9, 32, 2);
  // rail highlights — lighter stripe on top
  ctx.fillStyle = '#9a6a4a';
  ctx.fillRect(x, y + 4, 32, 1);
  ctx.fillRect(x, y + 9, 32, 1);
  // rail speckles — darker spots
  ctx.fillStyle = '#6a3a22';
  ctx.fillRect(x + 5, y + 5, 2, 1);
  ctx.fillRect(x + 20, y + 5, 2, 1);
  ctx.fillRect(x + 10, y + 10, 2, 1);
  ctx.fillRect(x + 25, y + 10, 2, 1);
}

function drawBench(ctx, feature, t) {
  const { x, y } = feature;
  // back — with texture
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x, y, 28, 3);
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x, y, 28, 1);
  // seat — with texture
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x, y + 6, 28, 3);
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x, y + 6, 28, 1);
  // seat speckles
  ctx.fillStyle = '#6a3a22';
  ctx.fillRect(x + 6, y + 8, 2, 1);
  ctx.fillRect(x + 18, y + 8, 2, 1);
  // legs
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + 3, y + 9, 3, 7);
  ctx.fillRect(x + 22, y + 9, 3, 7);
  // leg caps — darker base
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(x + 3, y + 15, 3, 1);
  ctx.fillRect(x + 22, y + 15, 3, 1);
  // armrests
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(x, y + 3, 2, 6);
  ctx.fillRect(x + 26, y + 3, 2, 6);
  // armrest highlights
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(x, y + 3, 2, 1);
  ctx.fillRect(x + 26, y + 3, 2, 1);
}

function drawLantern(ctx, feature, t) {
  const { x, y } = feature;
  // post — with texture
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 6, y + 8, 3, 14);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 6, y + 10, 1, 10);
  // head — with texture
  ctx.fillStyle = '#4a4a5a';
  ctx.fillRect(x + 3, y + 2, 9, 6);
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x + 3, y + 2, 9, 1);
  // light
  const glow = 0.6 + Math.sin(t * 3) * 0.25;
  ctx.fillStyle = `rgba(255, 224, 138, ${glow})`;
  ctx.fillRect(x + 4, y + 3, 7, 4);
  // light detail — inner bright spot
  ctx.fillStyle = `rgba(255, 240, 180, ${glow * 0.8})`;
  ctx.fillRect(x + 5, y + 4, 5, 2);
  // glow halo — stepped, crisp
  ctx.fillStyle = `rgba(255, 224, 138, ${0.15 * glow})`;
  ctx.fillRect(x - 5, y - 6, 24, 24);
  ctx.fillStyle = `rgba(255, 224, 138, ${0.3 * glow})`;
  ctx.fillRect(x - 2, y - 3, 18, 18);
  ctx.fillStyle = `rgba(255, 224, 138, ${0.5 * glow})`;
  ctx.fillRect(x + 1, y, 12, 12);
}
