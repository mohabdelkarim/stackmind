import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { isNewer } from '../../scripts/version_compare.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

async function main() {
  const { packages = {} } = JSON.parse(fs.readFileSync(path.join(root, 'meta/versions.json'), 'utf8'));
  const changes = {};
  const deprecated = [];

  for (const [name, current] of Object.entries(packages)) {
    const res = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`);
    if (!res.ok) throw new Error(`${name}: registry returned ${res.status}`);
    const data = await res.json();
    const latest = data['dist-tags']?.latest;
    if (data.versions?.[latest]?.deprecated) {
      deprecated.push(`${name}: ${data.versions[latest].deprecated}`);
    } else if (isNewer(latest, current, data.time)) {
      changes[name] = { current, latest };
    }
  }

  const hasUpdates = Object.keys(changes).length > 0;
  console.log(hasUpdates ? `[check_versions] updates found: ${JSON.stringify(changes)}` : '[check_versions] no updates');

  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `has_updates=${hasUpdates}\n`);
    if (hasUpdates) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changes=${JSON.stringify(changes)}\n`);
  }

  // A deprecated pin needs a human decision, so fail loudly instead of bumping it.
  if (deprecated.length) throw new Error(`deprecated packages:\n  ${deprecated.join('\n  ')}`);
}

main().catch((err) => {
  console.error(`[check_versions] ${err.message}`);
  process.exit(1);
});
