#!/usr/bin/env node
/** Build and run every sample app. Pass sample names to run a subset. */
import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function run(command, cwd) {
  console.log(`[live_smoke] ${command} (${path.relative(root, cwd)})`);
  const res = spawnSync(command, { cwd, stdio: 'inherit', shell: true });
  if (res.status !== 0) process.exit(res.status || 1);
}

const node = ['npm install --no-audit --no-fund', 'npm run build', 'npm run smoke'];
const python = process.platform === 'win32' ? 'python' : 'python3';
const samples = {
  nextjs_live: node,
  nestjs_live: node,
  vue_nuxt_live: node,
  python_live: [`${python} -m pip install -q -r requirements.txt`, `${python} -m pytest -q`],
};

const wanted = process.argv.slice(2);
for (const [name, commands] of Object.entries(samples)) {
  if (wanted.length && !wanted.includes(name)) continue;
  for (const command of commands) run(command, path.join(root, 'examples', name));
}
console.log('[live_smoke] passed');
