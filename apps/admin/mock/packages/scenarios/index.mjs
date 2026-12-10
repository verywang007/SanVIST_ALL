export const scenarios = [
  { id: "binding", name: "绑定待审核" },
  { id: "withdrawn", name: "撤销后审核冲突" },
  { id: "cooling", name: "注销冷静期" },
  { id: "service", name: "服务处理中" },
];
export function applyScenario(business, id) {
  if (!scenarios.some((x) => x.id === id)) throw new Error("演示场景不存在");
  const context = business.meta("context");
  const act = (action, body = {}) =>
    business.mutate({
      action,
      ...body,
      tenant: context.tenant,
      client: "portal",
      role: "owner",
    });
  if (["binding", "withdrawn"].includes(id)) {
    const request = act("binding.submit", { device: "DEMO-" + Date.now() });
    if (id === "withdrawn") act("binding.withdraw", { id: request.id });
  }
  if (id === "cooling")
    act("cancellation.set", {
      record: { status: "COOLING", reason: "演示冷静期" },
    });
  if (id === "service") {
    const device = business.read(context.tenant, "devices").value[0];
    if (!device) throw new Error("请先绑定设备");
    const order = act("order.create", { device: device.id, type: "维修" });
    act("order.advance", { id: order.id });
  }
  business.log(context.tenant, "portal", "载入场景 " + id);
}
