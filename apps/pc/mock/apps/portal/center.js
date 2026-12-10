const API = "http://127.0.0.1:5192";
const $ = (s) => document.querySelector(s);
const client = new URLSearchParams(location.search).get("client") || "app";
document.body.classList.add(client);
if(client==='portal')document.querySelector('h1').textContent='公共业务中心';
const session = crypto.randomUUID();
let editingUser = null;
let state,
  tab = new URLSearchParams(location.search).get("tab") || "overview";
const sections = {
  overview: "工作台",
  devices: "设备",
  bindings: "绑定审核",
  users: "用户",
  tenants: "租户",
  roles: "权限",
  cancellation: "账号注销",
  orders: "服务工单",
  warnings: "预警",
  tasks: "任务",
  messages: "消息",
};
const label = {
  pending: "待处理",
  approved: "已通过",
  rejected: "已驳回",
  withdrawn: "已撤销",
  unbound: "已解绑",
  processing: "处理中",
  completed: "已完成",
  handled: "已处理",
  ignored: "已忽略",
  COOLING: "冷静期",
  REVOKED: "已撤销",
  CANCELLED: "已注销",
  NORMAL: "未申请",
};
const escape = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (x) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        x
      ],
  );
const docs = (k) => state?.documents[k]?.value ?? [];
const role = () =>
  state.context.role === "auto"
    ? { app: "applicant", pc: "editor", admin: "reviewer", portal: "owner" }[client] || "viewer"
    : state.context.role;
const can = (roles) => roles.includes(role());
const btn = (text, action, id, roles, extra = "") =>
  `<button data-action="${action}" data-id="${escape(id)}" ${can(roles) ? "" : "disabled"} ${extra}>${text}</button>`;
function row(title, subtitle, buttons = "") {
  return `<article><div class="text"><b>${escape(title)}</b><small>${escape(subtitle)}</small></div>${buttons}</article>`;
}
function field(name, title, type = "text", value = "") {
  return `<label>${title}<input name="${name}" type="${type}" value="${escape(value)}" required maxlength="100"></label>`;
}
function select(name, title, values) {
  return `<label>${title}<select name="${name}">${values.map(([v, l]) => `<option value="${escape(v)}">${escape(l)}</option>`).join("")}</select></label>`;
}
const deviceSelect = () =>
  select(
    "device",
    "设备",
    docs("devices").map((x) => [x.id, x.alias || x.id]),
  );
function form(action, fields, title, roles) {
  return `<section class="panel"><h2>${title}</h2><form data-action="${action}">${fields}<button class="primary" ${can(roles) ? "" : "disabled"}>确认</button></form></section>`;
}
async function refresh() {
  try {
    const r = await fetch(API + "/api/state");
    if (!r.ok) throw Error("连接失败");
    state = await r.json();
    render();
  } catch (e) {
    $("#feedback").textContent = "数据中心连接失败：" + e.message;
  }
}
async function action(action, body = {}) {
  try {
    const response = await fetch(API + "/api/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        epoch:state.epoch,
        ...body,
        client,
        session,
        role: state.context.role,
        tenant: state.context.tenant,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    $("#feedback").textContent = "操作成功";
    await refresh();
  } catch (e) {
    $("#feedback").textContent = e.message;
  }
}
function render() {
  if (!state) return;
  $("#context").textContent =
    `${{ personal: "个体租户", enterprise: "企业租户", agent: "代理商租户", multi: "受邀加入其他企业租户" }[state.context.tenant]} · ${{"equipment-owner":"设备所有者","equipment-manager":"设备管理者","equipment-operator":"设备操作手","sany-agent":"三一代理商","equipment-technician":"设备维修员","sany-employee":"三一员工"}[state.context.identity]||"设备所有者"} · ${new Date(state.now).toLocaleString("zh-CN")}`;
  $("#tabs").innerHTML = Object.entries(sections)
    .map(
      ([k, v]) =>
        `<button data-tab="${k}" class="${k === tab ? "active" : ""}">${v}${k === "messages" ? " " + docs("messages").filter((x) => !x.readBy.includes(state.context.user || "demo-user")).length : ""}</button>`,
    )
    .join("");
  let html = "";
  if (tab === "overview") {
    html =
      '<h2>跨端业务工作台</h2><p>所有操作使用同一个本地业务服务；设备数、申请和通知会在其他端自动更新。</p><div class="metrics">' +
      [
        ["devices", "已绑定设备"],
        ["bindings", "绑定申请"],
        ["orders", "服务工单"],
        ["warnings", "设备预警"],
      ]
        .map(
          ([key, title]) =>
            `<div class="metric">${title}<b>${docs(key).length}</b></div>`,
        )
        .join("") +
      '</div><section class="panel"><h2>演示流程</h2><p>APP 提交绑定申请，后管审核通过，PC 与 APP 查看设备。PC 修改昵称后其他端同步更新。注销进入冷静期后，可在控制台快进时间验证到期状态。</p></section>';
  }
  if (tab === "bindings") {
    html = form(
      "binding.submit",
      field("device", "设备编号", "text", "SANY-001"),
      "设备绑定申请",
      ["applicant", "editor", "owner"],
    );
    html += docs("bindings")
      .map((x) =>
        row(
          x.device,
          label[x.status],
          x.status === "pending"
            ? btn("撤销", "binding.withdraw", x.id, [
                "applicant",
                "editor",
                "owner",
              ]) +
                btn("通过", "binding.approve", x.id, ["reviewer", "owner"]) +
                btn("驳回", "binding.reject", x.id, ["reviewer", "owner"])
            : "",
        ),
      )
      .join("");
  }
  if (tab === "devices") {
    html = "<h2>共享设备 · " + docs("devices").length + " 台</h2>";
    html += docs("devices")
      .map((x) =>
        row(
          x.alias || x.id,
          `${x.id} · ${x.type} · ${x.organization || "未分配组织"}`,
          btn("编辑昵称", "device.update", x.id, [
            "editor",
            "reviewer",
            "owner",
          ]) +
            btn("解绑", "device.unbind", x.id, ["editor", "reviewer", "owner"]),
        ),
      )
      .join("");
  }
  if (["users", "tenants", "roles"].includes(tab)) {
    const type = { users: "user", tenants: "tenant", roles: "role" }[tab];
    let fields = field("name", sections[tab] + "名称");
    if (tab === "users")
      fields +=
        field("phone", "手机号", "tel") +
        field("email", "邮箱", "email") +
        select("deviceScope", "设备范围", [
          ["0", "全部设备"],
          ["1", "组织及项目"],
          ["2", "个人设备"],
        ]) +
        field(
          "assigned",
          "设备编号，逗号分隔",
          "text",
          docs("devices")[0]?.id || "无",
        );
    if (tab === "roles")
      fields += select("deviceScope", "设备范围", [
        ["0", "全部设备"],
        ["1", "组织及项目"],
        ["2", "个人设备"],
      ]);
    if (tab === "tenants")
      fields += select("type", "租户类型", [
        ["enterprise", "企业客户"],
        ["agent", "代理商"],
      ]);
    html = form(type + ".save", fields, "新增" + sections[tab], [
      "editor",
      "reviewer",
      "owner",
    ]);
    if (tab === "users" && editingUser) {
      const user = docs("users").find(x => x.id === editingUser);
      if (user) html += form("user.update-profile",
        `<input type="hidden" name="id" value="${escape(user.id)}">` +
        field("name", "用户名称", "text", user.name) +
        field("phone", "手机号码", "tel", user.phone) +
        field("email", "邮箱", "email", user.email), "编辑用户", ["editor", "reviewer", "owner"]);
    }
    html += docs(tab)
      .map((x) =>
        row(
          x.name || x.companyName || x.id,
          tab === "users" ? [x.phone, x.email].filter(Boolean).join(" · ") : x.description || x.type || "设备范围 " + x.deviceScope,
          btn(tab === "users" ? "编辑用户" : "编辑名称", type + ".edit", x.id, [
            "editor",
            "reviewer",
            "owner",
          ]),
        ),
      )
      .join("");
  }
  if (tab === "cancellation") {
    const record = docs("cancellation");
    const status = record?.status || "NORMAL";
    html =
      '<section class="panel"><h2>账号注销 · ' +
      label[status] +
      "</h2><p>无需平台审核。提交后进入 15 天冷静期，冷静期结束系统执行注销。</p>";
    if (record?.coolingEnd)
      html += "<p>冷静期截止 " + escape(record.coolingEnd) + "</p>";
    if (status === "NORMAL" || status === "REVOKED")
      html += form(
        "cancellation.submit",
        field("reason", "注销原因"),
        "提交申请",
        ["applicant", "editor", "reviewer", "owner"],
      );
    if (status === "COOLING")
      html += btn("撤销注销", "cancellation.withdraw", "", [
        "applicant",
        "editor",
        "owner",
        ...(record.source === "MANUAL" ? ["reviewer"] : []),
      ]);
    html += "</section>";
  }
  if (tab === "orders") {
    html = form(
      "order.create",
      deviceSelect() +
        select("type", "服务类型", [
          ["维修", "维修"],
          ["保养", "保养"],
          ["我要开机", "我要开机"],
        ]),
      "创建服务工单",
      ["applicant", "editor", "owner"],
    );
    html += docs("orders")
      .map((x) =>
        row(
          x.type + " · " + x.device,
          label[x.status],
          x.status !== "completed"
            ? btn("推进处理", "order.advance", x.id, [
                "editor",
                "reviewer",
                "owner",
              ])
            : "",
        ),
      )
      .join("");
  }
  if (tab === "warnings") {
    html = form(
      "warning.create",
      deviceSelect() +
        field("title", "预警内容") +
        select("level", "等级", [
          ["high", "高"],
          ["medium", "中"],
          ["low", "低"],
        ]),
      "模拟设备预警",
      ["editor", "reviewer", "owner"],
    );
    html += docs("warnings")
      .map((x) =>
        row(
          x.title,
          `${x.device} · ${x.level} · ${label[x.status]}`,
          x.status === "pending"
            ? btn("确认处理", "warning.handled", x.id, [
                "editor",
                "reviewer",
                "owner",
              ]) +
                btn("忽略", "warning.ignored", x.id, [
                  "editor",
                  "reviewer",
                  "owner",
                ])
            : "",
        ),
      )
      .join("");
  }
  if (tab === "tasks") {
    html = form(
      "task.create",
      deviceSelect() +
        field("title", "任务名称") +
        select(
          "assignee",
          "接收人",
          docs("users").map((x) => [x.id, x.name]),
        ),
      "派发任务",
      ["editor", "reviewer", "owner"],
    );
    html += docs("tasks")
      .map((x) =>
        row(
          x.title,
          `${x.devices.join(", ")} · ${label[x.status]}${x.overdue ? " · 已超时" : ""}`,
          x.status !== "completed"
            ? btn("推进任务", "task.advance", x.id, [
                "applicant",
                "editor",
                "owner",
              ])
            : "",
        ),
      )
      .join("");
  }
  if (tab === "messages") {
    html =
      "<h2>消息中心</h2>" +
      docs("messages")
        .map((x) =>
          row(
            x.title,
            x.created,
            x.readBy.includes(state.context.user || "demo-user")
              ? '<span class="badge">已读</span>'
              : btn("标记已读", "message.read", x.id, [
                  "applicant",
                  "editor",
                  "reviewer",
                  "viewer",
                  "owner",
                ]),
          ),
        )
        .join("");
  }
  if (!html) html = "<p>暂无数据</p>";
  $("#content").innerHTML = html;
}
$("#tabs").onclick = (e) => {
  const b = e.target.closest("[data-tab]");
  if (b) {
    tab = b.dataset.tab;
    render();
  }
};
$("#content").onsubmit = (e) => {
  const form = e.target.closest("form");
  if (!form) return;
  e.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  if (values.assigned) {
    values.assignedDevices = values.assigned
      .split(",")
      .map((x) => x.trim())
      .filter((x) => x && x !== "无");
    delete values.assigned;
  }
  let name = form.dataset.action;
  if (name === "cancellation.submit") {
    name = "cancellation.set";
    values.record = { status: "COOLING", reason: values.reason };
  }
  if (name === "user.update-profile") {
    Object.assign(values, { ...docs("users").find(x => x.id === values.id), ...values });
    name = "user.save";
    editingUser = null;
  }
  action(name, values);
};
$("#content").onclick = (e) => {
  const b = e.target.closest("[data-action]");
  if (!b || b.tagName !== "BUTTON" || b.disabled) return;
  let name = b.dataset.action;
  const body = { id: b.dataset.id };
  if (name === "device.unbind" && !confirm("确认解绑设备？")) return;
  if (name === "device.update") {
    const value = prompt("新的设备昵称");
    if (value === null) return;
    body.alias = value;
  }
  if (name === "user.edit") {
    editingUser = body.id;
    render();
    return;
  }
  if (name?.endsWith(".edit")) {
    const value = prompt("新的名称");
    if (value === null) return;
    name = name.replace(".edit", ".save");
    const key = { user: "users", role: "roles", tenant: "tenants" }[
      name.split(".")[0]
    ];
    Object.assign(
      body,
      docs(key).find((x) => x.id === body.id),
      { name: value },
    );
  }
  if (name === "cancellation.withdraw") {
    name = "cancellation.set";
    body.record = { status: "REVOKED" };
  }
  if (
    name?.startsWith("warning.") &&
    ["handled", "ignored"].includes(name.split(".")[1])
  ) {
    body.status = name.split(".")[1];
    name = "warning.handle";
  }
  action(name, body);
};
let timer;
const consume=data=>{
 if(data.source==='initial')return;
 clearTimeout(timer);timer=setTimeout(()=>{if(document.activeElement?.matches('input,select'))return;refresh();},150);
};
if(window.top && window.top!==window){
 window.addEventListener('message',event=>{
  if(event.source===window.top && /^http:\/\/(127\.0\.0\.1|localhost):518[0-3]$/.test(event.origin) && event.data?.type==='sanvist:event')consume(event.data.payload);
 });
 window.top.postMessage({type:'sanvist:subscribe'},'*');
}else{
 const events=new EventSource(API+'/api/events');
 events.onmessage=event=>consume(JSON.parse(event.data));
 events.onerror=()=>{$('#feedback').textContent='共享服务连接中断，正在自动重连';};
 window.addEventListener('pagehide',()=>events.close(),{once:true});
}
document.addEventListener("focusout", () =>
  setTimeout(() => {
    if (!document.activeElement?.matches("input,select")) refresh();
  }, 250),
);
window.addEventListener("focus", refresh);
await refresh();
