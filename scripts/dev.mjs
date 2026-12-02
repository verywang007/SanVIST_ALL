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
    ],
  ]).filter(([folder])=>!selected||folder===`apps/${selected}`),
]) {
  const p = spawn(process.execPath, args, {
    cwd: root + folder,
    stdio: "inherit",
    env: { ...process.env, SANVIST_UNIFIED: "1" },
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
const portalUrl = "http://127.0.0.1:5180/" + (selected ? "?view=" + selected : "");
async function openPortalWhenReady() {
  const ports = [5180, ...["app", "pc", "admin"].flatMap((name, index) =>
    !selected || selected === name ? [5181 + index] : [],
  )];
  for (let attempt = 0; attempt < 120 && !stopping; attempt++) {
    const ready = await Promise.all(ports.map(async (port) => {
      try { return (await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(1000) })).ok; }
      catch { return false; }
    }));
    if (stopping) return;
    if (ready.every(Boolean)) {
      console.log(`\nSanVIST 统一工作台已就绪\n入口：${portalUrl}\n顶部可切换 APP / PC / 后管。\n`);
      if (process.env.SANVIST_NO_OPEN !== "1") {
        const [command, args] = process.platform === "darwin"
          ? ["open", [portalUrl]]
          : process.platform === "win32"
            ? ["cmd", ["/c", "start", "", portalUrl]]
            : ["xdg-open", [portalUrl]];
        const opener = spawn(command, args, { stdio: "ignore" });
        opener.on("error", () => console.log(`请手动打开：${portalUrl}`));
        opener.on("exit", (code) => { if (code) console.log(`请手动打开：${portalUrl}`); });
      }
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!stopping) { console.error("工作台启动超时，请检查上方服务日志。");stop(1); }
}
void openPortalWhenReady();
