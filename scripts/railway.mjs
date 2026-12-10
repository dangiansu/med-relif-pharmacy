// Single entry point for hosting platforms (Railway etc.).
// Each service sets APP=api | web | admin, then runs `npm run build` and `npm start`.
import { spawnSync } from "node:child_process";

const app = process.env.APP;
const step = process.argv[2]; // "build" | "start"

const commands = {
  api: { build: null, start: "npm run start:prod -w @mrp/api" },
  web: { build: "npm run build -w @mrp/web", start: "npm run start:prod -w @mrp/web" },
  admin: { build: "npm run build -w @mrp/admin", start: "npm run start:prod -w @mrp/admin" },
};

if (!commands[app]) {
  console.error(`Set the APP variable to one of: ${Object.keys(commands).join(", ")} (got "${app ?? ""}")`);
  process.exit(1);
}
const cmd = commands[app][step];
if (!cmd) {
  console.log(`[${app}] nothing to do for "${step}"`);
  process.exit(0);
}
console.log(`[${app}] ${cmd}`);
const r = spawnSync(cmd, { stdio: "inherit", shell: true });
process.exit(r.status ?? 1);
