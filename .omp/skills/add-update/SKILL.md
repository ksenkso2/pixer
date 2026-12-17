---
name: add-update
description: How to add a changelog update to the Pixer world — payload format, the CLI, duplicate handling, and verifying it shows up in the toast and tour. Use when asked to "add an update", "add a feature to the world", or "ship a change".
allowed-tools: Bash(npm:*), Bash(node:*), Bash(agent-browser:*)
---

# Add an update

An update is a dated, titled batch of features. Updates live in `updates.json` — that file is the only persisted state of the world.

## Checklist

1. **Write a payload** (`payload.json`):
   ```json
   {
     "title": "The fountain",
     "description": "A fountain appears in the meadow.",
     "features": [
       { "type": "fountain", "x": 220, "y": 185, "label": "The fountain", "note": "Water splashing in the middle of the meadow.", "color": "#e8792e" }
     ]
   }
   ```
   - `title` (required, string), `features` (required, non-empty), `description` (optional), `date` (optional, YYYY-MM-DD, defaults to today).
   - Feature types: `node -e "import('./features/index.js').then(m => console.log(m.featureTypes().join(', ')))"`.
   - Feature fields: `type` (required), `x`/`y` (numbers, required), `label` (string, required), `note` (optional), `color` (optional).
2. **Run the CLI**:
   `npm run update -- --file payload.json`
   (or `npm run update -- --json '{...}'`).
   - The CLI validates everything and refuses to overwrite an existing update id. If it fails, fix the payload — do not bypass it by editing `updates.json` by hand.
   - `date` defaults to today; `id` is derived as `<date>-<slugified title>`.
   - `npm run update -- --file payload.json --dry-run` validates the payload exactly as normal and prints what it would add (title, id, feature count, date) — it writes nothing. Use it to check a payload before shipping it.
3. **Verify it shows up**: `npm run dev`, open the game — the toast appears and "see what's new" walks the tour through the new features. Or serve the game and check via `agent-browser`.

## Notes

- The test suite uses a temporary `test-tmp.json` and never touches `updates.json`.
- The toast is per-user: the game compares `updates.json` with `localStorage["pixer.lastSeen"]`. A fresh browser profile sees everything unseen.
