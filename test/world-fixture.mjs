// Exercise the actual Phaser transforms, bounds and ray intersections in Node.
// Only texture loading and GPU submission are omitted.
import Mesh from '../node_modules/phaser/src/gameobjects/world3d/Mesh3D.js';
import Camera from '../node_modules/phaser/src/gameobjects/world3d/Camera3D.js';
import Light from '../node_modules/phaser/src/gameobjects/world3d/Light3D.js';

const unitBox = { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] };

export function makeWorld(width = 720, height = 405) {
  const world = {
    width, height, meshes: [], dirtyMeshes: [], lights: [],
    mesh(geometry, x, y, z) {
      const m = new Mesh(this, geometry, x, y, z);
      this.meshes.push(m);
      return m;
    },
    addBox(x, y, z, w, h, d) { return this.mesh(unitBox, x, y, z).setSize(w, h, d); },
    addCylinder(x, y, z, r, h) { return this.addBox(x, y, z, 2 * r, h, 2 * r); },
    addContainer(x, y, z) { return this.mesh(null, x, y, z); },
    addLight(...args) {
      const light = new Light(...args);
      this.lights.push(light);
      return light;
    },
  };
  world.camera = new Camera(world);
  return world;
}
