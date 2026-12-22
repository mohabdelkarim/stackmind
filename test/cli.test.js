import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'bin', 'stackmind.js');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'sm_test_'));
const put = (dir, rel, body) => {
  const p = path.join(dir, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, typeof body === 'string' ? body : `${JSON.stringify(body, null, 2)}\n`);
};
const read = (dir, rel) => fs.readFileSync(path.join(dir, rel), 'utf8');
const json = (dir, rel) => JSON.parse(read(dir, rel));
const STACKS = ['nextjs', 'python', 'nestjs', 'vue_nuxt'];

// Servers exactly as stackmind <= 1.4.0 installed them.
const LEGACY = {
  mcpServers: {
    github: { command: 'npx', args: ['@modelcontextprotocol/server-github@2025.4.8'], env: { GITHUB_TOKEN: '${GITHUB_TOKEN}' } },
    postgres: { command: 'npx', args: ['@modelcontextprotocol/server-postgres@0.6.2'], env: { POSTGRES_DSN: '${DATABASE_URL}' } },
    memory: { command: 'npx', args: ['@modelcontextprotocol/server-memory@2026.7.4'] },
  },
};

for (const stack of STACKS) {
  test(`${stack}: CLAUDE.md imports AGENTS.md`, () => {
    const d = tmp();
    assert.equal(run('init', stack, d).status, 0);
    assert.match(read(d, '.claude/CLAUDE.md'), /^@\.\.\/AGENTS\.md$/m);
  });

  test(`${stack}: Claude Code gets .mcp.json in its own syntax`, () => {
    const d = tmp();
    run('init', stack, d);
    const raw = read(d, '.mcp.json');
    assert.doesNotMatch(raw, /\$\{env:|\$\{workspaceFolder\}/);
    for (const s of Object.values(json(d, '.mcp.json').mcpServers)) {
      if (s.url) assert.equal(s.type, 'http');
    }
    assert.equal(run('doctor', d).status, 0);
  });

  test(`${stack}: no deprecated MCP server is installed`, () => {
    const d = tmp();
    run('init', stack, d);
    assert.doesNotMatch(read(d, '.cursor/mcp.json'), /server-(postgres|github|brave-search)|@stripe\/mcp/);
  });
}

test('--version prints the package version', () => {
  const r = run('--version');
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), pkg.version);
});

test('unknown flag fails and writes nothing', () => {
  const d = tmp();
  const r = run('init', 'nextjs', d, '--dryrun');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /Unknown option/);
  assert.deepEqual(fs.readdirSync(d), []);
});

test('unparseable mcp.json gives a clear error and writes nothing', () => {
  const d = tmp();
  put(d, '.cursor/mcp.json', '{\n // c\n "mcpServers":{}}');
  const r = run('init', 'nextjs', d);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not valid JSON/);
  assert.doesNotMatch(r.stderr, /at runInstall/);
  assert.equal(fs.existsSync(path.join(d, 'AGENTS.md')), false);
});

test('--diff marks only the changed line', () => {
  const d = tmp();
  run('init', 'nextjs', d);
  put(d, 'AGENTS.md', `# extra line\n${read(d, 'AGENTS.md')}`);
  const out = run('init', 'nextjs', d, '--diff', '--dry-run', '--no-mcp').stdout;
  const changed = out.split('\n').filter((l) => /^[+-](?![+-]{2} )/.test(l));
  assert.deepEqual(changed, ['-# extra line']);
});

test('upgrade moves an untouched legacy MCP install forward', () => {
  const d = tmp();
  run('init', 'nextjs', d, '--no-mcp');
  fs.rmSync(path.join(d, '.stackmind'), { recursive: true }); // 1.x had no manifest
  put(d, '.cursor/mcp.json', LEGACY);
  put(d, 'stackmind.mcp.json', LEGACY);
  assert.equal(run('upgrade', 'nextjs', d).status, 0);
  const servers = json(d, '.cursor/mcp.json').mcpServers;
  assert.equal(servers.postgres, undefined);
  assert.equal(servers.github.url, 'https://api.githubcopilot.com/mcp/');
  assert.doesNotMatch(JSON.stringify(servers.memory), /2026\.7\.4/);
  assert.equal(run('doctor', d).status, 0, run('doctor', d).stdout);
});

test('upgrade keeps servers the user edited or added', () => {
  const d = tmp();
  run('init', 'nextjs', d);
  const mcp = json(d, '.cursor/mcp.json');
  mcp.mcpServers.memory.env = { MINE: '1' };
  mcp.mcpServers.custom = { command: 'node', args: ['x.js'] };
  put(d, '.cursor/mcp.json', mcp);
  run('upgrade', 'nextjs', d);
  const after = json(d, '.cursor/mcp.json').mcpServers;
  assert.equal(after.memory.env.MINE, '1');
  assert.ok(after.custom);
});

test('upgrade does not restore a server the user removed', () => {
  const d = tmp();
  run('init', 'nextjs', d);
  const mcp = json(d, '.cursor/mcp.json');
  delete mcp.mcpServers.memory;
  put(d, '.cursor/mcp.json', mcp);
  run('upgrade', 'nextjs', d);
  assert.equal(json(d, '.cursor/mcp.json').mcpServers.memory, undefined);
});

test('upgrade updates a file that only differs because the kit moved on', async () => {
  const { createHash } = await import('node:crypto');
  const d = tmp();
  run('init', 'nextjs', d);
  put(d, 'AGENTS.md', 'old kit text\n');
  const manifest = json(d, '.stackmind/manifest.json');
  manifest.files['AGENTS.md'] = createHash('sha256').update('old kit text\n').digest('hex');
  put(d, '.stackmind/manifest.json', manifest);
  run('upgrade', 'nextjs', d);
  assert.notEqual(read(d, 'AGENTS.md'), 'old kit text\n');
});

test('upgrade keeps a locally edited file', () => {
  const d = tmp();
  run('init', 'nextjs', d);
  put(d, 'AGENTS.md', '# mine\n');
  assert.match(run('upgrade', 'nextjs', d).stdout, /diverged/);
  assert.equal(read(d, 'AGENTS.md'), '# mine\n');
});

test('dry run writes no manifest', () => {
  const d = tmp();
  run('init', 'nextjs', d, '--dry-run');
  assert.deepEqual(fs.readdirSync(d), []);
});

const DETECT = [
  ['nextjs', 'package.json', { dependencies: { next: '16' } }],
  ['nestjs', 'package.json', { dependencies: { '@nestjs/core': '12' } }],
  ['vue_nuxt', 'package.json', { devDependencies: { nuxt: '4' } }],
  ['python', 'requirements.txt', 'fastapi==0.115.12\n'],
  ['python', 'pyproject.toml', '[project]\ndependencies = ["fastapi>=0.115"]\n'],
];
for (const [stack, file, body] of DETECT) {
  test(`init detects ${stack} from ${file}`, () => {
    const d = tmp();
    put(d, file, body);
    const r = run('init', d);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(json(d, '.stackmind/manifest.json').stack, stack);
  });
}

test('init without a detectable stack fails and writes nothing', () => {
  const d = tmp();
  const r = run('init', d);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Could not detect/);
  assert.deepEqual(fs.readdirSync(d), []);
});

test('version updates follow publish dates, not version numbers', async () => {
  const { isNewer } = await import('../scripts/version_compare.js');
  const time = { '2026.8.31': '2026-08-31T00:00:00Z', '2.5.0': '2026-12-18T00:00:00Z' };
  assert.equal(isNewer('2.5.0', '2026.8.31', time), true);
  assert.equal(isNewer('2026.8.31', '2.5.0', time), false);
  assert.equal(isNewer('3.0.0-rc.1', '2.5.0', { '2.5.0': time['2.5.0'], '3.0.0-rc.1': '2027-01-01' }), false);
  assert.equal(isNewer('9.9.9', '2.5.0', time), false);
});

test('CHANGELOG.md is plain UTF-8', () => {
  assert.equal(fs.readFileSync(path.join(root, 'CHANGELOG.md')).includes(0), false);
});

const BOM = '\uFEFF';

test('files saved with a BOM are accepted', () => {
  const d = tmp();
  put(d, 'package.json', `${BOM}{"dependencies":{"next":"16"}}`);
  put(d, '.cursor/mcp.json', `${BOM}{"mcpServers":{"mine":{"command":"node"}}}`);
  const r = run('init', d);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(json(d, '.cursor/mcp.json').mcpServers.mine);
});

for (const [label, body] of [['null', 'null'], ['an array of servers', '{"mcpServers":[{"a":1}]}']]) {
  test(`mcp.json holding ${label} is refused without changes`, () => {
    const d = tmp();
    put(d, '.cursor/mcp.json', body);
    const r = run('init', 'nextjs', d);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /^\[stackmind\]/);
    assert.equal(read(d, '.cursor/mcp.json'), body);
    assert.equal(fs.existsSync(path.join(d, 'AGENTS.md')), false);
  });
}

test('a target that is a file is refused', () => {
  const d = tmp();
  put(d, 'f', 'x');
  const r = run('init', 'nextjs', path.join(d, 'f'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^\[stackmind\].*not a folder/);
});

test('--no-mcp with --mcp-only is refused', () => {
  const r = run('init', 'nextjs', tmp(), '--no-mcp', '--mcp-only');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /cannot be combined/);
});

test('extra arguments are refused', () => {
  const d = tmp();
  assert.equal(run('init', 'nextjs', d, 'junk').status, 1);
  assert.deepEqual(fs.readdirSync(d), []);
});

test('upgrade remembers --no-mcp', () => {
  const d = tmp();
  run('init', 'nextjs', d, '--no-mcp');
  run('upgrade', d);
  assert.equal(fs.existsSync(path.join(d, '.mcp.json')), false);
});

test('a different stack in the same folder needs --force', () => {
  const d = tmp();
  run('init', 'nextjs', d);
  const before = read(d, 'AGENTS.md');
  for (const cmd of ['init', 'upgrade']) {
    const r = run(cmd, 'python', d);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /already has the nextjs kit/);
  }
  assert.equal(read(d, 'AGENTS.md'), before);
  assert.equal(run('init', 'python', d, '--force').status, 0);
});

test('the version bot also rewrites the kit MCP tables', () => {
  const d = tmp();
  for (const rel of ['.github/scripts/update_versions.js', 'meta/versions.json', 'configs', 'package.json']) {
    fs.cpSync(path.join(root, rel), path.join(d, rel), { recursive: true });
  }
  const changes = { '@modelcontextprotocol/server-memory': { latest: '9.9.9' } };
  const r = spawnSync(process.execPath, [path.join(d, '.github/scripts/update_versions.js')], {
    env: { ...process.env, CHANGES: JSON.stringify(changes) },
  });
  assert.equal(r.status, 0);
  assert.match(read(d, 'configs/nextjs/mcp/README.md'), /server-memory@9\.9\.9/);
  assert.match(read(d, 'configs/nextjs/mcp/mcp_config.json'), /server-memory@9\.9\.9/);
});

test('the version bot commits as the repository owner', () => {
  const yml = read(root, '.github/workflows/mcp_updater.yml');
  assert.match(yml, /user\.name "MOHAbdelkarim"/);
  assert.match(yml, /token: \$\{\{ secrets\.MOHAB_PUSH_TOKEN \|\| github\.token \}\}/);
  assert.doesNotMatch(yml, /github-actions\[bot\]/);
});
