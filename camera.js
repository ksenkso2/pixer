import { clamp, editorPoint } from './constants.js';
import { pathEdge } from './landscape.js';

export function groundPoint({ origin, direction }, links) {
  if (direction.y >= 0) return null;
  const d = -origin.y / direction.y;
  const x = origin.x + direction.x * d;
  const z = origin.z + direction.z * d;
  if (Math.abs(x) > 15 || z < -10 || z > 18 || pathEdge(x, z, links) < 0.12) return null;
  return editorPoint(x, z);
}

// Project all corners, including the near side of a deep model. Canvas and
// World3D can have different resolutions, but always have the same aspect.
export function screenRect(bounds, world, rect) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const x of [bounds.minX, bounds.maxX]) {
    for (const y of [bounds.minY, bounds.maxY]) {
      for (const z of [bounds.minZ, bounds.maxZ]) {
        const p = world.camera.project(x, y, z);
        if (p.z <= 0) continue;
        const u = rect.left + p.x / world.width * rect.width;
        const v = rect.top + p.y / world.height * rect.height;
        left = Math.min(left, u);
        top = Math.min(top, v);
        right = Math.max(right, u);
        bottom = Math.max(bottom, v);
      }
    }
  }
  if (!Number.isFinite(left)) return null;
  return { left, top, width: right - left, height: bottom - top };
}

export function positionCamera(world, controls, focus) {
  const cam = world.camera;
  const aspect = world.width / world.height;
  const narrow = clamp((1.55 - aspect) / 1.1);
  const { zoom, yaw, tilt } = controls;
  if (focus) {
    const { minX, maxX, minY, maxY, minZ, maxZ } = focus;
    const x = (minX + maxX) / 2, y = (minY + maxY) / 2, z = (minZ + maxZ) / 2;
    // Short viewports reserve the right side for the tour card. Shift the
    // optical axis by the same amount at the camera and target to avoid yaw.
    const inset = controls.sidePanel || 0;
    const available = aspect - inset / world.displayHeight;
    const size = Math.max(1.35, (maxX - minX) / Math.min(1.24, available), maxY - minY, maxZ - minZ);
    const flying = minY > 6;
    const r = 2.58 * size;
    const rise = Math.max(1.6 - y, r * (flying ? -0.22 : 0.43));
    const dx = inset * Math.hypot(r, rise) * Math.tan(22 * Math.PI / 180) / world.displayHeight;
    cam.setPerspective(44, 0.1, 175);
    cam.setPosition(x + dx, y + rise, z + r);
    cam.lookAt(x + dx, y - (inset ? 0 : size * 0.26), z);
  } else {
    const radius = (18.2 + 5 * narrow) / zoom;
    const height = (6.27 + 7 * narrow + tilt) / Math.sqrt(zoom);
    cam.setPerspective(43 + 29 * narrow, 0.14, 145);
    cam.setPosition(radius * Math.sin(yaw), height, radius * Math.cos(yaw));
    cam.lookAt(0, (3.18 - narrow * 1.98) / zoom, 0);
  }
  cam.update();
}

export class ViewControls {
  constructor(canvas, change, select) {
    this.change = change;
    this.reset();
    const events = new AbortController();
    this.dispose = () => events.abort();
    const listen = (name, fn) => canvas.addEventListener(name, fn, { signal: events.signal });
    const pointers = new Map();
    const distance = () => {
      const [a, b] = pointers.values();
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    let dragged = false;
    listen('pointerdown', e => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, e);
      dragged = pointers.size > 1;
    });
    listen('pointermove', e => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      if (pointers.size === 2) {
        const d = distance();
        pointers.set(e.pointerId, e);
        if (d > 0) this.magnify(distance() / d);
        return;
      }
      const dx = e.clientX - last.clientX, dy = e.clientY - last.clientY;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      dragged = true;
      canvas.classList.add('orbiting');
      pointers.set(e.pointerId, e);
      this.yaw = clamp(this.yaw - dx * 0.005, -0.91, 0.91);
      this.tilt = clamp(this.tilt + dy * 0.029, -2.95, 6);
      change();
    });
    listen('pointerup', e => {
      if (!pointers.has(e.pointerId)) return;
      if (!dragged) select(e.clientX, e.clientY);
    });
    listen('lostpointercapture', e => {
      pointers.delete(e.pointerId);
      if (!pointers.size) canvas.classList.remove('orbiting');
    });
    listen('wheel', e => {
      e.preventDefault();
      this.magnify(Math.exp(-clamp(e.deltaY, -150, 150) * 0.0016));
    });
    listen('dblclick', () => this.reset());
  }

  reset() {
    this.zoom = 1;
    this.yaw = 0;
    this.tilt = 0;
    this.change();
  }

  magnify(factor) {
    this.zoom = clamp(this.zoom * factor, 0.78, 1.88);
    this.change();
  }
}
