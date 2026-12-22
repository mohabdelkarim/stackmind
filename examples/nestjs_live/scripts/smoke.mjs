import path from "node:path";
import { fileURLToPath } from "node:url";
import { httpSmoke } from "../../../scripts/http_smoke.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await httpSmoke({ cwd: root, args: ["dist/main.js"], port: 4311, route: "/health" });
console.log("[nestjs_live smoke] passed");
