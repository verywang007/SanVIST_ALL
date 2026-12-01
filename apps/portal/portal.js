const $ = (s) => document.querySelector(s);
const apps = {
  app: { label: "APP 端", url: "http://127.0.0.1:5181" },
  pc: { label: "PC 端", url: "http://127.0.0.1:5182" },
  admin: { label: "后管端", url: "http://127.0.0.1:5183" },
};
const session = crypto.randomUUID();
let view = new URLSearchParams(location.search).get("view") || "app",
  mode = "original",
  state;
for (const [key, app] of Object.entries(apps)) {
  const section = document.createElement("section");
  section.className = "frame " + key;
  section.dataset.app = key;
  const h = document.createElement("h2");
  h.textContent = app.label;
  section.append(h);
  for (const m of ["original", "business"]) {
    const frame = document.createElement("iframe");
    frame.dataset.mode = m;
    frame.title = app.label + (m === "business" ? "共享业务" : "原型");
    frame.dataset.src = m === "original" ? app.url : app.url + "/#/unified";
    frame.hidden = m !== "original";
    section.append(frame);
  }
  $("#frames").append(section);
}
function activateFrames(){for(const section of document.querySelectorAll('[data-app]'))if(!section.hidden)for(const frame of section.querySelectorAll('iframe'))if(!frame.hidden&&!frame.getAttribute('src'))frame.src=frame.dataset.src;}
function show(next) {
  view = next;
  $("#frames").hidden = next === "manage";
  $("#manage").hidden = next !== "manage";
  for (const el of document.querySelectorAll("[data-app]"))
    el.hidden = next !== "all" && el.dataset.app !== next;
  for (const b of document.querySelectorAll("[data-view]"))
    b.classList.toggle("active", b.dataset.view === next);
  $("#independent").disabled = !apps[next];
  activateFrames();
}
function setMode(next) {
  mode = next;
  for (const frame of document.querySelectorAll("iframe"))
    frame.hidden = frame.dataset.mode !== next;
  $("#business").classList.toggle("active", next === "business");
  $("#original").classList.toggle("active", next === "original");
  activateFrames();
}
for (const b of document.querySelectorAll("[data-view]"))
  b.onclick = () => show(b.dataset.view);
$("#original").onclick = () => setMode("original");
$("#business").onclick = () => setMode("business");
$("#independent").onclick = () => {
  if (apps[view])
    window.open(
      apps[view].url + (mode === "business" ? "/#/unified" : ""),
      "_blank",
      "noopener",
    );
};
$("#hide").onclick = () => {
  document.body.classList.add("hidden-controls");
  $("#show").hidden = false;
};
$("#show").onclick = () => {
  document.body.classList.remove("hidden-controls");
  $("#show").hidden = true;
};
async function post(path, body = {}) {
  try {
    const r = await fetch("/api/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, client: "portal", session }),
    });
    const data = await r.json();
    if (!r.ok) throw Error(data.error);
    $("#feedback").textContent = "操作成功";
    await refresh();
    return data;
  } catch (e) {
    $("#feedback").textContent = e.message;
  }
}
async function refresh() {
  try {
    state = await (await fetch("/api/state")).json();
    $("#tenant").value = state.context.tenant;
    $("#role").value = state.context.role;
    const userSelect = $("#user");
    userSelect.replaceChildren();
    for (const u of state.documents.users.value) {
      const o = document.createElement("option");
      o.value = u.id;
      o.textContent = u.name;
      userSelect.append(o);
    }
    userSelect.value = state.context.user || "demo-user";
    $("#fault").value = state.context.fault;
    $("#now").textContent =
      "模拟时间：" + new Date(state.now).toLocaleString("zh-CN");
    $("#logs").textContent =
      state.logs
        .map((x) => `${x.created} · ${x.actor} · ${x.action}`)
        .join("\n") || "暂无记录";
    $("#status").textContent =
      `三端独立设计 · ${state.context.tenant} · 已绑定设备 ${state.documents.devices?.value.length || 0} 台 · 本地模拟环境`;
    const snapshots = $("#snapshots");
    snapshots.replaceChildren();
    for (const s of state.snapshots) {
      const el = document.createElement("article");
      const text = document.createElement("span");
      text.textContent = s.name + " · " + s.created;
      const restore = document.createElement("button");
      restore.textContent = "恢复";
      restore.onclick = () => {
        if (confirm("恢复此快照？当前业务数据将替换为快照状态。"))
          post("snapshots/restore", { id: s.id });
      };
      const remove = document.createElement("button");
      remove.textContent = "删除";
      remove.onclick = () => {
        if (confirm("删除此快照？")) post("snapshots/delete", { id: s.id });
      };
      el.append(text, restore, remove);
      snapshots.append(el);
    }
  } catch (e) {
    $("#connection").textContent = "数据中心连接失败";
  }
}
$("#tenant").onchange = () => post("context", { tenant: $("#tenant").value });
$("#user").onchange = () => post("context", { user: $("#user").value });
$("#role").onchange = () => post("context", { role: $("#role").value });
$("#fault").onchange = () => post("context", { fault: $("#fault").value });
$("#advance").onclick = () =>
  post("context", { advanceDays: Number($("#days").value) });
$("#reset").onclick = () => {
  if (
    confirm(
      "重置三端全部共享业务数据？已保存快照仍保留，浏览器外观偏好不受影响。",
    )
  )
    post("reset");
};
$("#save-snapshot").onclick = () =>
  post("snapshots", { name: $("#snapshot-name").value });
async function versions() {
  try {
    const list = await (await fetch("/api/versions")).json();
    const host = $("#versions");
    host.replaceChildren();
    for (const v of list) {
      const b = document.createElement("button");
      b.textContent = v.id + " " + v.title;
      b.onclick = async () => {
        const r = await (await fetch("/api/version-diff?ref=" + v.id)).json();
        $("#diff").textContent = r.diff || r.error;
      };
      host.append(b);
    }
  } catch {
    $("#versions").textContent = "暂无 Git 版本信息";
  }
}
const events = new EventSource("/api/events");
events.onmessage = () => {
  $("#connection").textContent = "共享服务已连接";
  refresh();
};
events.onerror = () => {
  $("#connection").textContent = "连接中断，正在重连";
};
show(view);
setMode(mode);
await refresh();
await versions();

$("#apply-scenario").onclick = () => {
  if (confirm("在当前业务数据中添加此演示场景？"))
    post("scenarios/apply", { id: $("#scenario").value });
};
