// The feature registry — the single source of truth for the feature-type list.
// Every feature type exports { size, draw, bounds? }; the registry dispatches
// on it. No other file may contain a feature-type list.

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

export function drawFeature(ctx, feature, t) {
  const entry = FEATURES[feature.type];
  if (!entry) {
    console.warn('unknown feature type:', feature.type);
    return;
  }
  return entry.draw(ctx, feature, t);
}

export function featureBounds(feature, t) {
  const entry = FEATURES[feature.type];
  if (!entry) {
    console.warn('unknown feature type:', feature.type);
    return { x: feature.x, y: feature.y, w: 24, h: 24 };
  }
  if (typeof entry.bounds === 'function') return entry.bounds(feature, t);
  const { w, h } = entry.size;
  return { x: feature.x, y: feature.y, w, h };
}
