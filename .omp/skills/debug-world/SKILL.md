---
name: debug-world
description: How to inspect and improve the living world — the debug panel, the window.pixer API, and headless screenshots. Use when asked to "debug the world", "look at the world", "improve the rendering", or when a feature looks wrong.
allowed-tools: Bash(agent-browser:*), Bash(npm:*), Bash(node:*)
---

# Debug the world

The world is a single-clock scene: every animation is a pure function of `t` (seconds). That makes it pausable, step-able, and deterministic.

## The panel

Press the backtick key (`` ` ``) to open the debug panel (hidden while typing in a field).

- **Time** — pause/resume, step one frame (1/60 s), reset, speed slider (0.1×–4×), set the clock to a specific value.
- **Objects** — a list of every feature (type, label, position). Click to select; arrow keys move it (shift = ×10); delete; add a new feature of any type at a chosen x/y.

## The scriptable API (no clicking needed)

`window.pixer` exposes the same operations:

- `pixer.time.get()` / `isPaused()` / `speed()` / `pause()` / `resume()` / `toggle()` / `step()` / `reset()` / `setSpeed(n)` / `setTime(t)`
- `pixer.features.list()` — `[{ index, type, label, x, y }]`
- `pixer.features.get(index)` — a copy, or null
- `pixer.features.move(index, dx, dy)` — move by delta
- `pixer.features.delete(index)` — delete; returns true/false
- `pixer.features.add(type, x, y, opts?)` — add (`opts.label`, `opts.note`, `opts.color`); returns the new feature
- `pixer.snapshot(callback)` — read the canvas as an `HTMLImageElement` (the world is a WebGL canvas, so it can't be read with a 2D context). Async: `await new Promise(r => window.pixer.snapshot(r))`

Drive it from the CLI:
`agent-browser eval 'window.pixer.time.pause()'`
`agent-browser eval 'JSON.stringify(window.pixer.features.list())'`
`agent-browser screenshot shots/<name>.png`

## Golden shots

For a deterministic screenshot: `window.pixer.time.setTime(<t>)` (pauses the clock), then `agent-browser screenshot`. Animation frames never vary, so the same `t` gives the same picture.

## Notes

- Everything is in-memory. Nothing persists to `updates.json` — moving or deleting a feature in the panel only affects the live session.
- The panel is also where user-planted flowers live (`spawnedFlowers`) — deleting one removes it from the world.
- If the panel feels wrong: first check the scriptable API — the panel is a thin UI over it.
