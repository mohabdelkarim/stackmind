import path from "node:path";
import { fileURLToPath } from "node:url";
import { httpSmoke } from "../../../scripts/http_smoke.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await httpSmoke({ cwd: root, args: [".output/server/index.mjs"], port: 4312, route: "/api/health" });
console.log("[vue_nuxt_live smoke] passed");
