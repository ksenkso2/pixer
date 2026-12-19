// world3d-scene.js — the Phaser scene that renders the Pixer world as a
// real 3D scene: World3D terrain, pixel-art primitive models, a physical
// sun arc driving directional light + shadows, and a perspective camera
// the user can orbit. Features sync from worldState (legacy x/y coords
// mapped through coord3d.js); everything moves as a pure function of the
// single clock t, except camera drag/zoom.

import Phaser from '../../node_modules/phaser/dist/phaser.esm.js';
import { time } from './time.js';
import { worldState } from './world-state.js';
import { registerTextures, hexToNumber } from './textures3d.js';
import { buildFeature, ensureGeometries } from './models3d.js';
import {
  VIEW_W, VIEW_H, DISPLAY_W, DISPLAY_H,
  TERRAIN_W, TERRAIN_H, TERRAIN_D, terrainHeights,
  groundHeight, elevation, nightFactor, sunPosition, sunDirection,
  sunIntensity, sunColor, skyColor, ambientColor, lerpHex, fromWorld,
} from './coord3d.js';

const PATH_POINTS = [
  { x: 3.5, z: -8.5 }, { x: 2.0, z: -4.0 }, { x: 0.5, z: 0.0 },
  { x: -1.0, z: 4.0 }, { x: -1.5, z: 8.0 }, { x: -1.8, z: 13.0 },
];

export class World3DScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  create() {
    if (this.renderer.type !== Phaser.WEBGL) {
      this.add.text(DISPLAY_W / 2, DISPLAY_H / 2, 'Pixer needs WebGL.', {
        fontSize: '24px', color: '#ffffff', align: 'center',
      }).setOrigin(0.5);
      return;
    }
    registerTextures(this);

    const world = this.add.world3D(DISPLAY_W / 2, DISPLAY_H / 2, VIEW_W, VIEW_H)
      .setDisplaySize(DISPLAY_W, DISPLAY_H)
      .setOrigin(0.5);
    this.world = world;
    ensureGeometries(world);

    // Lighting: ambient starts dark so sun + lamps actually matter.
    world.setBackgroundColor(skyColor(62.5), 1);
    world.setAmbientColor(ambientColor(62.5));
    const d0 = sunDirection(62.5);
    world.setDirectionalLight(d0.x, d0.y, d0.z, sunColor(62.5), sunIntensity(62.5));
    world.setFog(skyColor(62.5), 32, 75);
    world.setShadows(30, 1024, 1);
    world.shadowTarget = { x: 0, y: 0, z: -2 };
    world.setGlow(2, 1, 0.25);
    world.setSky('sky');

    // Ground: one terrain heightfield, flat meadow inside, hills outside.
    const terrain = world.addTerrain(0, 0, 0, TERRAIN_W, TERRAIN_H, TERRAIN_D, terrainHeights(64), 'grass', null, 64);
    terrain.setTextureRepeat(24, 18);
    terrain.setCastShadow(false);

    // Dirt path: flat quads on the ground plane; perspective makes them
    // narrow into the distance automatically.
    for (let i = 0; i < PATH_POINTS.length - 1; i++) {
      const a = PATH_POINTS[i];
      const b = PATH_POINTS[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const seg = world.addPlane((a.x + b.x) / 2, groundHeight((a.x + b.x) / 2, (a.z + b.z) / 2) + 0.03, (a.z + b.z) / 2, 1.3, len, 'dirt');
      seg.rotationY = Math.atan2(dx, dz);
      seg.setTextureRepeat(1, Math.max(1, Math.round(len)));
      seg.setCastShadow(false);
    }

    // Sun: an unlit glowing sphere on its arc, behind the hills.
    this.sunMesh = world.addSphere(0, 20, -34, 1.6, null, null, 12);
    this.sunMesh.setLighting(false).setGlow(1);

    // Stars: tiny unlit billboards on a dome, faded by night factor.
    this.stars = [];
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2 + 0.3;
      const el = 0.25 + ((i * 37) % 60) / 80;
      const r = 42;
      const star = world.addBillboard(Math.cos(a) * r * 0.9, el * r, -Math.abs(Math.sin(a)) * r * 0.7 - 8, 'star')
        .setSize(0.35, 0.35);
      star.setLighting(false).setVisible(false).setAlpha(0);
      this.stars.push({ mesh: star, phase: (i * 13) % 10 });
    }

    // Debug perspective grid: ground lines, toggled from the debug panel.
    this.gridGroup = world.addContainer(0, 0, 0);
    for (let x = -16; x <= 16; x += 2) {
      const line = world.addBox(x, 0.04, 0, 0.06, 0.02, 22, null);
      line.setTint(0xff3fa4).setLighting(false);
      this.gridGroup.add(line);
    }
    for (let z = -10; z <= 10; z += 2) {
      const line = world.addBox(0, 0.04, z, 32, 0.02, 0.06, null);
      line.setTint(0xff3fa4).setLighting(false);
      this.gridGroup.add(line);
    }
    this.gridGroup.visible = false;

    // Camera rig: drag to orbit, wheel to zoom. Deterministic at rest.
    this.cam = { yaw: 0, pitch: 0.25, dist: 20, target: { x: 0, y: 2.5, z: -1 } };
    world.camera.setPerspective(58, 0.1, 120);
    this.drag = null;

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer) => {
      this.drag = { x: pointer.x, y: pointer.y, moved: false, pointer };
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer) => {
      if (!this.drag || this.drag.pointer !== pointer) return;
      const dx = pointer.x - this.drag.x;
      const dy = pointer.y - this.drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) this.drag.moved = true;
      if (this.drag.moved) {
        this.cam.yaw -= dx * 0.005;
        this.cam.pitch = Math.min(1.1, Math.max(0.12, this.cam.pitch - dy * 0.004));
        this.drag.x = pointer.x;
        this.drag.y = pointer.y;
      }
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, (pointer) => {
      if (this.drag && this.drag.pointer === pointer && !this.drag.moved) this.pick(pointer);
      this.drag = null;
    });
    this.input.on(Phaser.Input.Events.WHEEL, (pointer, _g, _d, deltaY) => {
      this.cam.dist = Math.min(34, Math.max(10, this.cam.dist * (1 + deltaY * 0.001)));
    });

    this.entries = [];
    this.meshToEntry = new Map();
    this.lastSignature = '';
    window.__pixerScene = this; // debug handle (window.pixer is the public API)

    // Screen rect (canvas pixels) for a feature, for tour + feature card.
    worldState.projectFeature = (feature) => this.screenRect(feature);
  }

  screenRect(feature) {
    const entry = this.entries.find((e) => e.feature === feature);
    if (!entry || !this.world) return null;
    const { x, y, z } = entry.root;
    const { w, h } = entry.size;
    this.world.camera.update();
    const scale = DISPLAY_W / VIEW_W;
    const corners = [
      [x - w / 2, y + h, z], [x + w / 2, y + h, z],
      [x - w / 2, y, z], [x + w / 2, y, z],
    ].map(([cx, cy, cz]) => {
      const p = this.world.camera.project(cx, cy, cz);
      return { x: p.x * scale, y: p.y * scale };
    });
    const left = Math.min(...corners.map((c) => c.x));
    const right = Math.max(...corners.map((c) => c.x));
    const top = Math.min(...corners.map((c) => c.y));
    const bottom = Math.max(...corners.map((c) => c.y));
    return { left, top, width: right - left, height: bottom - top };
  }

  pick(pointer) {
    if (!this.world) return;
    this.world.camera.update();
    if (worldState.plantMode) {
      const ray = this.world.getPointerRay(pointer);
      if (ray && ray.direction.y < -0.01) {
        const t = -ray.origin.y / ray.direction.y;
        const hit = {
          x: ray.origin.x + ray.direction.x * t,
          z: ray.origin.z + ray.direction.z * t,
        };
        if (Math.abs(hit.x) <= 24 && Math.abs(hit.z) <= 18 && worldState.onPointerDown) {
          const legacy = fromWorld(hit.x, hit.z);
          worldState.onPointerDown(legacy.x, legacy.y);
        }
      }
      return;
    }
    const meshes = [...this.meshToEntry.keys()];
    const hit = meshes.length ? this.world.hitTestPointer(pointer, undefined, meshes) : null;
    if (hit) {
      let entry = this.meshToEntry.get(hit.mesh);
      if (!entry) {
        // Walk up parents until a registered root is found.
        let m = hit.mesh;
        while (m && m.parent) { m = m.parent; entry = this.meshToEntry.get(m); }
      }
      if (entry && worldState.onFeaturePick) worldState.onFeaturePick(entry.feature);
      else if (worldState.onFeaturePick) worldState.onFeaturePick(null);
    } else if (worldState.onFeaturePick) {
      worldState.onFeaturePick(null);
    }
  }

  rebuildFeatures() {
    for (const entry of this.entries) {
      for (const light of entry.lights || []) this.world.removeLight(light);
      for (const emitter of entry.emitters || []) emitter.destroy();
      entry.root.destroy();
    }
    this.entries = [];
    this.meshToEntry = new Map();
    const env = { features: worldState.features };
    for (const feature of worldState.features) {
      const entry = buildFeature(this.world, feature, env);
      if (!entry) continue;
      this.entries.push(entry);
      const collect = (mesh) => {
        this.meshToEntry.set(mesh, entry);
        for (const child of mesh.children || []) collect(child);
      };
      collect(entry.root);
    }
  }

  applyCamera() {
    const { yaw, pitch, dist, target } = this.cam;
    const cp = Math.cos(pitch);
    this.world.camera.setPosition(
      target.x + dist * cp * Math.sin(yaw),
      target.y + dist * Math.sin(pitch),
      target.z + dist * cp * Math.cos(yaw),
    );
    this.world.camera.lookAt(target.x, target.y, target.z);
    this.world.camera.update();
  }

  update() {
    if (!this.world) return;
    const t = time.getTime(performance.now());
    const night = nightFactor(t);

    const features = worldState.features;
    const signature = JSON.stringify(features.map((f) => [f.type, f.x, f.y, f.color || '']));
    if (signature !== this.lastSignature) {
      this.lastSignature = signature;
      this.rebuildFeatures();
    }

    // Sun arc -> light, sky, ambient, fog (one physical source).
    const el = elevation(t);
    const sun = sunPosition(t);
    const dir = sunDirection(t);
    this.world.setDirectionalLight(dir.x, dir.y, dir.z, sunColor(t), sunIntensity(t));
    this.world.setAmbientColor(ambientColor(t));
    this.world.setBackgroundColor(skyColor(t), 1);
    this.world.setFog(skyColor(t), 32, 75);
    if (this.world.sky) this.world.sky.setTint(hexToNumber(lerpHex('#2a3650', '#ffffff', 1 - night)));
    this.sunMesh.setPosition(sun.x, sun.y, sun.z);
    this.sunMesh.setTint(sunColor(t));
    this.sunMesh.setVisible(el > 0.01);

    for (const { mesh, phase } of this.stars) {
      const a = night * (0.65 + 0.35 * Math.sin(t * 1.5 + phase));
      mesh.setVisible(night > 0.05);
      mesh.setAlpha(a);
    }

    this.gridGroup.visible = !!worldState.perspectiveGrid;

    const env = { features, night };
    for (const entry of this.entries) {
      entry.update(t, env);
      for (const emitter of entry.emitters || []) emitter.active = !time.paused;
    }

    this.applyCamera();
  }
}
