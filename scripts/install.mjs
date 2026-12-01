import { spawnSync } from "node:child_process";
for (const name of ["app", "pc", "admin"]) {
  const result = spawnSync("npm", ["ci"], {
    cwd: new URL("../apps/" + name + "/", import.meta.url),
    stdio: "inherit",
  });
  if (result.status !== 0) process.exit(result.status || 1);
}
