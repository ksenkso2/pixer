// Publish only browser assets from the pushed commit. An isolated Git index
// keeps the working tree, staged changes and current branch untouched.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'pixer-pages-'));
const env = { ...process.env, GIT_INDEX_FILE: join(dir, 'index') };

function git(args, input) {
  return execFileSync('git', [
    '-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential', ...args,
  ], { cwd: root, env, input, encoding: 'utf8' }).trimEnd();
}

function addFile(path, contents) {
  const blob = git(['hash-object', '-w', '--stdin'], contents);
  git(['update-index', '--add', '--cacheinfo', '100644', blob, path]);
}

function build(source) {
  const files = git(['ls-tree', '-rz', source]).split('\0').filter(entry => {
    const path = entry.slice(entry.indexOf('\t') + 1);
    return /^(?:[^/]+\.js|index\.html|style\.css|updates\.json|(?:features|fonts|versions)\/.+)$/.test(path);
  });
  if (files.some(entry => !entry.startsWith('100'))) {
    throw new Error('Pages requires regular files. Check the game folders for symlinks or submodules.');
  }
  git(['update-index', '-z', '--index-info'], files.join('\0') + '\0');
  addFile('.nojekyll', '');
  const phaser = 'node_modules/phaser';
  const lock = JSON.parse(git(['show', source + ':package-lock.json']));
  const installed = JSON.parse(readFileSync(join(root, phaser, 'package.json'), 'utf8'));
  if (installed.version !== lock.packages[phaser].version) {
    throw new Error('Run npm ci to install the locked Phaser version.');
  }
  // Keep the module URL used by both local and hosted games.
  addFile(phaser + '/dist/phaser.esm.js', readFileSync(join(root, phaser, 'dist/phaser.esm.min.js')));
  for (const license of [phaser + '/LICENSE.md', 'node_modules/eventemitter3/LICENSE']) {
    addFile(license, readFileSync(join(root, license)));
  }
  return git(['write-tree']);
}

function publish(source, tree) {
  const pages = 'refs/heads/gh-pages';
  const refs = git(['ls-remote', '--heads', 'origin', 'master', 'gh-pages']).split('\n');
  if (!refs.includes(source + '\trefs/heads/master')) {
    throw new Error('Push master and deploy from its latest commit.');
  }
  const parent = refs.find(ref => ref.endsWith('\t' + pages))?.split('\t')[0];
  if (parent) {
    git(['fetch', '--quiet', '--no-tags', 'origin', pages]);
    if (git(['rev-parse', parent + '^{tree}']) === tree) {
      console.log('GitHub Pages is already up to date.');
      return;
    }
  }
  const message = 'Publish Pixer from ' + source.slice(0, 12);
  const commit = git(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', message]);
  git(['push', 'origin', commit + ':' + pages]);
}

try {
  const source = git(['rev-parse', 'HEAD']);
  const tree = build(source);
  if (process.argv.includes('--dry-run')) console.log(tree);
  else publish(source, tree);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
