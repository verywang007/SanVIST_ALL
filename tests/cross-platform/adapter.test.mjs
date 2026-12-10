import {fileURLToPath,pathToFileURL} from 'node:url';
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { transform, build } = require("../../apps/pc/node_modules/esbuild");
test("旧同步页面适配器：新增、字段修改、数组替换、Map 保存后可从真实服务读取", async () => {
  const dir = mkdtempSync(join(tmpdir(), "sanvist-adapter-"));
  const child = spawn(process.execPath, ["services/mock-server/server.mjs"], {
    env: {
      ...process.env,
      PORT: "15881",
      SANVIST_DB: join(dir, "test.sqlite"),
    },
    stdio: "pipe",
  });
  const before = {
    location: globalThis.location,
    XMLHttpRequest: globalThis.XMLHttpRequest,
    window: globalThis.window,
  };
  try {
    for (let i = 0; i < 100; i++) {
      try {
        if ((await fetch("http://127.0.0.1:15881/api/state")).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 30));
    }
    globalThis.location = { protocol: "http:" };
    globalThis.window = { dispatchEvent: () => {} };
    globalThis.XMLHttpRequest = class {
      open(method, url) {
        this.method = method;
        this.url = url;
      }
      setRequestHeader() {}
      send(body) {
        const script = `const r=await fetch(process.argv[1],{method:'POST',headers:{'Content-Type':'application/json'},body:(await import('node:fs')).readFileSync(0,'utf8')});process.stdout.write(JSON.stringify({status:r.status,text:await r.text()}));`;
        const r = JSON.parse(
          execFileSync(
            process.execPath,
            ["--input-type=module", "-e", script, this.url],
            { encoding: "utf8",input:body,maxBuffer:16*1024*1024 },
          ),
        );
        this.status = r.status;
        this.responseText = r.text;
      }
    };
    const source = readFileSync(
      new URL("../../apps/admin/src/unified/shared.ts", import.meta.url),
      "utf8",
    ).replace("http://127.0.0.1:5193", "http://127.0.0.1:15881");
    const { code } = await transform(source, { loader: "ts", format: "esm" });
    const adapter = await import(
      "data:text/javascript;base64," + Buffer.from(code).toString("base64")
    );
    const collection = adapter.persistentRows("admin.adapter.rows", [
      { id: "one", name: "原名称", items: [] },
    ]);
    let rows = collection.rows;
    rows[0].name = "修改名称";
    rows[0].items.push("追加项");
    rows.unshift({ id: "two", name: "新增", items: [] });
    rows = collection.replace(rows.filter((x) => x.id !== "one"));
    assert.equal(rows.length, 1);
    const map = adapter.persistentMap(
      "admin.adapter.map",
      new Map([["one", { value: 1 }]]),
    );
    map.set("two", { value: 2 });
    map.delete("one");
    const read = async (key) => {
      const r = await fetch("http://127.0.0.1:15881/api/storage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client: "admin", key, op: "read" }),
      });
      return (await r.json()).value;
    };
    assert.deepEqual(await read("admin.adapter.rows"), [
      { id: "two", name: "新增", items: [] },
    ]);
    assert.deepEqual(await read("admin.adapter.map"), [["two", { value: 2 }]]);
    async function service(app, file) {
      const src = fileURLToPath(new URL('../../apps/'+app+'/src/', import.meta.url));
      const result = await build({entryPoints:[src+file],bundle:true,format:'esm',platform:'browser',write:false,alias:{'@':src}});
      const code=result.outputFiles[0].text.replace(/http:\/\/127\.0\.0\.1:519[1-3]/g,'http://127.0.0.1:15881');
      const output=join(dir,app+'-'+file.replaceAll('/','-')+'.mjs');writeFileSync(output,code);return import(pathToFileURL(output).href);
    }
    const devices=await service('pc','services/device/devices.ts');const deviceRows=devices.listDevices();deviceRows[0].alias='原PC页面变更';devices.saveDevices(deviceRows);assert.equal((await read('ms_devices'))[0].alias,'原PC页面变更');
    const accounts=await service('admin','services/customer/account.ts');const page=await accounts.fetchAccountList({page:1,pageSize:5});assert(page.list.some(row=>row.id.startsWith('unified:')));await accounts.setLockStatus('demo-user',true);assert.equal((await read('admin.customer.account.rows')).find(x=>x.userId==='demo-user').lockStatusCode,'LOCK');await accounts.setLockStatus('demo-user',false);
    const org=await service('admin','services/customer/organization.ts');const orgPage=await org.fetchOrganizationList({page:1,pageSize:5});assert.equal(orgPage.total,19407);
    const tenants=await service('admin','services/customer/tenantCreate.ts');await tenants.createTenant({companyName:'跨端测试租户',tenantType:'ENTERPRISE',applyAccount:'13812345678'});const current=await(await fetch('http://127.0.0.1:15881/api/state')).json();assert(current.documents.tenants.value.some(x=>x.name==='跨端测试租户'));

  } finally {
    for (const [k, v] of Object.entries(before)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
    const done = once(child, "exit");
    child.kill("SIGTERM");
    await done;
    rmSync(dir, { recursive: true, force: true });
  }
});
