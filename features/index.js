// The feature registry — the single source of truth for the feature-type list.
// Each builder adds geometry once and may return an animation function of time.

import * as house from './house.js';
import * as tree from './tree.js';
import * as tree2 from './tree2.js';
import * as rock from './rock.js';
import * as sign from './sign.js';
import * as well from './well.js';
import * as garden from './garden.js';
import * as fountain from './fountain.js';
import * as lamp from './lamp.js';
import * as npc from './npc.js';
import * as bird from './bird.js';
import * as cloud from './cloud.js';
import * as flower from './flower.js';
import * as pond from './pond.js';
import * as duck from './duck.js';
import * as butterfly from './butterfly.js';
import * as mushroom from './mushroom.js';
import * as bush from './bush.js';
import * as cat from './cat.js';
import * as flag from './flag.js';
import * as sunflower from './sunflower.js';
import * as snail from './snail.js';
import * as fence from './fence.js';
import * as bench from './bench.js';
import * as lantern from './lantern.js';
import { mapPoint } from '../constants.js';

const FEATURES = {
  house,
  tree,
  tree2,
  rock,
  sign,
  well,
  garden,
  fountain,
  lamp,
  npc,
  bird,
  cloud,
  flower,
  pond,
  duck,
  butterfly,
  mushroom,
  bush,
  cat,
  flag,
  sunflower,
  snail,
  fence,
  bench,
  lantern,
};

export function featureTypes() {
  return Object.keys(FEATURES);
}

export function createModel(world, feature) {
  if (!Object.hasOwn(FEATURES, feature.type)) return null;
  const entry = FEATURES[feature.type];
  const { x, z } = mapPoint(feature.x, feature.y);
  const start = world.meshes.length;
  const firstLight = world.lights.length;
  const root = world.addContainer(x, 0, z);
  root.data = feature;
  const animate = entry.build(root, feature);
  const parts = world.meshes.slice(start).filter(m => m.geometry && m.name !== 'transient');
  // Exclude the transient smoke plume and wake from the camera target.
  function bounds() {
    const result = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity };
    const b = {};
    for (const part of parts) {
      part.getBounds(b, false);
      result.minX = Math.min(result.minX, b.minX);
      result.minY = Math.min(result.minY, b.minY);
      result.minZ = Math.min(result.minZ, b.minZ);
      result.maxX = Math.max(result.maxX, b.maxX);
      result.maxY = Math.max(result.maxY, b.maxY);
      result.maxZ = Math.max(result.maxZ, b.maxZ);
    }
    return result;
  }
  // Follow the body, not the changing span of wings or a swinging limb.
  function cameraBounds() {
    if (!root.tracking) return bounds();
    const { pivot, radius, height, lift } = root.tracking;
    const { x, y, z } = pivot.getWorldPosition();
    return {
      minX: x - radius, maxX: x + radius,
      minY: y + lift - height, maxY: y + lift + height,
      minZ: z - radius, maxZ: z + radius,
    };
  }
  return { root, animate, parts, bounds, cameraBounds, lights: world.lights.slice(firstLight), x: feature.x, y: feature.y };
}
