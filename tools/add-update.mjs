// CLI to add an update to updates.json.
//
// Usage:
//   node tools/add-update.mjs --file payload.json
//   node tools/add-update.mjs --json '{"title":"...","features":[...]}'
//   node tools/add-update.mjs --file payload.json --dry-run   (validate only; writes nothing)
//
// The payload file looks like:
//   {
//     "title": "The fountain",
//     "description": "A fountain appears.",
//     "date": "2026-12-17",          // optional, defaults to today
//     "features": [
//       { "type": "fountain", "x": 220, "y": 185, "label": "The fountain", "note": "..." }
//     ]
//   }

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { featureTypes } from '../features/index.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UPDATES_PATH = resolve(ROOT, 'updates.json');


function fail(msg) {
  console.error(`error: ${msg}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { file: null, json: null, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--file') args.file = argv[++i];
    else if (a === '--json') args.json = argv[++i];
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node tools/add-update.mjs --file payload.json | --json \'{...}\' [--dry-run]');
      process.exit(0);
    } else fail(`unknown argument: ${a}`);
  }
  return args;
}

function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

async function readPayload(args) {
  if (args.file) {
    const path = resolve(process.cwd(), args.file);
    const raw = await readFile(path, 'utf8');
    return JSON.parse(raw);
  }
  if (args.json) return JSON.parse(args.json);
  fail('pass --file <path> or --json \'<json>\'');
}

function validate(payload) {
  if (!payload || typeof payload !== 'object') fail('payload must be an object');
  if (!payload.title || typeof payload.title !== 'string') fail('payload.title is required (string)');
  if (!Array.isArray(payload.features) || payload.features.length === 0) {
    fail('payload.features must be a non-empty array');
  }
  for (const [i, f] of payload.features.entries()) {
    if (!f || typeof f !== 'object') fail(`feature ${i} must be an object`);
    if (!featureTypes().includes(f.type)) {
      fail(`feature ${i}: unknown type "${f.type}" (known: ${featureTypes().join(', ')})`);
    }
    if (typeof f.x !== 'number' || typeof f.y !== 'number') {
      fail(`feature ${i}: x and y must be numbers`);
    }
    if (!f.label || typeof f.label !== 'string') fail(`feature ${i}: label is required`);
  }
  if (payload.date && !/^\d{4}-\d{2}-\d{2}$/.test(payload.date)) {
    fail('payload.date must be YYYY-MM-DD');
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const payload = await readPayload(args);
  validate(payload);

  const date = payload.date || today();
  const id = `${date}-${slugify(payload.title)}`;

  const update = {
    id,
    date,
    title: payload.title,
    description: payload.description || '',
    features: payload.features.map((f) => ({
      type: f.type,
      x: f.x,
      y: f.y,
      label: f.label,
      note: f.note || '',
      ...(f.color ? { color: f.color } : {}),
    })),
  };

  const raw = await readFile(UPDATES_PATH, 'utf8');
  const data = JSON.parse(raw);
  const list = Array.isArray(data) ? data : data.updates;
  if (!Array.isArray(list)) fail('updates.json has no "updates" array');

  if (list.some((u) => u.id === id)) fail(`update "${id}" already exists`);

  if (args.dryRun) {
    console.log(`Would add update "${update.title}" (${id})`);
    console.log(`  ${update.features.length} feature${update.features.length === 1 ? '' : 's'}, date ${date}`);
    console.log('  (dry run — updates.json not written)');
    return;
  }

  list.push(update);
  list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  await writeFile(UPDATES_PATH, JSON.stringify({ updates: list }, null, 2) + '\n');

  console.log(`Added update "${update.title}" (${id})`);
  console.log(`  ${update.features.length} feature${update.features.length === 1 ? '' : 's'}, date ${date}`);
}

main().catch((err) => {
  console.error(`error: ${err.message}`);
  process.exit(1);
});
