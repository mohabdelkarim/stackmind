/**
 * Shared MCP rules. Kits are authored in Cursor form; Claude Code form is derived.
 * Cursor: ${env:NAME}, ${workspaceFolder}. Claude Code: ${NAME}, ${NAME:-default}.
 */

export const DEPRECATED_PACKAGES = {
  '@modelcontextprotocol/server-postgres': 'archived; use your database vendor MCP server',
  '@modelcontextprotocol/server-github': 'archived; use https://api.githubcopilot.com/mcp/',
  '@modelcontextprotocol/server-brave-search': 'use @brave/brave-search-mcp-server',
  '@stripe/mcp': 'use https://mcp.stripe.com',
};

const SECRET_LITERAL =
  /\b(sk_live_|sk_test_|rk_live_|rk_test_|sbp_|ghp_|github_pat_|ntn_[A-Za-z0-9]{20,}|postgresql:\/\/[^/\s]+:[^/\s]+@)/i;

const INTERPOLATION = {
  cursor: /^(env:[A-Za-z_][A-Za-z0-9_]*|workspaceFolder)$/,
  claude: /^[A-Za-z_][A-Za-z0-9_]*(:-[^}]*)?$/,
};

function claudeString(value) {
  return value
    .replace(/\$\{env:([A-Za-z_][A-Za-z0-9_]*)\}/g, '${$1}')
    .replace(/\$\{workspaceFolder\}/g, '${CLAUDE_PROJECT_DIR:-.}');
}

function mapStrings(value, fn) {
  if (typeof value === 'string') return fn(value);
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, fn));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapStrings(v, fn)]));
  }
  return value;
}

export function toClaudeServers(servers) {
  return Object.fromEntries(
    Object.entries(servers).map(([name, server]) => {
      const out = mapStrings(server, claudeString);
      return [name, out.url ? { type: 'http', ...out } : out];
    }),
  );
}

function strings(value) {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

export function packageOf(server) {
  const raw = (server?.args || []).find((a) => typeof a === 'string' && a.startsWith('@'));
  if (!raw) return null;
  const m = raw.match(/^(@[^@]+)(?:@(.+))?$/);
  return { name: m[1], version: m[2] || null };
}

/**
 * @param {object} json { mcpServers }
 * @param {{ fileLabel?: string, client?: 'cursor'|'claude', strict?: boolean }} opts
 *   strict applies kit authoring rules (pinned, npx -y, nothing deprecated).
 *   Installed projects are checked with strict: false so user servers are left alone.
 * @returns {string[]} errors
 */
export function validateMcpServersShape(json, opts = {}) {
  const { fileLabel: label = 'mcp config', client = 'cursor', strict = true } = opts;
  if (!json?.mcpServers || typeof json.mcpServers !== 'object') {
    return [`${label}: missing mcpServers object`];
  }
  const errors = [];
  for (const [name, server] of Object.entries(json.mcpServers)) {
    const fail = (msg) => errors.push(`${label}: server "${name}" ${msg}`);
    if (!server || typeof server !== 'object') {
      fail('must be an object');
      continue;
    }
    for (const value of strings(server)) {
      if (SECRET_LITERAL.test(value)) fail('contains what looks like a committed secret');
      for (const [, token] of value.matchAll(/\$\{([^}]*)\}/g)) {
        if (!INTERPOLATION[client].test(token)) fail(`uses \${${token}}, which ${client} does not expand`);
      }
    }
    if (!strict) continue;
    if (server.url) {
      if (!server.url.startsWith('https://')) fail('url must be https');
      if (client === 'claude' && server.type !== 'http') fail('needs "type": "http"');
      continue;
    }
    if (server.command !== 'npx') {
      fail('needs command "npx" or a url');
      continue;
    }
    const pkg = packageOf(server);
    if (!pkg?.version) fail('package must be pinned as @scope/name@version');
    if (server.args[0] !== '-y') fail('must pass npx -y first');
    if (pkg && DEPRECATED_PACKAGES[pkg.name]) fail(`uses a deprecated package: ${DEPRECATED_PACKAGES[pkg.name]}`);
  }
  return errors;
}

/** Snippet files are shaped as { name, config }. */
export function validateMcpSnippetShape(json, opts = {}) {
  const label = opts.fileLabel || 'mcp snippet';
  if (!json?.config) return [`${label}: missing config object`];
  return validateMcpServersShape(
    { mcpServers: { [json.name || 'snippet']: json.config } },
    { fileLabel: label },
  );
}
