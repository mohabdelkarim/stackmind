#!/usr/bin/env node
/** Reinstall every kit into the sample folders, replacing previously generated files. */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GENERATED = ['.cursor', '.claude', '.stackmind', '.mcp.json', 'stackmind.mcp.json', 'stackmind_recipes', 'AGENTS.md'];

for (const stack of ['nextjs', 'python', 'nestjs', 'vue_nuxt']) {
  for (const kind of ['applied', 'live']) {
    const target = path.join(root, 'examples', `${stack}_${kind}`);
    for (const rel of GENERATED) fs.rmSync(path.join(target, rel), { recursive: true, force: true });
    execFileSync(process.execPath, [path.join(root, 'bin/stackmind.js'), 'init', stack, target], { stdio: 'ignore' });
  }
}
console.log('[sync_examples] done');
