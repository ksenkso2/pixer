// world-state.js — the live world state shared between the game orchestrator
// (game.js) and the Phaser scene. Plain data with no imports, so either side
// can read it every frame without creating an import cycle.
//
//   features — every living piece of the world (updates + planted flowers)
//   onPointerDown — (x, y) in world coordinates called when a pointer goes
//               down on the canvas (plant / inspect handled by game.js)

export const worldState = {
  features: [],
  onPointerDown: null,
  // debug-only perspective grid overlay (toggled from the debug panel)
  perspectiveGrid: false,
};
