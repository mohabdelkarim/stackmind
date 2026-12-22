#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';
import { isDeepStrictEqual } from 'util';
import {
  DEPRECATED_PACKAGES,
  packageOf,
  toClaudeServers,
  validateMcpServersShape,
} from '../scripts/mcp_shape.js';
import { unifiedDiff } from '../scripts/diff.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const packageRoot = path.resolve(__dirname, '..');
const configsRoot = path.join(packageRoot, 'configs');
const MANIFEST = '.stackmind/manifest.json';
const KNOWN_FLAGS = ['force', 'dry-run', 'diff', 'no-mcp', 'mcp-only', 'help', 'version'];

class UserError extends Error {}

function loadKit(stackId) {
  const kitRoot = path.join(configsRoot, stackId);
  const kitPath = path.join(kitRoot, 'kit.json');
  if (!fs.existsSync(kitPath)) return null;
  const kit = JSON.parse(fs.readFileSync(kitPath, 'utf8'));
  return { ...kit, root: kitRoot };
}

function discoverStacks() {
  if (!fs.existsSync(configsRoot)) return {};
  const stacks = {};
  for (const name of fs.readdirSync(configsRoot)) {
    const kit = loadKit(name);
    if (!kit) continue;
    stacks[kit.id || name] = kit;
  }
  return stacks;
}

function usage(exitCode = 0) {
  const stacks = discoverStacks();
  const lines = [
    'stackmind - install free AI coding configs by stack',
    '',
    'Usage:',
    '  stackmind list',
    '  stackmind doctor [targetDir]',
    '  stackmind init [stack] [targetDir] [options]   (stack is auto-detected)',
    '  stackmind upgrade [stack] [targetDir] [options]',
    '',
    'Stacks:',
    ...Object.values(stacks).map(
      (s) => `  ${(s.id || '').padEnd(10)} ${s.label} - ${s.description}`,
    ),
    '',
    'Options for init / upgrade:',
    '  --force       Overwrite existing files (upgrade: also overwrite local edits)',
    '  --dry-run     Show what would be written',
    '  --diff        Show unified diffs for files that would change',
    '  --no-mcp      Skip MCP config install',
    '  --mcp-only    Install only MCP config',
    '  -h, --help    Show help',
    '  -v, --version Show version',
    '',
    'Examples:',
    '  npx github:mohabdelkarim/stackmind init nextjs',
    '  stackmind init python ./my_api --diff',
    '  stackmind upgrade nextjs . --force',
    '  stackmind doctor .',
  ];
  console.log(lines.join('\n'));
  process.exit(exitCode);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  const flags = new Set();
  const positional = [];

  for (const arg of args) {
    if (arg === '-h' || arg === '--help') flags.add('help');
    else if (arg === '-v') flags.add('version');
    else if (arg.startsWith('-')) {
      const name = arg.replace(/^--/, '');
      if (!KNOWN_FLAGS.includes(name)) throw new UserError(`Unknown option "${arg}". Run: stackmind --help`);
      flags.add(name);
    } else positional.push(arg);
  }

  return { flags, positional };
}

function sha256(content) {
  return createHash('sha256').update(content.replace(/\r\n/g, '\n')).digest('hex');
}

/** Windows tools often save a BOM, which JSON.parse rejects. */
function readIfExists(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '') : null;
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function toJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function parseJsonFile(filePath, raw) {
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new UserError(
      `${filePath} is not valid JSON (comments are not supported). Fix it or use --no-mcp. ${err.message}`,
    );
  }
}

/** Hashes of files shipped by earlier releases, so unedited installs can be upgraded. */
function legacyHashes() {
  const raw = readIfExists(path.join(packageRoot, 'meta', 'legacy_hashes.json'));
  return new Set(raw ? JSON.parse(raw) : []);
}

function kitFiles(kit) {
  const list = [
    ['AGENTS.md', path.join(kit.root, kit.files?.agents || 'AGENTS.md')],
    ['.claude/CLAUDE.md', path.join(kit.root, kit.files?.claude || '.claude/CLAUDE.md')],
  ];
  for (const [dir, ext, dest] of [
    ['.cursor/rules', '.mdc', '.cursor/rules'],
    ['recipes', '.md', 'stackmind_recipes'],
  ]) {
    const full = path.join(kit.root, dir);
    if (!fs.existsSync(full)) continue;
    for (const name of fs.readdirSync(full).sort()) {
      if (name.endsWith(ext)) list.push([`${dest}/${name}`, path.join(full, name)]);
    }
  }
  return list.filter(([, src]) => fs.existsSync(src));
}

function planFile(rel, incoming, target, ctx) {
  const dest = path.join(target, rel);
  const existing = readIfExists(dest);
  const hash = sha256(incoming);
  const plan = { rel, dest, existing, incoming, status: 'write' };
  if (existing != null) {
    const current = sha256(existing);
    const untouched = current === ctx.manifest.files[rel] || ctx.legacy.has(current);
    if (current === hash) plan.status = 'unchanged';
    else if (ctx.options.force) plan.status = 'overwrite';
    else if (ctx.mode === 'upgrade') plan.status = untouched ? 'update' : 'diverged';
    else plan.status = 'skip';
  }
  if (!['skip', 'diverged'].includes(plan.status)) ctx.manifest.files[rel] = hash;
  return plan;
}

/**
 * Merge kit servers into an existing MCP file.
 * `baseline` is what stackmind installed last time: a server still equal to it is
 * safe to update or remove, anything else belongs to the user.
 */
function planMcp(rel, servers, target, ctx, fallbackBaseline) {
  const dest = path.join(target, rel);
  const existing = readIfExists(dest);
  const current = existing == null ? {} : parseJsonFile(dest, existing);
  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  if (!isObject(current) || (current.mcpServers !== undefined && !isObject(current.mcpServers))) {
    throw new UserError(`${dest} must be an object with an "mcpServers" object. Fix it or use --no-mcp.`);
  }
  const next = { ...(current.mcpServers || {}) };
  const baseline = ctx.manifest.mcp[rel] || fallbackBaseline || {};
  const record = {};
  const notes = [];
  const upgrading = ctx.mode === 'upgrade';
  const same = (a, b) => isDeepStrictEqual(a, b);

  for (const [name, server] of Object.entries(servers)) {
    const mine = next[name];
    record[name] = server;
    if (mine === undefined) {
      if (upgrading && baseline[name] && !ctx.options.force) {
        notes.push(`${name}: you removed it, leaving it out`);
      } else next[name] = server;
    } else if (same(mine, server)) {
      continue;
    } else if (ctx.options.force || (upgrading && same(mine, baseline[name]))) {
      next[name] = server;
    } else {
      if (baseline[name]) record[name] = baseline[name];
      else delete record[name];
      notes.push(`${name}: kept your version`);
    }
  }

  if (upgrading) {
    for (const [name, old] of Object.entries(baseline)) {
      if (servers[name] || next[name] === undefined) continue;
      if (same(next[name], old)) {
        delete next[name];
        notes.push(`${name}: removed, no longer part of the kit`);
      } else {
        record[name] = old;
        notes.push(`${name}: no longer part of the kit, but you edited it so it stays`);
      }
    }
  }

  ctx.manifest.mcp[rel] = record;
  const incoming = toJson({ ...current, mcpServers: next });
  let status = 'merge';
  if (existing == null) status = 'write';
  else if (same(next, current.mcpServers || {})) status = 'unchanged';
  return { rel, dest, existing, incoming, status, notes };
}

function collectPlans(kit, target, ctx) {
  const { options } = ctx;
  const plans = [];

  if (!options.mcpOnly) {
    for (const [rel, src] of kitFiles(kit)) {
      plans.push(planFile(rel, fs.readFileSync(src, 'utf8'), target, ctx));
    }
  }

  const mcpSrc = path.join(kit.root, kit.files?.mcp || 'mcp/mcp_config.json');
  if (!options.noMcp && fs.existsSync(mcpSrc)) {
    const raw = fs.readFileSync(mcpSrc, 'utf8');
    const { mcpServers } = parseJsonFile(mcpSrc, raw);
    const previous = readIfExists(path.join(target, 'stackmind.mcp.json'));
    const legacy = previous ? parseJsonFile('stackmind.mcp.json', previous).mcpServers : undefined;
    plans.push(planMcp('.cursor/mcp.json', mcpServers, target, ctx, legacy));
    plans.push(planMcp('.mcp.json', toClaudeServers(mcpServers), target, ctx));
    plans.push(planFile('stackmind.mcp.json', raw, target, ctx));
  }

  return plans;
}

function loadManifest(target) {
  const file = path.join(target, MANIFEST);
  const raw = readIfExists(file);
  const data = raw ? parseJsonFile(file, raw) : {};
  return { stack: data.stack, skip: data.skip, files: { ...data.files }, mcp: { ...data.mcp } };
}

const DETECTORS = {
  nextjs: (deps) => deps.node.has('next'),
  nestjs: (deps) => deps.node.has('@nestjs/core'),
  vue_nuxt: (deps) => deps.node.has('nuxt'),
  python: (deps) => /(^|[\s"'])fastapi\b/im.test(deps.python),
};

function detectStack(target) {
  const previous = loadManifest(target).stack;
  if (previous) return previous;
  const pkgRaw = readIfExists(path.join(target, 'package.json'));
  const pkg = pkgRaw ? parseJsonFile(path.join(target, 'package.json'), pkgRaw) : {};
  const deps = {
    node: new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })),
    python: ['requirements.txt', 'pyproject.toml']
      .map((name) => readIfExists(path.join(target, name)) || '')
      .join('\n'),
  };
  const found = Object.keys(DETECTORS).filter((id) => DETECTORS[id](deps));
  if (found.length === 1) return found[0];
  const why = found.length ? `found more than one (${found.join(', ')})` : 'no known framework in this folder';
  throw new UserError(`Could not detect the stack: ${why}. Example: stackmind init nextjs`);
}

function listStacks() {
  const stacks = discoverStacks();
  console.log('Available stacks (free MIT):\n');
  for (const stack of Object.values(stacks)) {
    const ok = fs.existsSync(stack.root) ? 'ready' : 'missing';
    console.log(`  ${(stack.id || '').padEnd(10)} ${stack.label}`);
    console.log(`             ${stack.description}`);
    console.log(`             status: ${ok}\n`);
  }
}

function doctor(targetDir) {
  const target = path.resolve(targetDir);
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  let failed = 0;

  console.log(`[stackmind] doctor -> ${target}\n`);

  const checks = [];

  if (nodeMajor >= 22) {
    checks.push({ ok: true, msg: `Node.js ${process.versions.node} (>= 22)` });
  } else {
    checks.push({ ok: false, msg: `Node.js ${process.versions.node} (need >= 22)` });
    failed += 1;
  }

  if (fs.existsSync(configsRoot)) {
    checks.push({ ok: true, msg: `configs present at ${configsRoot}` });
  } else {
    checks.push({ ok: false, msg: 'configs/ directory missing' });
    failed += 1;
  }

  const stacks = discoverStacks();
  const stackIds = Object.keys(stacks);
  if (stackIds.length > 0) {
    checks.push({ ok: true, msg: `kits: ${stackIds.join(', ')}` });
  } else {
    checks.push({ ok: false, msg: 'no kit.json files found under configs/' });
    failed += 1;
  }

  for (const kit of Object.values(stacks)) {
    const agents = path.join(kit.root, kit.files?.agents || 'AGENTS.md');
    const claude = path.join(kit.root, kit.files?.claude || '.claude/CLAUDE.md');
    const mcp = path.join(kit.root, kit.files?.mcp || 'mcp/mcp_config.json');
    const rulesDir = path.join(kit.root, '.cursor', 'rules');
    const bits = [
      fs.existsSync(agents) ? 'AGENTS.md' : null,
      fs.existsSync(claude) ? 'CLAUDE.md' : null,
      fs.existsSync(mcp) ? 'mcp_config.json' : null,
      fs.existsSync(rulesDir) ? 'rules' : null,
    ].filter(Boolean);
    const complete = bits.length === 4;
    checks.push({
      ok: complete,
      msg: complete
        ? `kit ${kit.id} complete (${bits.join(', ')})`
        : `kit ${kit.id} incomplete (found: ${bits.join(', ') || 'none'})`,
    });
    if (!complete) failed += 1;
  }

  if (!fs.existsSync(target)) {
    checks.push({ ok: false, msg: `target does not exist: ${target}` });
    failed += 1;
  } else {
    checks.push({ ok: true, msg: `target exists: ${target}` });
    const markers = [
      'AGENTS.md',
      '.claude/CLAUDE.md',
      '.cursor/mcp.json',
      '.mcp.json',
      'stackmind.mcp.json',
      'stackmind_recipes',
    ];
    const present = [];
    for (const rel of markers) {
      const p = path.join(target, rel);
      if (fs.existsSync(p)) {
        present.push(rel);
        checks.push({ ok: true, msg: `found in target: ${rel}` });
      } else {
        checks.push({ ok: true, msg: `not installed yet: ${rel} (ok before init)` });
      }
    }

    // If any kit file is present, require AGENTS.md + valid MCP shape when MCP was installed.
    if (present.length > 0 && !present.includes('AGENTS.md')) {
      checks.push({
        ok: false,
        msg: 'partial install: kit markers found but AGENTS.md is missing',
      });
      failed += 1;
    }

    for (const [rel, client] of [
      ['.cursor/mcp.json', 'cursor'],
      ['.mcp.json', 'claude'],
    ]) {
      const raw = readIfExists(path.join(target, rel));
      if (raw == null) continue;
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        checks.push({ ok: false, msg: `${rel} is invalid JSON: ${err.message}` });
        failed += 1;
        continue;
      }
      const errors = validateMcpServersShape(parsed, { fileLabel: rel, client, strict: false });
      for (const msg of errors) checks.push({ ok: false, msg });
      failed += errors.length;
      if (errors.length === 0) checks.push({ ok: true, msg: `${rel} shape ok` });
      for (const [name, server] of Object.entries(parsed.mcpServers || {})) {
        const pkg = packageOf(server);
        if (pkg && DEPRECATED_PACKAGES[pkg.name]) {
          checks.push({ warn: true, msg: `${rel}: "${name}" is deprecated: ${DEPRECATED_PACKAGES[pkg.name]}` });
        }
      }
    }
  }

  for (const c of checks) {
    console.log(`  [${c.warn ? 'warn' : c.ok ? 'ok' : 'fail'}] ${c.msg}`);
  }

  if (failed > 0) {
    console.error(`\n[stackmind] doctor failed (${failed} issue(s))`);
    process.exit(1);
  }
  console.log('\n[stackmind] doctor passed');
}

function runInstall(stackId, targetDir, flags, mode) {
  const target = path.resolve(targetDir);
  if (flags.noMcp && flags.mcpOnly) throw new UserError('--no-mcp and --mcp-only cannot be combined.');
  if (fs.existsSync(target) && !fs.statSync(target).isDirectory()) {
    throw new UserError(`${target} is not a folder.`);
  }
  const manifest = loadManifest(target);
  if (stackId && manifest.stack && stackId !== manifest.stack && !flags.force) {
    throw new UserError(
      `This folder already has the ${manifest.stack} kit. Use another folder, or --force to replace it with ${stackId}.`,
    );
  }
  // upgrade repeats the choice made at install time.
  const options = { ...flags };
  if (mode === 'upgrade' && !flags.noMcp && !flags.mcpOnly) {
    options.noMcp = manifest.skip === 'mcp';
    options.mcpOnly = manifest.skip === 'rules';
  }
  const kit = discoverStacks()[stackId || detectStack(target)];
  if (!kit) throw new UserError(`Unknown stack "${stackId}". Run: stackmind list`);

  const ctx = { options, mode, manifest, legacy: legacyHashes() };
  // Planning parses every input first, so a bad file aborts before anything is written.
  const plans = collectPlans(kit, target, ctx);

  const verb = options.dryRun ? 'Dry run' : mode === 'upgrade' ? 'Upgraded' : 'Installed';
  console.log(`[stackmind] ${verb} ${kit.label} -> ${target}\n`);

  if (options.diff) {
    const changed = plans.filter((p) => p.status !== 'unchanged');
    for (const plan of changed) console.log(`${unifiedDiff(plan.rel, plan.existing, plan.incoming)}\n`);
    if (changed.length === 0) console.log('[stackmind] no content differences');
  }

  for (const plan of plans) {
    console.log(`  [${plan.status}] ${plan.rel}`);
    for (const note of plan.notes || []) console.log(`      ${note}`);
    if (!options.dryRun && !['unchanged', 'skip', 'diverged'].includes(plan.status)) {
      writeFile(plan.dest, plan.incoming);
    }
  }

  if (options.dryRun) return;
  writeFile(
    path.join(target, MANIFEST),
    toJson({
      version: packageVersion(),
      stack: kit.id,
      skip: options.noMcp ? 'mcp' : options.mcpOnly ? 'rules' : undefined,
      files: ctx.manifest.files,
      mcp: ctx.manifest.mcp,
    }),
  );

  if (plans.some((p) => ['skip', 'diverged'].includes(p.status))) {
    console.log('\nFiles with your own changes were left alone. Use --diff to compare, --force to overwrite.');
    if (plans.some((p) => p.rel === '.claude/CLAUDE.md' && p.status !== 'unchanged')) {
      console.log('Claude Code: make sure .claude/CLAUDE.md contains the line @../AGENTS.md');
    }
  }
  if (mode === 'init') {
    console.log('\nNext:');
    console.log('  1. Set the env vars your MCP servers need (see https://github.com/mohabdelkarim/stackmind#mcp-servers)');
    console.log('  2. Restart Cursor / Claude Code so rules and MCP reload');
    console.log('  3. Run: stackmind doctor');
  }
}

function packageVersion() {
  return JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')).version;
}

function main() {
  const { flags, positional } = parseArgs(process.argv);

  if (flags.has('version')) {
    console.log(packageVersion());
    return;
  }

  if (flags.has('help') || positional.length === 0) {
    usage(flags.has('help') ? 0 : 1);
  }

  const command = positional[0];
  const commonOptions = {
    force: flags.has('force'),
    dryRun: flags.has('dry-run'),
    diff: flags.has('diff'),
    noMcp: flags.has('no-mcp'),
    mcpOnly: flags.has('mcp-only'),
  };

  const maxArgs = { list: 1, doctor: 2, init: 3, upgrade: 3 }[command];
  if (maxArgs && positional.length > maxArgs) {
    throw new UserError(`Unexpected argument "${positional[maxArgs]}". Run: stackmind --help`);
  }

  if (command === 'list') {
    listStacks();
    return;
  }

  if (command === 'doctor') {
    doctor(positional[1] || process.cwd());
    return;
  }

  if (command === 'init' || command === 'upgrade') {
    let [, stackId, targetDir] = positional;
    // `stackmind init ./app`: the only argument is a folder, so detect the stack there.
    if (stackId && !targetDir && !discoverStacks()[stackId] && fs.existsSync(stackId)) {
      [stackId, targetDir] = [undefined, stackId];
    }
    runInstall(stackId, targetDir || process.cwd(), commonOptions, command);
    return;
  }

  console.error(`[stackmind] Unknown command "${command}"`);
  usage(1);
}

try {
  main();
} catch (err) {
  if (!(err instanceof UserError)) throw err;
  console.error(`[stackmind] ${err.message}`);
  process.exit(1);
}
