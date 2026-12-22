#!/usr/bin/env node
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const cli = path.join(root, 'bin', 'stackmind.js');

function run(args, cwd = root) {
  const res = spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: 'utf8',
  });
  if (res.status !== 0) {
    console.error(res.stdout);
    console.error(res.stderr);
    process.exit(res.status || 1);
  }
  return res.stdout;
}

function mustExist(filePath) {
  if (!fs.existsSync(filePath)) {
    console.error(`[demo_proof] missing: ${filePath}`);
    process.exit(1);
  }
}

console.log('[demo_proof] doctor (repo)');
run(['doctor', root]);

const stacks = ['nextjs', 'python', 'nestjs', 'vue_nuxt'];
for (const stack of stacks) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `stackmind_proof_${stack}_`));
  console.log(`[demo_proof] init ${stack} -> ${tmp}`);
  run(['init', stack, tmp, '--force']);
  mustExist(path.join(tmp, 'AGENTS.md'));
  mustExist(path.join(tmp, '.claude', 'CLAUDE.md'));
}

// Install into copies of the live samples so the checkout stays clean.
for (const stack of stacks) {
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), `stackmind_live_${stack}_`));
  fs.cpSync(path.join(root, 'examples', `${stack}_live`), copy, {
    recursive: true,
    filter: (src) => !/node_modules|\.next|\.nuxt|\.output|__pycache__/.test(src),
  });
  console.log(`[demo_proof] init ${stack} over a copy of its live sample`);
  run(['init', stack, copy, '--force']);
  mustExist(path.join(copy, '.mcp.json'));
  run(['doctor', copy]);
}

console.log('[demo_proof] passed');
