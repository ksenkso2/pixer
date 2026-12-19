// world-state.js — the live world state shared between the game orchestrator
// (game.js) and the 3D scene. Plain data with no imports, so either side
// can read it every frame without creating an import cycle.
//
//   features — every living piece of the world (updates + planted flowers)
//   plantMode — true while the plant button is active
//   onPointerDown — (x, y) in legacy feature coordinates, called when a
//                   pointer goes down on empty ground in plant mode
//   onFeaturePick — (feature | null) called when a click hits / misses a model
//   projectFeature — set by the scene: (feature) => screen rect in canvas
//                    pixels, or null if the feature is not built yet
//   perspectiveGrid — debug-only ground grid overlay

export const worldState = {
  features: [],
  plantMode: false,
  onPointerDown: null,
  onFeaturePick: null,
  projectFeature: null,
  perspectiveGrid: false,
};
