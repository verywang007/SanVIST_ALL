import { test } from "node:test";
import assert from "node:assert/strict";
import { Business } from "../../packages/business/core.mjs";
function fixture() {
  const b = new Business(":memory:");
  b.seed("personal");
  const act = (action, body = {}) =>
    b.mutate({
      client: "portal",
      role: "owner",
      tenant: "personal",
      action,
      ...body,
    });
  return { b, act };
}
test("个人设备范围限制、任务指派不授予设备权限", () => {
  const { b, act } = fixture();
  try {
    const devices = b.read("personal", "devices").value;
    const person = act("user.save", {
      name: "受限机手",
      deviceScope: "2",
      assignedDevices: [devices[0].id],
    });
    b.context({ user: person.id });
    assert.deepEqual(
      b.visibleDevices("personal", person.id, "applicant").map((x) => x.id),
      [devices[0].id],
    );
    assert.throws(
      () =>
        act("device.update", {
          role: "editor",
          id: devices[1].id,
          alias: "越权修改",
        }),
      (e) => e.status === 403,
    );
    act("task.create", {
      device: devices[1].id,
      assignee: person.id,
      title: "仅任务上下文",
    });
    assert.equal(
      b.visibleDevices("personal", person.id, "applicant").length,
      1,
    );
    assert.equal(b.state("personal").documents.tasks.value.length, 1);
  } finally {
    b.close();
  }
});
test("注销按用户隔离，客户可撤销后管申请，后管不能撤销 APP 申请", () => {
  const { b, act } = fixture();
  try {
    act("cancellation.set", {
      role: "reviewer",
      record: { status: "COOLING", reason: "电话代客" },
    });
    assert.equal(b.read("personal", "cancellation").value.source, "MANUAL");
    act("cancellation.set", {
      role: "applicant",
      record: { status: "REVOKED" },
    });
    const user = act("user.save", { name: "第二用户" });
    b.context({ user: user.id });
    assert.equal(b.read("personal", "cancellation").value, null);
    act("cancellation.set", {
      role: "applicant",
      record: { status: "COOLING" },
    });
    assert.throws(
      () =>
        act("cancellation.set", {
          role: "reviewer",
          record: { status: "REVOKED" },
        }),
      (e) => e.status === 403,
    );
    b.context({ advanceDays: 16 });
    assert.equal(b.read("personal", "cancellation").value.status, "CANCELLED");
    b.context({ user: "demo-user" });
    assert.equal(b.read("personal", "cancellation").value.status, "REVOKED");
  } finally {
    b.close();
  }
});
test("工单状态闭环、消息按用户阅读、快照恢复与重置", () => {
  const { b, act } = fixture();
  try {
    const device = b.read("personal", "devices").value[0].id;
    const order = act("order.create", { device, type: "我要开机" });
    assert.throws(
      () => act("order.create", { device, type: "我要开机" }),
      (e) => e.status === 409,
    );
    act("order.advance", { id: order.id });
    act("order.advance", { id: order.id });
    assert.throws(
      () => act("order.advance", { id: order.id }),
      (e) => e.status === 409,
    );
    const m = b.read("personal", "messages").value[0];
    act("message.read", { id: m.id });
    assert.deepEqual(b.read("personal", "messages").value[0].readBy, [
      "demo-user",
    ]);
    const id = b.snapshot("完成工单");
    b.reset();
    assert.equal(b.read("personal", "orders").value.length, 0);
    b.restore(id);
    assert.equal(b.read("personal", "orders").value[0].status, "completed");
  } finally {
    b.close();
  }
});
