// world-scene.js — the Phaser scene that renders the Pixer world.
//
// This is the only file that talks to Phaser. Owns the sky/sun Graphics, the
// grass Graphics, the night-tint Graphics, the features layers, the two baked
// Image textures (hills/meadow and path), and the pointer handling (plant /
// inspect). The drawing itself lives in world.js and the feature files,
// exactly as the canvas world used it.
//
// Features: sky-borne (bird, cloud) share one graphics object — depth 5,
// never scaled. Ground features each get their own Graphics object whose
// Phaser transform applies the feet-anchored depth scale (origin = feet,
// scale = depthScale(feetY)) so art, spots and bounds all track exactly.

import Phaser from './node_modules/phaser/dist/phaser.esm.js';
import { time } from './time.js';
import { worldState } from './world-state.js';
import { makeGraphicsCtx } from './graphics-ctx.js';
import { CONTENT_OFFSET_X, DEVICE_SCALE } from './constants.js';
import {
  bakeStaticBase,
  bakeStaticPath,
  drawSkyLayer,
  drawGrassLayer,
  drawFeatures,
  drawWorldNight,
  drawPerspectiveGrid,
} from './world.js';

export class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  create() {
    // Bake the two static layers once — reused on any scene restart.
    if (!this.textures.exists('world-base')) {
      this.textures.addCanvas('world-base', bakeStaticBase());
    }
    if (!this.textures.exists('world-path')) {
      this.textures.addCanvas('world-path', bakeStaticPath());
    }

    this.sky = this.add.graphics().setDepth(0);
    this.baseImage = this.add.image(0, 0, 'world-base').setOrigin(0).setDepth(1);
    this.grass = this.add.graphics().setDepth(2);
    this.pathImage = this.add.image(0, 0, 'world-path').setOrigin(0).setDepth(3);
    this.night = this.add.graphics().setDepth(4);
    // Debug perspective grid — above the ground, below the features.
    this.grid = this.add.graphics().setDepth(9);
    // Sky-borne features — shared object, drawn behind the ground layer.
    this.skyFeatures = this.add.graphics().setDepth(5).setPosition(CONTENT_OFFSET_X * DEVICE_SCALE, 0);
    // Ground features — pool of per-feature Graphics objects (keyed by the
    // feature's index in worldState.features, reconciled every frame).
    this.groundLayers = new Map();

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer) => {
      if (worldState.onPointerDown) worldState.onPointerDown(pointer.x / DEVICE_SCALE - CONTENT_OFFSET_X, pointer.y / DEVICE_SCALE);
    });
  }

  // The factory world.js's drawFeatures calls before each feature is drawn.
  // For sky-borne features: the shared object (never scaled). For ground
  // features: a per-feature Graphics with the feet-anchored transform.
  prepare(feature, index, bounds, feet, scale) {
    if (feet === null) {
      return makeGraphicsCtx(this.skyFeatures, { scale: DEVICE_SCALE });
    }
    const { feetX, feetY, depthOffset = 0 } = feet;
    let graphics = this.groundLayers.get(index);
    if (!graphics) {
      graphics = this.add.graphics();
      this.groundLayers.set(index, graphics);
    }
    // Feet-anchored scale: drawing content coords (0-480), origin implicitly
    // at (feetX, feetY) via setPosition. Renders the feature at scale s with
    // its feet point fixed at (feetX + CONTENT_OFFSET_X, feetY).
    // Snap scale and position to integer device pixels so edges stay crisp
    // (fractional transforms blend fillRect edges in WebGL).
    const qScale = Math.round(scale * 20) / 20;
    graphics
      .clear()
      .setScale(qScale)
      .setPosition(
        Math.round(DEVICE_SCALE * (CONTENT_OFFSET_X + feetX - feetX * qScale)),
        Math.round(DEVICE_SCALE * (feetY - feetY * qScale)),
      )
      // nearer features (larger feet Y) render on top.
      .setDepth(10 + Math.round(feetY) + depthOffset);
    return makeGraphicsCtx(graphics, { scale: DEVICE_SCALE });
  }

  update() {
    const t = time.getTime(performance.now());

    this.sky.clear();
    drawSkyLayer(makeGraphicsCtx(this.sky, { scale: DEVICE_SCALE }), t);

    this.grass.clear();
    drawGrassLayer(makeGraphicsCtx(this.grass, { scale: DEVICE_SCALE }), t);

    this.night.clear();
    drawWorldNight(makeGraphicsCtx(this.night, { scale: DEVICE_SCALE }), t);

    this.grid.clear();
    if (worldState.perspectiveGrid) {
      drawPerspectiveGrid(makeGraphicsCtx(this.grid, { scale: DEVICE_SCALE }));
    }

    this.skyFeatures.clear();

    const features = worldState.features;
    drawFeatures((feature, index, bounds, feet, scale) => this.prepare(feature, index, bounds, feet, scale), features, t);

    // Dispose ground layers for features that no longer exist.
    for (const [index, graphics] of [...this.groundLayers]) {
      if (index >= features.length) {
        graphics.destroy();
        this.groundLayers.delete(index);
      }
    }
  }
}
