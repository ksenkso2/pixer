// world-scene.js — the Phaser scene that renders the Pixer world.
//
// This is the only file that talks to Phaser. Owns the sky/sun Graphics, the
// grass Graphics, the features Graphics, the two baked Image textures
// (hills/meadow and path), and the pointer handling (plant / inspect). The
// drawing itself lives in world.js and the feature files, exactly as the
// canvas world used it.

import Phaser from './node_modules/phaser/dist/phaser.esm.js';
import { time } from './time.js';
import { worldState } from './world-state.js';
import { makeGraphicsCtx } from './graphics-ctx.js';
import { CONTENT_OFFSET_X } from './constants.js';
import {
  bakeStaticBase,
  bakeStaticPath,
  drawSkyLayer,
  drawGrassLayer,
  drawFeatures,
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
    this.featureGraphics = this.add.graphics().setDepth(4);

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer) => {
      if (worldState.onPointerDown) worldState.onPointerDown(pointer.x - CONTENT_OFFSET_X, pointer.y);
    });
  }

  update() {
    const t = time.getTime(performance.now());

    this.sky.clear();
    drawSkyLayer(makeGraphicsCtx(this.sky), t);

    this.grass.clear();
    drawGrassLayer(makeGraphicsCtx(this.grass), t);

    this.featureGraphics.clear();
    drawFeatures(makeGraphicsCtx(this.featureGraphics, { translateX: CONTENT_OFFSET_X }), worldState.features, t);
  }
}
