#!/usr/bin/env node
// Golden screenshot tool for the Pixer world.
//
// Spawns the dev server on a scratch port, opens the game headless, and for each
// named clock sets the clock (dawn t=0, noon t=62.5, dusk t=124.9), prints the
// snapshot-stats line (non-transparent pixel count + mean RGB — the precise
// golden signal, from the verify skill), and writes a viewport PNG for eyeballing.
//
// The world is a pure function of the clock t, so a fixed t gives a fixed image.
// The real updates.json is read (never written) — it is the source of truth.
//
// Usage: node tools/screenshot.mjs [--times noon,dawn,dusk] [--out shots/] [--port <n>]
//
// Cleanup (browser close + server kill, waited) always runs, even on failure.

import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, join } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// The sun cycle is 125 s (dayness = sin(cycle · π), wraps at 125 s).
// t=125 is identical to t=0 — dusk uses 124.9, never 125.
const CLOCKS = { dawn: 0, noon: 62.5, dusk: 124.9 };
const DEFAULT_TIMES = ['noon', 'dawn', 'dusk'];
const DEFAULT_OUT = 'shots/';
const DEFAULT_PORT = 4180;
const DEV_PORT = 4173; // the dev server's port — never used here
const READY_TIMEOUT_MS = 15000;

const USAGE = 'Usage: node tools/screenshot.mjs [--times noon,dawn,dusk] [--out shots/] [--port <n>]';

// The snapshot-stats expression, verbatim from .omp/skills/verify/SKILL.md.
const STATS_EXPR = '(async () => { await new Promise(r => setTimeout(r, 150)); const img = await new Promise(r => window.pixer.snapshot(r)); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0); const d = ctx.getImageData(0,0,c.width,c.height).data; let n=0,r=0,g=0,b=0; for (let i=0;i<d.length;i+=4) { if (d[i+3]>0) { n++; r+=d[i]; g+=d[i+1]; b+=d[i+2]; } } return { nonTransparent: n, meanR: Math.round(r/n), meanG: Math.round(g/n), meanB: Math.round(b/n) }; })()';

// Hide every overlay the game can show at load (toast, changelog, tour, debug
// panel, feature card) so the PNG and the snapshot are a clean world shot.
const HIDE_OVERLAYS = `
  document.getElementById('toast').hidden = true;
  for (const id of ['changelog', 'tour-overlay', 'debug-panel', 'feature-card']) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }
  'hidden';
`;

function parseArgs(argv) {
  const opts = {
    times: [...DEFAULT_TIMES],
    out: DEFAULT_OUT,
    port: DEFAULT_PORT,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--times') {
      const value = argv[++i];
      if (value === undefined || value.startsWith('--')) throw new Error(`--times requires a comma-separated list of clock names (dawn, noon, dusk)\n${USAGE}`);
      const names = value.split(',').map((s) => s.trim()).filter(Boolean);
      if (names.length === 0) throw new Error(`--times got an empty list\n${USAGE}`);
      for (const name of names) {
        if (!(name in CLOCKS)) throw new Error(`unknown clock "${name}" — expected one of ${Object.keys(CLOCKS).join(', ')}\n${USAGE}`);
      }
      opts.times = names;
    } else if (arg === '--out') {
      const value = argv[++i];
      if (value === undefined || value.startsWith('--')) throw new Error(`--out requires a directory path\n${USAGE}`);
      opts.out = value;
    } else if (arg === '--port') {
      const value = argv[++i];
      if (value === undefined || value.startsWith('--')) throw new Error(`--port requires a number\n${USAGE}`);
      const n = Number(value);
      if (!Number.isInteger(n) || n < 1 || n > 65535) throw new Error(`--port must be an integer 1-65535, got "${value}"\n${USAGE}`);
      if (n === DEV_PORT) throw new Error(`--port ${DEV_PORT} is the dev server's port — pick another (default ${DEFAULT_PORT})\n${USAGE}`);
      opts.port = n;
    } else {
      throw new Error(`unknown flag "${arg}"\n${USAGE}`);
    }
  }
  return opts;
}

function run(cmd, args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(cmd, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, AGENT_BROWSER_ARGS: '--no-sandbox' },
    });
    let out = '';
    child.stdout.on('data', (d) => out += d);
    child.stderr.on('data', (d) => out += d);
    child.on('close', (code) => resolvePromise({ code, out }));
    child.on('error', reject);
  });
}

async function agent(args) {
  const { code, out } = await run('agent-browser', args);
  if (code !== 0) throw new Error(`agent-browser ${args.join(' ')} failed (${code}): ${out.trim()}`);
  return out.trim();
}

async function agentEval(script) {
  return agent(['eval', script]);
}

// The stats object prints as a plain JS object; find and parse the first
// { ... } block tolerantly (JSON, then JS-literal with unquoted keys/quotes).
function parseStats(raw) {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`could not parse snapshot stats from agent-browser output: ${raw.trim()}`);
  }
  const body = raw.slice(start, end + 1);
  let obj;
  try {
    obj = JSON.parse(body);
  } catch {
    try {
      obj = JSON.parse(body
        .replace(/'/g, '"')
        .replace(/(^|[{,])\s*([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":')
        .replace(/,\s*([}\]])/g, '$1'));
    } catch {
      throw new Error(`could not parse snapshot stats from agent-browser output: ${raw.trim()}`);
    }
  }
  const n = obj && obj.nonTransparent;
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error(`snapshot reported no non-transparent pixels (got: ${JSON.stringify(obj)}) — the world looks blank`);
  }
  for (const key of ['meanR', 'meanG', 'meanB']) {
    if (!Number.isFinite(obj[key])) throw new Error(`snapshot stats missing a numeric ${key} (got: ${JSON.stringify(obj)})`);
  }
  return { nonTransparent: n, meanR: obj.meanR, meanG: obj.meanG, meanB: obj.meanB };
}

let serverProcess = null;
let serverOutput = '';

async function startServer(port) {
  serverOutput = '';
  serverProcess = spawn('node', ['tools/serve.mjs', '--port', String(port)], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  serverProcess.stdout.on('data', (d) => serverOutput += d);
  serverProcess.stderr.on('data', (d) => serverOutput += d);
  let exited = false;
  serverProcess.once('exit', () => { exited = true; });

  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (exited) {
      throw new Error(`server exited before becoming ready on port ${port}\n${serverOutput.trim()}`);
    }
    try {
      const res = await fetch(`http://localhost:${port}/`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`server did not start on port ${port} within ${READY_TIMEOUT_MS / 1000} s${serverOutput.trim() ? `\n${serverOutput.trim()}` : ''}`);
}

async function stopServer() {
  if (!serverProcess) return;
  const child = serverProcess;
  serverProcess = null;
  if (child.exitCode !== null || child.signalCode !== null) return; // already exited
  child.kill('SIGTERM');
  await new Promise((r) => {
    const force = setTimeout(() => { try { child.kill('SIGKILL'); } catch {} r(); }, 5000);
    child.once('close', () => { clearTimeout(force); r(); });
  });
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const outDir = resolve(ROOT, opts.out);
  await mkdir(outDir, { recursive: true });

  console.log('Pixer screenshot');
  console.log('─'.repeat(40));
  console.log(`  times: ${opts.times.join(',')}  out: ${opts.out}  port: ${opts.port}`);

  await startServer(opts.port);
  console.log(`  server started on port ${opts.port}`);

  let opened = false;
  try {
    await agent(['open', `http://localhost:${opts.port}/`]);
    opened = true;
    await agent(['wait', '1500']);

    await agentEval(HIDE_OVERLAYS);

    for (const name of opts.times) {
      const t = CLOCKS[name];
      await agentEval(`window.pixer.time.setTime(${t})`);
      const raw = await agentEval(STATS_EXPR);
      const stats = parseStats(raw);
      console.log(`${name} (t=${t}): nonTransparent=${stats.nonTransparent} meanRGB=(${stats.meanR},${stats.meanG},${stats.meanB})`);
      await agent(['screenshot', join(outDir, `${name}.png`)]);
    }
  } finally {
    if (opened) {
      try { await agent(['close']); } catch {}
    }
    await stopServer();
  }

  console.log('─'.repeat(40));
  console.log('DONE');
}

main().catch((err) => {
  console.error(`error: ${err.message}`);
  process.exit(1);
});
