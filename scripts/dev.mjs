import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const children = [];
const selected=process.argv[2];
if(selected&&! ["app","pc","admin"].includes(selected))throw new Error("未知应用");
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const p of children) p.kill("SIGTERM");
  process.exitCode = code;
}
for (const [folder, args] of [
  [".", ["--watch", "services/mock-server/server.mjs"]],
  ...["app", "pc", "admin"].map((name, i) => [
    `apps/${name}`,
    [
      "node_modules/vite/bin/vite.js",
      "--host",
      "127.0.0.1",
      "--port",
      String(5181 + i),
      "--strictPort",
      "--open",
      "false",
    ],
  ]).filter(([folder])=>!selected||folder===`apps/${selected}`),
]) {
  const p = spawn(process.execPath, args, {
    cwd: root + folder,
    stdio: "inherit",
  });
  children.push(p);
  p.on("error", (e) => {
    console.error(e);
    stop(1);
  });
  p.on("exit", (code) => {
    if (!stopping) stop(code || 1);
  });
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
console.log("SanVIST 控制台 http://127.0.0.1:5180"+(selected?"/?view="+selected:""));
