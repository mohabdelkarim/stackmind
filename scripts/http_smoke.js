import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

/** Start a built server, expect { ok: true } from `route`, then stop it. */
export async function httpSmoke({ args, cwd, port, route }) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  try {
    for (let attempt = 0; ; attempt += 1) {
      if (child.exitCode !== null) throw new Error(`server exited with ${child.exitCode}`);
      try {
        const res = await fetch(`http://127.0.0.1:${port}${route}`);
        assert.equal(res.status, 200);
        assert.equal((await res.json()).ok, true);
        return;
      } catch (err) {
        if (attempt >= 60) throw err;
        await new Promise((r) => setTimeout(r, 500));
      }
    }
  } finally {
    child.kill();
  }
}
