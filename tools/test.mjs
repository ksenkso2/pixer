// Headless browser test for the Pixer game.
//
// Starts the dev server, opens the game in a headless browser, checks that the
// toast appears, walks the tour, and takes screenshots. Cleans up after itself.
//
// The test uses a temporary updates file (updates/test-tmp.json) so the real
// updates.json is never touched.

import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4199;
const TMP_UPDATES = 'test-tmp.json';
const TMP_PATH = resolve(ROOT, TMP_UPDATES);
const SHOTS_DIR = resolve(ROOT, 'shots');

const TEST_UPDATES = {
  updates: [
    {
      id: '2026-12-17-test-update',
      date: '2026-12-17',
      title: 'The test update',
      description: 'A test update with a few features.',
      features: [
        { type: 'fountain', x: 299, y: 164, label: 'The fountain', note: 'A fountain appears in the meadow.' },
        { type: 'lamp', x: 200, y: 187, label: 'The lamp', note: 'A lamp lights the path.' },
        { type: 'npc', x: 240, y: 190, color: '#e8792e', label: 'The wanderer', note: 'A little traveller walks the trail.' },
      ],
    },
  ],
};

let serverProcess = null;
let failed = false;

function log(msg) { console.log(`  ${msg}`); }
function ok(msg) { console.log(`  ✓ ${msg}`); }
function fail(msg) { console.error(`  ✗ ${msg}`); failed = true; }

function run(cmd, args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, AGENT_BROWSER_ARGS: '--no-sandbox' } });
    let out = '';
    child.stdout.on('data', (d) => out += d);
    child.stderr.on('data', (d) => out += d);
    child.on('close', (code) => resolvePromise({ code, out }));
    child.on('error', reject);
  });
}

async function agent(args) {
  const { code, out } = await run('agent-browser', args);
  if (code !== 0) throw new Error(`agent-browser ${args.join(' ')} failed (${code}): ${out}`);
  return out.trim();
}

async function agentEval(script) {
  const out = await agent(['eval', script]);
  return out;
}

async function startServer() {
  serverProcess = spawn('node', ['tools/serve.mjs'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  serverProcess.stdout.on('data', () => {});
  serverProcess.stderr.on('data', (d) => console.error('  [server]', d.toString().trim()));
  // wait for the server to accept connections
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}/`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('server did not start');
}

async function stopServer() {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    serverProcess = null;
  }
}

async function cleanup() {
  try { await agent(['close']); } catch {}
  await stopServer();
  try { await rm(TMP_PATH, { force: true }); } catch {}
}

async function main() {
  console.log('Pixer test');
  console.log('─'.repeat(40));

  await mkdir(SHOTS_DIR, { recursive: true });
  await writeFile(TMP_PATH, JSON.stringify(TEST_UPDATES, null, 2));
  log('wrote temp updates file');

  await startServer();
  ok(`server started on port ${PORT}`);

  try {
    // 1. open the game
    await agent(['open', `http://localhost:${PORT}/?updates=${TMP_UPDATES}`]);
    await agent(['wait', '1500']);
    ok('game opened');

    // 2. check the toast is visible
    const toastHidden = await agentEval(`document.getElementById('toast').hidden`);
    if (toastHidden === 'false') ok('toast is visible');
    else fail(`toast should be visible, got hidden=${toastHidden}`);

    // 3. check the world renders (canvas has non-blank pixels)
    const pixelCount = await agentEval(`
      (async () => {
        await new Promise(r => setTimeout(r, 200));
        const img = await new Promise(r => window.pixer.snapshot(r));
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i+3] > 0) n++;
        return n;
      })()
    `);
    if (Number(pixelCount) > 10000) ok(`world rendered (${pixelCount} non-transparent pixels)`);
    else fail(`world looks blank (${pixelCount} non-transparent pixels)`);

    const sceneCheck = await agentEval(`
      (async () => {
        const { worldState } = await import('./world-state.js');
        const view = worldState.view;
        if (!view?.world.shadowContext || view.models.size !== 3) return false;
        const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        pixer.time.setTime(1);
        await frame();
        const rect = pixer.bounds(2);
        view.select(rect.left + rect.width / 2, rect.top + rect.height / 2);
        if (document.getElementById('feature-card-label').textContent !== 'The wanderer') return false;
        document.getElementById('feature-card-close').click();
        document.getElementById('zoom-in').click();
        if (pixer.bounds(2).height <= rect.height) return false;
        document.getElementById('reset-view').click();
        const w = view.world;
        const ground = w.camera.project(5, 0, 3);
        document.getElementById('plant-btn').click();
        view.select(ground.x / w.width * innerWidth, ground.y / w.height * innerHeight);
        view.select(innerWidth / 2, 0);
        await frame();
        const flower = pixer.features.get(3);
        if (view.models.size !== 4 || flower?.x !== 320 || flower.y !== 220) return false;
        pixer.features.delete(3);
        document.getElementById('plant-btn').click();
        pixer.time.setTime(6);
        await frame();
        return view.models.size === 3 && Math.abs(pixer.bounds(2).left - rect.left) > 2;
      })()
    `);
    if (sceneCheck === 'true') ok('3D shadows, model picking, zoom, ground planting, deletion and walking');
    else fail('3D scene interaction check failed');

    // 4. screenshot the world
    await agent(['screenshot', `${SHOTS_DIR}/world.png`]);
    ok('screenshot saved: shots/world.png');

    // 5. take the latest tour
    await agentEval(`document.getElementById('toast-tour').click()`);
    await agent(['wait', '500']);
    const tourHidden = await agentEval(`document.getElementById('tour-overlay').hidden`);
    if (tourHidden === 'false') ok('tour overlay is visible');
    else fail(`tour overlay should be visible, got hidden=${tourHidden}`);

    // 6. screenshot the tour
    await agent(['screenshot', `${SHOTS_DIR}/tour.png`]);
    ok('screenshot saved: shots/tour.png');

    // 7. walk through the tour
    for (let i = 0; i < 10; i++) {
      const hidden = await agentEval(`document.getElementById('tour-overlay').hidden`);
      if (hidden === 'true') break;
      await agentEval(`document.getElementById('tour-next').click()`);
      await agent(['wait', '300']);
    }
    const finalHidden = await agentEval(`document.getElementById('tour-overlay').hidden`);
    if (finalHidden === 'true') ok('tour completed and closed');
    else fail('tour did not close');

    // 8. check the toast is hidden after the tour
    const toastAfter = await agentEval(`document.getElementById('toast').hidden`);
    if (toastAfter === 'true') ok('toast hidden after tour');
    else fail('toast should be hidden after tour');

    // 9. check the changelog panel opens
    await agentEval(`document.getElementById('changelog-btn').click()`);
    await agent(['wait', '300']);
    const changelogHidden = await agentEval(`document.getElementById('changelog').hidden`);
    if (changelogHidden === 'false') ok('changelog panel opens');
    else fail('changelog panel should be open');

    // 10. screenshot the changelog
    await agent(['screenshot', `${SHOTS_DIR}/changelog.png`]);
    ok('screenshot saved: shots/changelog.png');
  } finally {
    await cleanup();
  }

  console.log('─'.repeat(40));
  if (failed) {
    console.error('TEST FAILED');
    process.exit(1);
  } else {
    console.log('TEST PASSED');
  }
}

main().catch((err) => {
  console.error('error:', err.message);
  process.exit(1);
});
