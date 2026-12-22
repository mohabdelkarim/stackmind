import path from "node:path";
import { fileURLToPath } from "node:url";
import { httpSmoke } from "../../../scripts/http_smoke.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await httpSmoke({ cwd: root, args: ["node_modules/next/dist/bin/next", "start"], port: 4313, route: "/api/health" });
console.log("[nextjs_live smoke] passed");
