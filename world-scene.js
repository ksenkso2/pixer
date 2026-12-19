import Phaser from './node_modules/phaser/dist/phaser.esm.js';
import { time } from './time.js';
import { worldState } from './world-state.js';
import { createModel } from './features/index.js';
import { buildWorld, buildGrid } from './world.js';
import { groundCover, trails, paintLand } from './landscape.js';
import { mapPoint } from './constants.js';
import { ViewControls, groundPoint, positionCamera, screenRect } from './camera.js';

export class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  create() {
    if (this.renderer.type !== Phaser.WEBGL) {
      document.getElementById('game-container').textContent = 'Pixer needs WebGL. Enable hardware acceleration and reload the page.';
      return;
    }
    this.world = this.add.world3D(0, 0, 640, 360).setOrigin(0);
    this.environment = buildWorld(this, this.world);
    this.models = new Map();
    this.controls = new ViewControls(this.game.canvas, () => {
      worldState.onSelect?.(null, null);
      this.positionCamera();
    }, (x, y) => this.select(x, y));
    this.layout(this.scale.gameSize);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
      this.controls.dispose();
      worldState.view = null;
    });
    worldState.view = this;
  }

  layout({ width, height }) {
    if (!width || !height) return;
    const pixel = Math.max(1, width / 720, height / 490);
    this.world.resize(Math.round(width / pixel), Math.round(height / pixel)).setDisplaySize(width, height);
    this.positionCamera();
  }

  positionCamera() {
    if (!this.controls) return;
    const model = this.models.get(this.focus);
    positionCamera(this.world, this.controls, model?.cameraBounds());
  }

  follow(feature) {
    this.focus = feature;
    this.positionCamera();
  }

  rect(feature) {
    const model = this.models.get(feature);
    if (!model) return null;
    return screenRect(model.bounds(), this.world, this.game.canvas.getBoundingClientRect());
  }

  select(x, y) {
    const rect = this.game.canvas.getBoundingClientRect();
    const ray = this.world.camera.getRay(
      (x - rect.left) / rect.width * this.world.width,
      (y - rect.top) / rect.height * this.world.height,
    );
    const hit = this.world.raycast(ray, Infinity, this.targets);
    let mesh = hit?.mesh;
    while (mesh?.parent) mesh = mesh.parent;
    worldState.onSelect?.(mesh?.data, hit ? null : groundPoint(ray, this.links));
  }

  reconcile(features) {
    let changed = false;
    for (const [f, model] of this.models) {
      if (features.includes(f) && model.x === f.x && model.y === f.y) continue;
      for (const light of model.lights) this.world.removeLight(light);
      model.root.destroy();
      this.models.delete(f);
      changed = true;
    }
    for (const feature of features) {
      if (this.models.has(feature)) continue;
      const model = createModel(this.world, feature);
      if (!model) continue;
      this.models.set(feature, model);
      changed = true;
    }
    if (changed || !this.targets) {
      this.targets = [...this.models.values()].flatMap(m => m.parts);
      const ponds = features.filter(f => f.type === 'pond').map(f => mapPoint(f.x, f.y));
      this.ponds = ponds;
      this.links = trails(features);
      const key = JSON.stringify([ponds, this.links]);
      if (key !== this.landKey) {
        const texture = this.textures.get('meadow');
        paintLand(texture.context, this.links);
        texture.refresh();
        this.cover?.destroy();
        this.cover = groundCover(this.world, ponds, this.links);
        this.landKey = key;
      }
    }
  }

  update() {
    if (!this.world) return;
    const t = time.getTime(performance.now());
    this.reconcile(worldState.features);
    if (worldState.perspectiveGrid && !this.grid) this.grid = buildGrid(this.world);
    if (!worldState.perspectiveGrid && this.grid) {
      this.grid.destroy();
      this.grid = null;
    }
    const day = this.environment(t);
    for (const model of this.models.values()) model.animate?.(t, day, this.ponds);
    if (this.focus) this.positionCamera();
    worldState.onFrame?.(t);
  }
}
