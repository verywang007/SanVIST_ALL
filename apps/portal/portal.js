const $ = (s) => document.querySelector(s);
const apps = {
  app: { label: "APP 端", url: "http://127.0.0.1:5181", directory: "/" },
  pc: { label: "PC 端", url: "http://127.0.0.1:5182", directory: "/scenes" },
  admin: { label: "后管端", url: "http://127.0.0.1:5183", directory: "/directory" },
};
const session = crypto.randomUUID();
let view = new URLSearchParams(location.search).get("view") || "app",
  state;
let prototypeView=apps[view]||view==='all'?view:'app';
for (const [key, app] of Object.entries(apps)) {
  const section = document.createElement("section");
  section.className = "frame " + key;
  section.dataset.app = key;
  const h = document.createElement("h2");
  h.textContent = app.label;
  const toolbar=document.createElement('div');toolbar.className='frame-toolbar';
  const workbench=document.createElement('button');workbench.type='button';workbench.className='frame-workbench';workbench.textContent='工作台';
  workbench.title='查看'+app.label+'的全部场景目录';workbench.setAttribute('aria-label',app.label+'工作台：场景目录');
  workbench.onclick=()=>openWorkbench(key);
  toolbar.append(h,workbench);section.append(toolbar);
  for (const m of ["original"]) {
    const frame = document.createElement("iframe");
    frame.dataset.mode = m;
    frame.title = app.label + "原型";
    frame.dataset.src = app.url;
    frame.hidden = m !== "original";
    frame.addEventListener('load',()=>{
      delete frame.dataset.currentUrl;
      frame.contentWindow?.postMessage({type:'sanvist:location-request'}, app.url);
    });
    if(key==='app')frame.addEventListener('load',()=>{frame.dataset.ready='1';syncPrototypeDisplay();});
    section.append(frame);
  }
  $("#frames").append(section);
}
// 只接受对应端 iframe 上报的同源地址。
window.addEventListener('message',event=>{
  if(event.data?.type!=='sanvist:location'||typeof event.data.url!=='string')return;
  for(const [key,app] of Object.entries(apps)){
    const frame=document.querySelector(`[data-app="${key}"]`).querySelector('iframe[data-mode="original"]');
    if(event.source!==frame.contentWindow||event.origin!==app.url)continue;
    try{if(new URL(event.data.url).origin===app.url)frame.dataset.currentUrl=event.data.url;}catch{}
  }
});
function currentFrameUrl(frame,fallback){
  try{return frame.contentWindow.location.href||frame.dataset.currentUrl||frame.src||fallback;}
  catch{return frame.dataset.currentUrl||frame.src||fallback;}
}
function activateFrames(){for(const section of document.querySelectorAll('[data-app]'))if(!section.hidden)for(const frame of section.querySelectorAll('iframe'))if(!frame.hidden&&!frame.getAttribute('src'))frame.src=frame.dataset.src;}
function updateModeButtons(){
 $('#original').classList.toggle('active',Boolean(apps[view])||view==='all');
 $('#business').classList.toggle('active',view==='shared');
}
function openWorkbench(key){
 const panel=document.querySelector(`[data-app="${key}"]`);
 const original=panel.querySelector('iframe[data-mode="original"]');
 for(const frame of panel.querySelectorAll('iframe'))frame.hidden=frame!==original;
 original.src=apps[key].url+'/#'+apps[key].directory;
 updateModeButtons();
}
function syncPrototypeDisplay(){
 const panel=document.querySelector('[data-app="app"]');
 for(const frame of panel.querySelectorAll('iframe'))if(frame.dataset.ready==='1')frame.contentWindow?.postMessage({type:'sanvist:prototype-ui',hidden:view==='all'},apps.app.url);
}
window.addEventListener('message',event=>{
 if(event.data?.type!=='sanvist:prototype-ui-request'||!/^http:\/\/(127\.0\.0\.1|localhost):5181$/.test(event.origin))return;
 const frames=[...document.querySelectorAll('[data-app="app"] iframe')];
 if(frames.some(frame=>frame.contentWindow===event.source))event.source.postMessage({type:'sanvist:prototype-ui',hidden:view==='all'},event.origin);
});
function show(next) {
  if(!['app','pc','admin','all','manage','shared'].includes(next))next='app';
  view = next;
  $("#frames").classList.toggle("single-view",Boolean(apps[next]));
  if(apps[next]||next==='all')prototypeView=next;
  $('#shared').hidden=next!=='shared';
  if(next==='shared'){
    const frame=$('#shared-frame');if(!frame.getAttribute('src'))frame.src=frame.dataset.src;
  }
  $("#frames").hidden = next === "manage" || next === "shared";
  $("#manage").hidden = next !== "manage";
  for (const el of document.querySelectorAll("[data-app]"))
    el.hidden = next !== "all" && el.dataset.app !== next;
  for (const b of document.querySelectorAll("[data-view]"))
    b.classList.toggle("active", b.dataset.view === next);
  $("#independent").disabled = !apps[next] && next!=="shared";
  updateModeButtons();
  activateFrames();
  syncPrototypeDisplay();
}
function openSharedBusiness(tab){
 const allowed=['overview','devices','bindings','users','tenants','roles','cancellation','orders','warnings','tasks','messages'];
 if(!allowed.includes(tab))tab='overview';
 $('#shared-frame').src='/center.html?client=portal&tab='+encodeURIComponent(tab);
 show('shared');
}
window.addEventListener('message',event=>{
 if(event.data?.type!=='sanvist:open-business')return;
 const trusted=Object.entries(apps).some(([key,app])=>event.origin===app.url && event.source===document.querySelector(`[data-app="${key}"]`).querySelector('iframe[data-mode="original"]').contentWindow);
 if(trusted)openSharedBusiness(event.data.tab);
});
function setMode(next) {
 show(next==='business'?'shared':prototypeView);
}
for (const b of document.querySelectorAll("[data-view]"))
  b.onclick = () => show(b.dataset.view);
$("#original").onclick = () => setMode("original");
$("#business").onclick = () => setMode("business");
$("#independent").onclick = () => {
  if(view==='shared'){window.open(currentFrameUrl($('#shared-frame'),'/center.html?client=portal'),'_blank','noopener');return;}
  if (apps[view])
    window.open(
      currentFrameUrl([...document.querySelector(`[data-app="${view}"]`).querySelectorAll('iframe')].find(frame=>!frame.hidden), apps[view].url),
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
    $("#identity").value = state.context.identity;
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
$("#user").onchange = async () => {
  const frame = document.querySelector('[data-app="app"] iframe[data-mode="original"]');
  const currentUrl = frame.getAttribute('src') ? currentFrameUrl(frame, apps.app.url) : null;
  const result = await post("context", { user: $("#user").value });
  // iframe 的 src 不会跟随内部路由变化，使用切换前上报的完整地址刷新。
  if (result && currentUrl) {
    frame.dataset.currentUrl = currentUrl;
    frame.src = currentUrl;
  }
};
$("#identity").onchange = () => post("context", { identity: $("#identity").value });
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
// 全部嵌入页面共用这一条实时连接，避免占满浏览器同源连接池。
const subscribers=new Map();
window.addEventListener('message',event=>{
 if(event.data?.type==='sanvist:subscribe' && /^http:\/\/(127\.0\.0\.1|localhost):518[0-3]$/.test(event.origin) && event.source && event.source!==window)subscribers.set(event.source,event.origin);
});
let refreshTimer;
const events = new EventSource("/api/events");
events.onmessage = event => {
  const update=JSON.parse(event.data);
  for(const[target,origin]of subscribers){try{target.postMessage({type:'sanvist:event',payload:update},origin);}catch{subscribers.delete(target);}}
  $("#connection").textContent = "共享服务已连接";
  clearTimeout(refreshTimer);refreshTimer=setTimeout(refresh,150);
};
events.onerror = () => {
  $("#connection").textContent = "连接中断，正在重连";
};
show(view);
if(view==='shared'&&new URLSearchParams(location.search).has('tab'))openSharedBusiness(new URLSearchParams(location.search).get('tab'));
await refresh();
await versions();

$("#apply-scenario").onclick = () => {
  if (confirm("在当前业务数据中添加此演示场景？"))
    post("scenarios/apply", { id: $("#scenario").value });
};

$('#simulate-export').onclick=async()=>{
 try{const r=await fetch('/api/exports/simulate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client:'portal',admin:true,outcome:$('#export-outcome').value,cleanupFailure:$('#export-cleanup-fail').checked})});const data=await r.json();if(!r.ok)throw Error(data.error);$('#feedback').textContent='已创建模拟打包任务，请到各端查看结果';}catch(e){$('#feedback').textContent=e.message;}
};
