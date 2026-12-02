import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
test("三端 API 全流程、并发冲突、权限、场景恢复与重启持久化", async () => {
  const dir = mkdtempSync(join(tmpdir(), "sanvist-full-"));
  let child;
  const base = "http://127.0.0.1:15880";
  async function start() {
    child = spawn(process.execPath, ["services/mock-server/server.mjs"], {
      env: {
        ...process.env,
        PORT: "15880",
        SANVIST_DB: join(dir, "test.sqlite"),
      },
      stdio: "pipe",
    });
    let err = "";
    child.stderr.on("data", (x) => (err += x));
    for (let i = 0; i < 100; i++) {
      try {
        if ((await fetch(base + "/api/state")).ok) return;
      } catch {}
      if (child.exitCode !== null) throw Error(err);
      await new Promise((r) => setTimeout(r, 30));
    }
    throw Error("server not ready " + err);
  }
  async function stop() {
    const done = once(child, "exit");
    child.kill("SIGTERM");
    await done;
  }
  async function post(path, body = {}) {
    const r = await fetch(base + "/api/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant: "personal",
        client: "portal",
        role: "owner",
        ...body,
      }),
    });
    return { status: r.status, data: await r.json() };
  }
  const act = (action, body = {}) => post("action", { action, ...body });
  const state = async (tenant = "personal") =>
    await (await fetch(base + "/api/state?tenant=" + tenant)).json();
  try {
    await start();
    const boot=await(await fetch(base+'/api/context')).json();assert.equal(boot.credentials.account,'13341312180');assert.equal(boot.credentials.password,'111');assert.equal(boot.credentials.code,'111111');
    assert.equal((await post('auth/login',{mode:'password',account:'admin',password:'123',client:'pc'})).status,401);
    const appLogin=await post('auth/login',{mode:'password',account:'13341312180',password:'111',client:'app'});
    const pcLogin=await post('auth/login',{mode:'otp',account:'13341312180',code:'111111',client:'pc'});
    assert.equal(appLogin.status,200);assert.equal(pcLogin.status,200);assert.equal(appLogin.data.user.id,pcLogin.data.user.id);assert.equal(pcLogin.data.user.phone,'13341312180');

    const controller = new AbortController();
    const stream = await fetch(base + "/api/events", {
      signal: controller.signal,
    });
    const reader = stream.body.getReader();
    await reader.read();
    let r = await act("binding.submit", {
      device: "TEST-001",
      role: "applicant",
      client: "app",
    });
    assert.equal(r.status, 200);
    const id = r.data.id;
    const event = await Promise.race([
      reader.read(),
      new Promise((_, reject) =>
        setTimeout(() => reject(Error("SSE timeout")), 2000),
      ),
    ]);
    assert.match(new TextDecoder().decode(event.value), /source/);
    controller.abort();
    assert.equal(
      (await act("binding.approve", { id, role: "applicant" })).status,
      403,
    );
    assert.equal(
      (
        await act("binding.approve", {
          id,
          role: "reviewer",
          tenant: "enterprise",
        })
      ).status,
      404,
    );
    const approval = await Promise.all([
      act("binding.approve", { id, role: "reviewer" }),
      act("binding.withdraw", { id, role: "applicant" }),
    ]);
    assert.deepEqual(approval.map((x) => x.status).sort(), [200, 409]);
    let s = await state();
    if (s.documents.bindings.value[0].status === "withdrawn") {
      r = await act("binding.submit", { device: "TEST-001" });
      assert.equal(
        (await act("binding.approve", { id: r.data.id })).status,
        200,
      );
    }
    assert(
      (await state()).documents.devices.value.some((x) => x.id === "TEST-001"),
    );
    assert(
      !(await state("enterprise")).documents.devices.value.some(
        (x) => x.id === "TEST-001",
      ),
    );
    assert.equal(
      (
        await act("device.update", {
          id: "TEST-001",
          alias: "联动昵称",
          role: "editor",
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await act("device.update", {
          id: "TEST-001",
          alias: "非法修改",
          role: "viewer",
        })
      ).status,
      403,
    );
    r = await post("storage", { key: "ms_devices", op: "read" });
    const original = r.data;
    const same=await post('storage',{key:'ms_devices',op:'write',revision:original.revision,value:original.value,role:'editor'});
    assert.equal(same.status,200);assert.equal(same.data.revision,original.revision,'重复初始化值不能不断增加版本并触发刷新');

    const updated = structuredClone(original.value);
    updated[0].alias = "PC旧页面修改";
    assert.equal(
      (
        await post("storage", {
          key: "ms_devices",
          op: "write",
          revision: original.revision,
          value: updated,
          role: "editor",
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await post("storage", {
          key: "ms_devices",
          op: "write",
          revision: original.revision,
          value: original.value,
          role: "editor",
        })
      ).status,
      409,
    );
    assert.equal(
      (
        await post("storage", {
          key: "ms_role_management_demo",
          op: "write",
          revision: 1,
          value: [],
          role: "applicant",
        })
      ).status,
      403,
    );
    r = await post("snapshots", { name: "审核通过后" });
    const snapshot = r.data.id;
    assert.equal(
      (await act("order.create", { device: "TEST-001", type: "保养" })).status,
      200,
    );
    assert.equal(
      (await act("order.create", { device: "TEST-001", type: "保养" })).status,
      409,
    );
    r = await act("warning.create", {
      device: "TEST-001",
      title: "油温高",
      level: "high",
    });
    assert.equal(
      (await act("warning.handle", { id: r.data.id, status: "handled" }))
        .status,
      200,
    );
    r = await act("task.create", {
      device: "TEST-001",
      title: "检查设备",
      assignee: "demo-user",
    });
    assert.equal(
      (await act("task.advance", { id: r.data.id, role: "applicant" })).status,
      200,
    );
    assert.equal(
      (await act("task.advance", { id: r.data.id, role: "applicant" })).status,
      200,
    );
    assert.equal(
      (
        await act("cancellation.set", {
          role: "applicant",
          record: { status: "COOLING", reason: "演示" },
        })
      ).status,
      200,
    );
    const cancellationContext = await (await fetch(base + '/api/context')).json();
    assert.equal(cancellationContext.cancellation.status, 'COOLING');
    assert.equal(cancellationContext.cancellation.user, cancellationContext.context.user || 'demo-user');
    assert(cancellationContext.cancellation.revision > 0);
    assert.equal(
      (
        await act("cancellation.set", {
          role: "applicant",
          record: { status: "COOLING" },
        })
      ).status,
      409,
    );
    assert.equal(
      (
        await act("cancellation.set", {
          role: "reviewer",
          record: { status: "REVOKED" },
        })
      ).status,
      403,
    );
    assert.equal((await post("context", { advanceDays: 16 })).status, 200);
    assert.equal(
      (await state()).documents.cancellation.value.status,
      "CANCELLED",
    );
    assert.equal(
      (
        await act("cancellation.set", {
          role: "applicant",
          record: { status: "REVOKED" },
        })
      ).status,
      409,
    );
    assert.equal((await post("context", { fault: "unavailable" })).status, 200);
    assert.equal((await act("binding.submit", { device: "FAIL" })).status, 503);
    await post("context", { fault: "none" });
    await post("snapshots/restore", { id: snapshot });
    s = await state();
    assert.equal(s.documents.orders.value.length, 0);
    assert.equal(s.documents.cancellation.value, null);
    assert(s.documents.devices.value.some((x) => x.id === "TEST-001"));
    assert.equal(s.context.offset, 0);
    await stop();
    await start();
    s = await state();
    assert(s.documents.devices.value.some((x) => x.id === "TEST-001"));
    assert(s.snapshots.some((x) => x.id === snapshot));
    await post("reset");
    s = await state();
    assert(!s.documents.devices.value.some((x) => x.id === "TEST-001"));
    assert(s.snapshots.some((x) => x.id === snapshot));
  } finally {
    if (child?.exitCode === null) await stop();
    rmSync(dir, { recursive: true, force: true });
  }
});
