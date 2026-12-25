import d365ProductGroups from "../../../src/mock/general-config/d365-product-groups.json" with { type: "json" };
import {Exports} from '../../packages/business/exports.mjs';
import {DEMO_ACCOUNT} from '../../packages/business/auth.mjs';
import { scenarios, applyScenario } from "../../packages/scenarios/index.mjs";
import http from "node:http";
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { Business, fail } from "../../packages/business/core.mjs";
const root = new URL("../../", import.meta.url);
const d365GroupIds = new Set(d365ProductGroups.map(({ id }) => id));
const d365Divisions = new Set(d365ProductGroups.map(({ division }) => division));

function validateDivisionMappings(value) {
  if (!Array.isArray(value?.divisions) || !value.assignments ||
      typeof value.assignments !== "object" || Array.isArray(value.assignments)) {
    fail("事业部映射数据格式错误");
  }
  const ids = new Set();
  const names = new Set();
  const mappedSources = new Set();
  for (const row of value.divisions) {
    const sources = row?.sourceDivisions;
    if (typeof row?.id !== "string" || !row.id ||
        typeof row.name !== "string" || !row.name || row.name !== row.name.trim() ||
        row.name.length > 80 || !Array.isArray(sources) || !sources.length ||
        new Set(sources).size !== sources.length || sources.some((name) => !d365Divisions.has(name))) {
      fail("事业部名称或 D365 事业部无效");
    }
    if (ids.has(row.id) || names.has(row.name)) fail("事业部映射重复");
    ids.add(row.id);
    names.add(row.name);
    for (const source of sources) {
      if (mappedSources.has(source)) fail(`「${source}」已被其他事业部映射`);
      mappedSources.add(source);
    }
  }
  for (const [groupId, divisionId] of Object.entries(value.assignments)) {
    if (!d365GroupIds.has(groupId) || !ids.has(divisionId)) fail("D365 产品组或关联事业部无效");
  }
}
const runtime = fileURLToPath(new URL("data/runtime/", root));
mkdirSync(runtime, { recursive: true });
const business = new Business(
  runtime + "prototype.sqlite",
);
const exportsService=new Exports(business);
const streams = new Set();
let serial = 0;
function accountCancellation(tenant,user){
 const local=business.read(tenant,'cancellation:'+user);
 if(local.value&&['COOLING','CANCELLED'].includes(local.value.status))return {...local,tenant};
 const related=business.db.prepare("SELECT tenant,value,revision FROM documents WHERE key=?").all('cancellation:'+user).find(row=>['COOLING','CANCELLED'].includes(JSON.parse(row.value)?.status));
 return related?{tenant:related.tenant,value:JSON.parse(related.value),revision:related.revision}:{...local,tenant};
}
function cancellationState() {
  const context = business.meta("context");
  const record = accountCancellation(context.tenant,context.user||"demo-user");
  return {user: context.user || "demo-user", revision: record.revision, status: record.value?.status || "NORMAL"};
}
function broadcast(source = "system") {
  serial++;
  const context = business.meta("context");
  for (const s of streams)
    s.write(
      "data: " +
        JSON.stringify({
          serial,
          source,
          context,
          epoch: business.meta("epoch"),
          cancellation: cancellationState(),
        }) +
        "\n\n",
    );
}
function json(res, code, data) {
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data ?? null));
}
const canonical = {
  ms_shared_messages: "messages",
  ms_devices: "devices",
  ms_audit_events: "auditEvents",
  ms_role_management_demo: "roles",
  mysany_cancel: "cancellation",
};
function keyOf(key) {
  return canonical[key] || "legacy:" + key;
}
function getValue(tenant, key, a) {
  if (key === "tenants") return business.read(tenant, "tenants", []);
  if (key === "ms_devices" && a) {
    const record = business.read(tenant, "devices");
    return {
      ...record,
      value: business.visibleDevices(tenant, a.user, a.role),
    };
  }
  if (key === "ms_audit_events" && a) {
    const record = business.read(tenant, "auditEvents");
    const visible = new Set(
      business.visibleDevices(tenant, a.user, a.role).map((x) => x.id),
    );
    const reads = business.read(tenant, "auditRead:" + a.user, {}).value;
    return {
      ...record,
      value: record.value
        .filter((x) => visible.has(x.device))
        .map((x) => ({ ...x, fresh: reads[x.id] === true ? false : x.fresh })),
    };
  }

  if (key === "admin.customer.account.rows") {
    const stored = business.read(tenant, keyOf(key));
    if (!stored.revision) return stored;
    const sample = stored.value[0] || {};
    const users = business.read(tenant, "users", []).value;
    const projected = users.filter(u=>accountCancellation(tenant,u.id).value?.status!=='CANCELLED').map((u) => ({
      ...sample,
      ...stored.value.find((x) => x.id === "unified:" + u.id),
      id: "unified:" + u.id,
      userId: u.id,
      tenantId: tenant,
      alias: u.name,
      loginName: u.loginAccount || u.username || u.name,
      contactPhone: u.phone,
      email: u.email || "",
      crmBindList: stored.value.find(x=>x.id==='unified:'+u.id)?.crmBindList || [],
      lockStatusCode: business.read(tenant,'cancellation:'+u.id).value?.status==='CANCELLED'?'CANCELLED':(u.status||'UNLOCK'),
      adoptTotal: business.read(tenant, "devices", []).value.length,
    }));
    return {
      revision: stored.revision,
      value: [
        ...projected,
        ...stored.value.filter((x) => !x.id.startsWith("unified:")),
      ],
    };
  }
  if (key === "ms_user_management_demo") {
    const users = business.read(tenant, "users");
    return {
      value: {
        users: users.value,
        invites: business.read(tenant, "invites", []).value,
      },
      revision: users.revision,
    };
  }
  if (key === "mysany.cancelPrototype.v1")
    return accountCancellation(tenant,a?.user||business.meta("context").user||"demo-user");
  return business.read(tenant, keyOf(key));
}
function validateLegacy(key, previous, value) {
  if (
    ["devices", "roles", "users", "auditEvents"].includes(key) &&
    !Array.isArray(value)
  )
    fail("数据结构必须为数组");
  if (
    key === "devices" &&
    value.some(
      (x) => !x.id || !Array.isArray(x.stops) || !Array.isArray(x.maintenance),
    )
  )
    fail("设备数据格式错误");
  if (key === "auditEvents") {
    for (const row of value) {
      if (!["待处理", "已处理", "已忽略"].includes(row.status))
        fail("审核状态无效");
      const old = previous?.find((x) => x.id === row.id);
      if (old && old.status !== "待处理" && old.status !== row.status)
        fail("审核事件已处置，不能重复处理", 409);
    }
  }
}
function saveValue(tenant, key, value, revision, body, init = false) {
  const actual = keyOf(key);
  if (key === "admin.general-config.division-mapping") validateDivisionMappings(value);
  if(key==='ms_tenant_management_demo'&&!init){
    const previous=business.read(tenant,actual).value;
    if(previous?.tenant?.ownerId&&value?.tenant?.ownerId&&previous.tenant.ownerId!==value.tenant.ownerId){
      const tenants=business.read(tenant,'tenants').value;const current=tenants?.find(t=>t.id===tenant);
      if(current){current.creatorId??='demo-user';current.ownerId=value.tenant.ownerId;business.write(tenant,'tenants',tenants);}
    }
  }

  if (key === "mysany.cancelPrototype.v1") {
    if (init) return getValue(tenant, key);
    return {
      value: business.mutate({
        ...body,
        tenant:accountCancellation(tenant,business.meta("context").user||"demo-user").tenant,
        action: "cancellation.set",
        record: value,
      }),
      revision: accountCancellation(tenant,business.meta("context").user||"demo-user").revision,
    };
  }
  if (key === "ms_user_management_demo") {
    if (!value || !Array.isArray(value.users) || !Array.isArray(value.invites))
      fail("用户数据格式错误");
    return business.transaction(() => {
      const written = business.write(tenant, "users", value.users, revision);
      business.write(tenant, "invites", value.invites);
      return { value, revision: written.revision };
    });
  }
  const a = business.actor(body);
  const previous = business.read(tenant, actual);
  if (key === "ms_devices" && Array.isArray(value)) {
    const allowed = new Set(
      business.visibleDevices(tenant, a.user, a.role).map((x) => x.id),
    );
    if (value.some((x) => !allowed.has(x.id))) fail("无此设备数据权限", 403);
    value = [
      ...value,
      ...(previous.value || []).filter((x) => !allowed.has(x.id)),
    ];
  }
  let auditReceipts;
  if (key === "ms_audit_events" && Array.isArray(value)) {
    if (revision !== undefined && revision !== previous.revision)
      fail("数据已修改，请刷新后重试", 409);
    const allowed = new Set(
      business.visibleDevices(tenant, a.user, a.role).map((x) => x.id),
    );
    if (value.some((x) => !allowed.has(x.device)))
      fail("无此审核事件权限", 403);
    const reads = business.read(tenant, "auditRead:" + a.user, {}).value;
    for (const row of value) {
      if (row.fresh === false) reads[row.id] = true;
      const old = previous.value?.find((x) => x.id === row.id);
      if (old) row.fresh = old.fresh;
    }
    auditReceipts=reads;
    value = [
      ...value,
      ...(previous.value || []).filter((x) => !allowed.has(x.device)),
    ];
  }
  validateLegacy(actual, previous.value, value);
  return business.transaction(() => {
    const result = business.write(tenant, actual, value, revision);
    if(auditReceipts)business.write(tenant,"auditRead:"+a.user,auditReceipts);
    if (key === "admin.customer.account.rows" && Array.isArray(value)) {
      const users = business.read(tenant, "users").value;
      for (const row of value.filter((x) => x.id.startsWith("unified:"))) {
        const user = users.find((x) => x.id === row.userId);
        if (user)
          Object.assign(user, {
            name: row.alias,
            username: row.loginName,
            phone: row.contactPhone,
            email: row.email,
            status: row.lockStatusCode,
          });
      }
      business.write(tenant, "users", users);
    }
    if (key === "admin.customer.tenantCreate.rows" && Array.isArray(value)) {
      const tenants = business.read(tenant, "tenants").value;
      for (const row of value) {
        if (!tenants.some((x) => x.id === row.id))
          tenants.push({
            id: row.id,
            name: row.companyName,
            type: row.tenantType,
            status: "active",
          });
      }
      business.write(tenant, "tenants", tenants);
    }
    if (key === "ms_tenant_management_demo" && value?.tenant) {
      const tenants = business.read(tenant, "tenants").value;
      const row = tenants.find((x) => x.id === tenant);
      if (row)
        Object.assign(row, {
          name: value.tenant.companyName,
          contact: value.tenant.contactName,
          phone: value.tenant.contactPhone,
        });
      business.write(tenant, "tenants", tenants);
    }
    return result;
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const origin = req.headers.origin;
  if (origin && !/^http:\/\/(127\.0\.0\.1|localhost):(5183|5193)$/.test(origin))
    return json(res, 403, { error: "仅限本地原型访问" });
  if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }
  try {
    const tenant =
      url.searchParams.get("tenant") || business.meta("context").tenant;
    if (req.method === "GET" && url.pathname === "/api/events") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      res.write(
        "data: " +
          JSON.stringify({
            serial,
            source: "initial",
            context: business.meta("context"),
            epoch: business.meta("epoch"),
          cancellation: cancellationState(),
          }) +
          "\n\n",
      );
      streams.add(res);
      const timer = setInterval(() => res.write(": heartbeat\n\n"), 15000);
      req.on("close", () => {
        clearInterval(timer);
        streams.delete(res);
      });
      return;
    }
    if(req.method==='GET' && url.pathname==='/api/context')return json(res,200,{context:business.meta('context'),epoch:business.meta('epoch'),credentials:business.credentials(),cancellation:cancellationState()});
    if (req.method === "GET" && url.pathname === "/api/state") {
      if (!["personal", "enterprise", "agent", "multi"].includes(tenant))
        fail("租户不存在");
      return json(res, 200, business.state(tenant));
    }
    if (req.method === "GET" && url.pathname === "/api/scenarios")
      return json(res, 200, scenarios);
    if (req.method === "GET" && url.pathname === "/api/versions") {
      const cwd = fileURLToPath(root);
      const log = execFileSync(
        "git",
        ["log", "-20", "--format=%h%x09%aI%x09%s"],
        { cwd, encoding: "utf8" },
      )
        .trim()
        .split("\n")
        .filter(Boolean)
        .map((x) => {
          const [id, date, ...title] = x.split("\t");
          return { id, date, title: title.join("\t") };
        });
      return json(res, 200, log);
    }
    if (req.method === "GET" && url.pathname === "/api/version-diff") {
      const ref = url.searchParams.get("ref");
      if (!/^[a-f0-9]{7,40}$/.test(ref || "")) fail("版本号无效");
      const output = execFileSync(
        "git",
        [
          "diff",
          "--no-ext-diff",
          "--stat",
          "--patch",
          "--unified=2",
          ref,
          "HEAD",
          "--",
          "apps",
          "packages",
          "services",
        ],
        {
          cwd: fileURLToPath(root),
          encoding: "utf8",
          maxBuffer: 8 * 1024 * 1024,
        },
      );
      return json(res, 200, { ref, diff: output || "与当前提交无差异" });
    }
    if (req.method === "POST" && url.pathname.startsWith("/api/")) {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 8 * 1024 * 1024) fail("请求过大", 413);
      }
      const body = JSON.parse(raw || "{}");
      if(url.pathname.startsWith('/api/exports/')){
        const op=url.pathname.split('/').pop();
        const methods={view:'view',contact:'contact',pack:'pack',notify:'notify',issue:'issue',claim:'claim',cleanup:'cleanup',simulate:'simulate',preview:'preview',sms:'sms',email:'email','sms-code':'smsCode','claim-view':'claimView','claim-pack':'claimPack'};
        business.tick();exportsService.tick();
        if(op==='download'){
          const file=exportsService.download(body);res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':`attachment; filename="${file.name}"`});return res.end(file.data);
        }
        if(!methods[op])fail('接口不存在',404);
        return json(res,200,exportsService[methods[op]](body));
      }
      const a = business.actor(body);
      if(['app','pc'].includes(a.client)&&['/api/storage','/api/action'].includes(url.pathname)){
        const cancellation=accountCancellation(a.tenant,a.user).value;
        const closed=(business.read(a.tenant,'tenants',[]).value||[]).some(t=>t.id===a.tenant&&t.status==='cancelled');
        const cancellationRead=url.pathname==='/api/storage'&&body.key==='mysany.cancelPrototype.v1'&&body.op==='read';
        const tenantRead=url.pathname==='/api/storage'&&body.key==='tenants'&&body.op==='read';
        if((cancellation?.status==='CANCELLED'||closed)&&!cancellationRead&&!tenantRead)fail('账号或租户已注销，仅可访问独立数据领取',403);
        if(cancellation?.status==='COOLING'&&((url.pathname==='/api/action'&&body.action!=='cancellation.set')||(url.pathname==='/api/storage'&&body.op==='write'&&body.key!=='mysany.cancelPrototype.v1')))fail('冷静期仅允许注销处理及数据下载',403);
      }

      if(body.epoch!==undefined&&body.epoch!==business.meta('epoch')&&['/api/action','/api/storage'].includes(url.pathname)&&body.op!=='read')fail('演示场景已恢复或重置，请刷新后重试',409);
      if (
        business.meta("context").fault === "latency" &&
        !["/api/context", "/api/reset"].includes(url.pathname)
      )
        await new Promise((r) => setTimeout(r, 1500));
      let result;
      if(url.pathname==='/api/auth/login'){result=business.login(body);}
      else if (url.pathname === "/api/action") {
        result = business.mutate(body.action==='cancellation.set'?{...body,tenant:accountCancellation(a.tenant,a.user).tenant}:body);
      } else if (url.pathname === "/api/storage") {
        if (
          typeof body.key !== "string" ||
          body.key.length > 180 ||
          (!/^(ms_|mysany\.|admin\.|pc\.|workflow:|system-)/.test(body.key) &&
            !(body.key === "tenants" && body.op === "read"))
        )
          fail("存储键无效");
        business.seed(a.tenant);
        const current = getValue(a.tenant, body.key, a);
        if (body.op === "read") return json(res, 200, current);
        if (body.op === "init") {
          if (current.revision) return json(res, 200, current);
          saveValue(a.tenant, body.key, body.value, 0, body, true);
          result = getValue(a.tenant, body.key, a);
          return json(res,200,result); // 默认数据初始化不触发其他页面刷新。
        } else {
          business.permit(
            a,
            body.key.startsWith("admin.") ||
              body.key.startsWith("workflow:") ||
              body.key.startsWith("system-")
              ? ["reviewer", "owner"]
              : [
                    "ms_user_management_demo",
                    "ms_role_management_demo",
                    "ms_tenant_management_demo",
                    "ms_org_management_demo",
                  ].includes(body.key)
                ? ["editor", "reviewer", "owner"]
                : ["applicant", "editor", "reviewer", "owner"],
          );
          if(body.revision===current.revision && JSON.stringify(body.value)===JSON.stringify(current.value))return json(res,200,current);
          if (business.meta("context").fault === "unavailable")
            fail("模拟服务不可用", 503);
          result = saveValue(
            a.tenant,
            body.key,
            body.value,
            body.revision,
            body,
          );
          business.log(a.tenant, a.role, "保存 " + body.key);
        }
      } else if (url.pathname === "/api/scenarios/apply") {
        applyScenario(business, body.id);
        result = { ok: true };
      } else if (url.pathname === "/api/context") {
        business.context(body);
        result = business.meta("context");
      } else if (url.pathname === "/api/reset") {
        business.reset();
        result = business.state("personal");
      } else if (url.pathname === "/api/snapshots") {
        result = { id: business.snapshot(body.name) };
      } else if (url.pathname === "/api/snapshots/restore") {
        business.restore(body.id);
        result = business.state(business.meta("context").tenant);
      } else if (url.pathname === "/api/snapshots/delete") {
        business.db.prepare("DELETE FROM snapshots WHERE id=?").run(body.id);
        result = { ok: true };
      } else fail("接口不存在", 404);
      json(res, 200, result);
      broadcast(body.session || body.client);
      return;
    }
    if (req.method === "GET") {
      const files = {
        "/": "apps/portal/index.html",
        "/portal.js": "apps/portal/portal.js",
        "/portal.css": "apps/portal/portal.css",
        "/claim.html":"apps/portal/claim.html",
        "/claim.js":"apps/portal/claim.js",
        "/claim.css":"apps/portal/claim.css",
        "/center.html": "apps/portal/center.html",
        "/center.js": "apps/portal/center.js",
        "/center.css": "apps/portal/center.css",
      };
      const path = files[url.pathname];
      if (path) {
        res.writeHead(200, {
          "Content-Type": path.endsWith(".js")
            ? "text/javascript"
            : path.endsWith(".css")
              ? "text/css"
              : "text/html; charset=utf-8",
        });
        return res.end(readFileSync(new URL(path, root)));
      }
    }
    fail("资源不存在", 404);
  } catch (e) {
    json(res, e.status || 400, { error: e.message });
  }
});
const ticker = setInterval(() => {
  const before = business.db.prepare("SELECT COUNT(*) AS n FROM audit").get().n;
  business.tick();
  exportsService.tick();
  if (before !== business.db.prepare("SELECT COUNT(*) AS n FROM audit").get().n)
    broadcast();
}, 1000);
server.listen(Number(process.env.PORT || 5193), "127.0.0.1");
function close() {
  clearInterval(ticker);
  for (const stream of streams) stream.end();
  server.close(() => {
    business.close();
    process.exit();
  });
}
process.on("SIGTERM", close);
process.on("SIGINT", close);
