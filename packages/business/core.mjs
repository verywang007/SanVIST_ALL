import {DEMO_ACCOUNT,validCredentials} from './auth.mjs';
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const seeds = JSON.parse(
  readFileSync(
    new URL("../../data/seeds/original.json", import.meta.url),
    "utf8",
  ),
);
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
export const fail = (message, status = 400) => {
  throw Object.assign(new Error(message), { status });
};
export class Business {
  constructor(path) {
    this.persistFiles = path !== ":memory:" && !process.env.SANVIST_DB;
    this.db = new DatabaseSync(path);
    this.db.exec(
      `PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS documents(tenant TEXT,key TEXT,value TEXT,revision INTEGER,PRIMARY KEY(tenant,key));CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT);CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,tenant TEXT,actor TEXT,action TEXT,created TEXT);CREATE TABLE IF NOT EXISTS snapshots(id TEXT PRIMARY KEY,name TEXT,body TEXT,created TEXT);`,
    );
    this.setMetaDefault("context", {
      tenant: "personal",
      role: "auto",
      identity: "equipment-owner",
      offset: 0,
      fault: "none",
      user: "demo-user",
    });
    this.setMetaDefault("epoch", 0);
  }
  setMetaDefault(k, v) {
    this.db
      .prepare("INSERT OR IGNORE INTO meta VALUES(?,?)")
      .run(k, JSON.stringify(v));
  }
  meta(k) {
    const value=JSON.parse(this.db.prepare("SELECT value FROM meta WHERE key=?").get(k).value);
    // 兼容已保存的上下文及旧快照；身份与权限角色分别保存。
    return k==='context'?{identity:'equipment-owner',...value}:value;
  }
  setMeta(k, v) {
    this.db
      .prepare("INSERT OR REPLACE INTO meta VALUES(?,?)")
      .run(k, JSON.stringify(v));
  }
  now() {
    return new Date(Date.now() + this.meta("context").offset);
  }
  transaction(fn) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const x = fn();
      this.db.exec("COMMIT");
      return x;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  read(tenant, key, fallback = null) {
    if (key === "cancellation")
      key += ":" + (this.meta("context").user || "demo-user");
    const x = this.db
      .prepare("SELECT value,revision FROM documents WHERE tenant=? AND key=?")
      .get(tenant, key);
    return x
      ? { value: JSON.parse(x.value), revision: x.revision }
      : { value: fallback, revision: 0 };
  }
  write(tenant, key, value, revision) {
    if (key === "cancellation")
      key += ":" + (this.meta("context").user || "demo-user");
    const previous = this.read(tenant, key);
    if (revision !== undefined && revision !== previous.revision)
      fail("数据已由其他窗口修改，请刷新后重试", 409);
    this.db
      .prepare("INSERT OR REPLACE INTO documents VALUES(?,?,?,?)")
      .run(tenant, key, JSON.stringify(value), previous.revision + 1);
    return this.read(tenant, key);
  }
  log(tenant, actor, action) {
    this.db
      .prepare("INSERT INTO audit(tenant,actor,action,created) VALUES(?,?,?,?)")
      .run(tenant, actor, action, this.now().toISOString());
  }
  actor(body) {
    const context = this.meta("context");
    const tenant = body.tenant || context.tenant;
    if (!["personal", "enterprise", "agent", "multi"].includes(tenant))
      fail("租户不存在");
    const role =
      body.role === "auto" || !body.role
        ? context.role === "auto"
          ? {
              app: "applicant",
              pc: "editor",
              admin: "reviewer",
              portal: "owner",
            }[body.client] || "viewer"
          : context.role
        : body.role;
    if (!["applicant", "editor", "reviewer", "viewer", "owner"].includes(role))
      fail("角色不存在", 403);
    return {
      tenant,
      role,
      client: body.client || "unknown",
      user: context.user || "demo-user",
    };
  }
  login(body){
    if(!validCredentials({...body,account:DEMO_ACCOUNT.account}))fail(body.mode==='otp'?'账号或验证码不正确':'账号或密码不正确',401);
    const current=this.meta('context');const tenant=body.tenant||current.tenant;
    if(!['personal','enterprise','agent','multi'].includes(tenant))fail('租户不存在');
    this.seed(tenant);const user=this.read(tenant,'users').value.find(row=>row.phone===body.account);
    if(!user)fail('账号不存在',401);
    if(user.status==='LOCK')fail('账号已锁定',403);
    const cancellation=this.read(tenant,'cancellation:'+user.id).value;
    if(cancellation?.status==='CANCELLED'||this.db.prepare("SELECT value FROM documents WHERE key=?").all('cancellation:'+user.id).some(row=>JSON.parse(row.value)?.status==='CANCELLED'))fail('账号已注销，无法登录',403);
    const context={...current,tenant,user:user.id};this.setMeta('context',context);this.log(tenant,user.id,'登录 '+body.mode);
    return{user,context,epoch:this.meta('epoch'),cancellationStatus:cancellation?.status||'NORMAL'};
  }
  credentials(){
    const context=this.meta('context');this.seed(context.tenant);
    const user=this.read(context.tenant,'users').value.find(row=>row.id===context.user);
    return {...DEMO_ACCOUNT,userId:user?.id||DEMO_ACCOUNT.userId,account:user?.phone||DEMO_ACCOUNT.account};
  }
  permit(a, roles) {
    if (!roles.includes(a.role)) fail("当前角色无此操作权限", 403);
  }
  seed(tenant) {
    const defs = {
      users: [
        {
          id: "demo-user",
          name: "演示用户",
          phone: DEMO_ACCOUNT.account,
          roles: ["管理员"],
          deviceScope: "0",
          orgs: ["5656"],
          assignedDevices: [],
        },
      ],
      tenants: [
        {
          id: tenant,
          name: {
            personal: "个体租户",
            enterprise: "企业租户",
            agent: "代理商租户",
            multi: "受邀加入其他企业租户",
          }[tenant],
          type: tenant,
          status: "active",
        },
      ],
      roles: [
        { id: "admin", name: "管理员", permissions: ["*"], deviceScope: "0" },
        {
          id: "operator",
          name: "机手",
          permissions: ["read", "tasks"],
          deviceScope: "2",
        },
      ],
      devices: structuredClone(seeds.initialDevices),
      auditEvents: structuredClone(seeds.initialEvents),
      invites: structuredClone(seeds.DEFAULT_USER_DATA.invites),
      bindings: [],
      messages: [],
      orders: [],
      warnings: [],
      tasks: [],
      cancellation: null,
    };
    defs.users = structuredClone(seeds.DEFAULT_USER_DATA.users);
    defs.users.push({
      id: "demo-user",
      name: "演示用户",
      username: DEMO_ACCOUNT.account,
      loginAccount: DEMO_ACCOUNT.account,
      prefix: "+86",
      phone: DEMO_ACCOUNT.account,
      email: "",
      roles: ["管理员"],
      deviceScope: "0",
      orgs: [],
      responsibility: "",
      created: this.now().toISOString(),
      assignedDevices: [],
      personalDevices: [],
      forcePassword: false,
    });
    defs.roles = structuredClone(seeds.DEFAULT_ROLES);
    defs["legacy:ms_tenant_management_demo"] = structuredClone(
      seeds.DEFAULT_TENANT_DEMO,
    );
    for (const [k, v] of Object.entries(defs))
      if (!this.read(tenant, k).revision) this.write(tenant, k, v);
    // 企业、代理商默认各分配三人；只迁移一次，后续新增用户不受人数限制。
    if (['enterprise', 'agent'].includes(tenant) && !this.read(tenant, 'three-members-v1').revision) {
      const members = this.read(tenant, 'users').value;
      const demo = members.find(user => user.id === 'demo-user');
      const preferred = ['u0', 'u1'].map(id => members.find(user => user.id === id)).filter(Boolean);
      const retained = [...preferred, ...members.filter(user => user.id !== 'demo-user' && !preferred.includes(user))].slice(0, demo ? 2 : 3);
      if (demo) retained.push(demo);
      if (retained.length !== 3 || new Set(retained.map(user => user.id)).size !== 3) fail('租户需分配三名有效用户');
      this.write(tenant, 'users', retained);
      this.write(tenant, 'three-members-v1', true);
      this.log(tenant, 'system', '分配三名租户用户，清理多余模拟用户');
    }
    if (tenant === 'agent' && !this.read(tenant, 'agent-distinct-members-v1').revision) {
      const members = this.read(tenant, 'users').value;
      const agentSeeds = structuredClone(seeds.DEFAULT_USER_DATA.users).filter(user => ['u2', 'u3'].includes(user.id));
      const demo = members.find(user => user.id === 'demo-user');
      if (agentSeeds.length !== 2 || !demo) fail('代理商默认用户数据无效');
      const assigned = [...agentSeeds, { ...demo, name: '代理商演示用户' }].map((user, index) => ({
        ...user, phone: String(13322223331 + index), loginAccount: String(13322223331 + index),
      }));
      this.write(tenant, 'users', assigned);
      this.write(tenant, 'agent-distinct-members-v1', true);
      this.log(tenant, 'system', '分配独立代理商用户数据（三人）');
    }
    const users=this.read(tenant,'users');
    if (!this.read(tenant,'phone-sequence-v1').revision) {
      users.value.forEach((user,index)=>Object.assign(user,{phone:String((tenant==='agent'?13322223331:13311112221)+index),loginAccount:String((tenant==='agent'?13322223331:13311112221)+index)}));
      this.write(tenant,'users',users.value);
      this.write(tenant,'phone-sequence-v1',true);
      this.log(tenant,'system','初始化递增登录手机号');
    }


  }
  tick() {
    for (const tenant of ["personal", "enterprise", "agent", "multi"]) {
      this.seed(tenant);
      for (const item of this.db
        .prepare(
          "SELECT key,value FROM documents WHERE tenant=? AND key LIKE 'cancellation:%'",
        )
        .all(tenant)) {
        const value = JSON.parse(item.value);
        if (
          value?.status === "COOLING" &&
          new Date(value.coolingEnd) <= this.now()
        ) {
          this.write(tenant, item.key, {
            ...value,
            status: "CANCELLED",
            finishTime: this.now().toISOString(),
          });
          this.notify(tenant, "注销冷静期结束，账号已注销");
          this.log(tenant, "system", "账号注销完成");
        }
      }
      const announcements = this.read(
        tenant,
        "legacy:admin.general-config.announcement.rows",
      );
      if (Array.isArray(announcements.value)) {
        let updated = false;
        for (const row of announcements.value) {
          if (row.status === "SCHEDULED" && new Date(row.eff) <= this.now()) {
            row.status = "PUBLISHED";
            updated = true;
          }
          if (row.status === "PUBLISHED" && new Date(row.exp) <= this.now()) {
            row.status = "EXPIRED";
            updated = true;
          }
        }
        if (updated) {
          this.write(
            tenant,
            "legacy:admin.general-config.announcement.rows",
            announcements.value,
          );
          this.log(tenant, "system", "公告定时状态更新");
        }
      }
      const tasks = this.read(tenant, "tasks");
      let changed = false;
      for (const t of tasks.value)
        if (
          t.status !== "completed" &&
          t.due &&
          new Date(t.due) < this.now() &&
          !t.overdue
        ) {
          t.overdue = true;
          changed = true;
        }
      if (changed) this.write(tenant, "tasks", tasks.value);
    }
  }
  notify(tenant, title) {
    const m = this.read(tenant, "messages").value;
    m.unshift({
      id: randomUUID(),
      title,
      created: this.now().toISOString(),
      readBy: [],
    });
    this.write(tenant, "messages", m);
  }
  visibleDevices(tenant, user, role) {
    const rows = this.read(tenant, "devices", []).value;
    if (["reviewer", "owner"].includes(role)) return rows;
    const person = this.read(tenant, "users", []).value.find(
      (x) => x.id === user,
    );
    if (!person) return [];
    if (person.deviceScope === "0") return rows;
    return rows.filter((x) =>
      person.deviceScope === "1"
        ? person.orgs?.includes(x.organization) ||
          person.projects?.includes(x.project)
        : person.assignedDevices?.includes(x.id) ||
          person.personalDevices?.includes(x.id) ||
          x.user === user,
    );
  }
  accessDevice(a, id) {
    if (!this.visibleDevices(a.tenant, a.user, a.role).some((x) => x.id === id))
      fail("无此设备数据权限", 403);
  }
  state(tenant) {
    this.tick();
    const docs = Object.fromEntries(
      this.db
        .prepare("SELECT key,value,revision FROM documents WHERE tenant=? AND key NOT LIKE 'legacy:%' AND key NOT LIKE 'auditRead:%' AND key NOT LIKE 'cancellation:%'")
        .all(tenant)
        .map((x) => [
          x.key,
          { value: JSON.parse(x.value), revision: x.revision },
        ]),
    );
    for (const key of Object.keys(docs))
      if (key.startsWith("cancellation:")) delete docs[key];
    docs.cancellation = this.read(tenant, "cancellation");
    const c = this.meta("context");
    const activeRole = c.role === "auto" ? "applicant" : c.role;
    const visible = this.visibleDevices(
      tenant,
      c.user || "demo-user",
      activeRole,
    );
    if (docs.devices) docs.devices.value = visible;
    const ids = new Set(visible.map((x) => x.id));
    for (const k of ["orders", "warnings", "auditEvents"])
      if (docs[k])
        docs[k].value = docs[k].value.filter((x) => ids.has(x.device));
    if (docs.tasks)
      docs.tasks.value = docs.tasks.value.filter(
        (x) =>
          ["reviewer", "owner"].includes(activeRole) ||
          x.assignee === (c.user || "demo-user"),
      );
    return {
      context: c,
      now: this.now().toISOString(),
      epoch: this.meta("epoch"),
      documents: docs,
      logs: this.db
        .prepare(
          "SELECT * FROM audit WHERE tenant=? ORDER BY id DESC LIMIT 100",
        )
        .all(tenant),
      snapshots: this.db
        .prepare("SELECT id,name,created FROM snapshots ORDER BY created DESC")
        .all(),
    };
  }
  mutate(body) {
    const a = this.actor(body);
    const { tenant, role } = a;
    this.seed(tenant);
    return this.transaction(() => {
      if (this.meta("context").fault === "unavailable")
        fail("模拟服务不可用", 503);
      const action = body.action;
      if(['applicant','editor'].includes(role)&&this.read(tenant,'users',[]).value.find(x=>x.id===a.user)?.status==='LOCK')fail('账号已锁定，不能执行业务操作',403);
      const get = (k) => this.read(tenant, k).value;
      const set = (k, v) => this.write(tenant, k, v);
      const find = (k, id) => {
        const arr = get(k);
        const row = arr.find((x) => x.id === id);
        if (!row) fail("记录不存在", 404);
        return [arr, row];
      };
      let result;
      if (
        ["applicant", "editor"].includes(role) &&
        get("cancellation")?.status === "CANCELLED" &&
        !["message.read", "cancellation.set"].includes(action)
      )
        fail("账号已注销，不能执行此业务操作", 403);
      if (action === "binding.submit") {
        this.permit(a, ["applicant", "editor", "owner"]);
        const device = String(body.device || "").trim();
        if (!device || device.length > 100) fail("请输入设备编号");
        const rows = get("bindings");
        if (
          rows.some(
            (x) =>
              x.device === device && ["pending", "approved"].includes(x.status),
          )
        )
          fail("设备已有申请或已经绑定", 409);
        const row = {
          id: randomUUID(),
          device,
          status: "pending",
          user: a.user,
          created: this.now().toISOString(),
        };
        rows.unshift(row);
        set("bindings", rows);
        this.notify(tenant, "收到设备绑定申请 " + device);
        result = row;
      } else if (/^binding\.(approve|reject|withdraw)$/.test(action)) {
        const op = action.split(".")[1];
        this.permit(
          a,
          op === "withdraw"
            ? ["applicant", "editor", "owner"]
            : ["reviewer", "owner"],
        );
        const [rows, row] = find("bindings", body.id);
        if (op === "withdraw" && row.user !== a.user && role !== "owner")
          fail("只能撤销本人申请", 403);
        if (row.status !== "pending") fail("申请状态已变化，无法处理", 409);
        row.status = {
          approve: "approved",
          reject: "rejected",
          withdraw: "withdrawn",
        }[op];
        set("bindings", rows);
        if (op === "approve") {
          const devices = get("devices");
          if (!devices.some((x) => x.id === row.device))
            devices.unshift({
              id: row.device,
              type: "工程机械",
              alias: "",
              online: false,
              running: "离线",
              organization: "5656",
              brand: "Sany",
              hours: 0,
              stops: [],
              maintenance: [],
              user: row.user,
            });
          set("devices", devices);
        }
        this.notify(tenant, "设备 " + row.device + " " + row.status);
        result = row;
      } else if (action === "device.update" || action === "device.unbind") {
        this.permit(a, ["editor", "reviewer", "owner"]);
        this.accessDevice(a, body.id);
        const [rows, row] = find("devices", body.id);
        if (action === "device.unbind") {
          set(
            "devices",
            rows.filter((x) => x.id !== body.id),
          );
          const bindings = get("bindings");
          for (const b of bindings)
            if (b.device === body.id && b.status === "approved")
              b.status = "unbound";
          set("bindings", bindings);
        } else {
          for (const k of [
            "alias",
            "organization",
            "project",
            "contact",
            "phone",
          ])
            if (typeof body[k] === "string") row[k] = body[k].slice(0, 200);
          set("devices", rows);
        }
        this.notify(tenant, "设备信息已更新 " + body.id);
      } else if (action === "cancellation.set") {
        this.permit(a, ["applicant", "editor", "reviewer", "owner"]);
        const old = get("cancellation");
        const next = body.record;
        if (
          !next ||
          !["NORMAL", "COOLING", "REVOKED", "CANCELLED"].includes(next.status)
        )
          fail("注销状态无效");
        if (next.status === "COOLING") {
          if (old?.status === "COOLING") fail("已有冷静期中的申请", 409);
          if (old?.status === "CANCELLED") fail("账号已注销", 409);
          const day = this.now().toISOString().slice(0, 10).replaceAll("-", "");
          const sequence = this.read(tenant, "cancellationSequence", {
            day,
            value: 0,
          }).value;
          const number = sequence.day === day ? sequence.value + 1 : 1;
          if (number > 99) fail("当日申请编号已用完", 409);
          this.write(tenant, "cancellationSequence", { day, value: number });
          result = {
            ...next,
            no: "ZX-" + day + "-" + String(number).padStart(2, "0"),
            applyTime: this.now().toISOString(),
            coolingEnd: new Date(
              this.now().getTime() + 15 * 86400000,
            ).toISOString(),
            finishTime: "",
            source: role === "reviewer" ? "MANUAL" : "APP",
          };
        } else if (next.status === "REVOKED") {
          if (old?.status !== "COOLING") fail("当前申请不可撤销", 409);
          if (role === "reviewer" && old.source !== "MANUAL")
            fail("后管只能撤销后管代客申请", 403);
          result = {
            ...old,
            status: "REVOKED",
            revokeTime: this.now().toISOString(),
          };
        } else if (next.status === "NORMAL") {
          if (old && old.status !== "NORMAL")
            fail("请通过场景重置恢复初始状态", 409);
          result = next;
        } else fail("注销完成状态只能由冷静期到期触发", 403);
        set("cancellation", result);
        this.notify(tenant, "注销申请 " + result.status);
      } else if (action === "message.read") {
        const [rows, row] = find("messages", body.id);
        row.readBy = [...new Set([...row.readBy, a.user])];
        set("messages", rows);
      } else if (action === "order.create") {
        this.permit(a, ["applicant", "editor", "owner"]);
        if (
          !["维修", "保养", "我要开机"].includes(body.type) ||
          !get("devices").some((x) => x.id === body.device)
        )
          fail("请选择已绑定设备和服务类型");
        this.accessDevice(a, body.device);
        const rows = get("orders");
        if (
          ["保养", "我要开机"].includes(body.type) &&
          rows.some(
            (x) =>
              x.device === body.device &&
              x.type === body.type &&
              x.status !== "completed",
          )
        )
          fail("同设备存在未完成的同类服务工单", 409);
        result = {
          id: randomUUID(),
          device: body.device,
          type: body.type,
          status: "pending",
          created: this.now().toISOString(),
        };
        rows.unshift(result);
        set("orders", rows);
        this.notify(tenant, "新服务工单 " + body.type);
      } else if (action === "order.advance") {
        this.permit(a, ["editor", "reviewer", "owner"]);
        const [rows, row] = find("orders", body.id);
        this.accessDevice(a, row.device);
        const next = { pending: "processing", processing: "completed" }[
          row.status
        ];
        if (!next) fail("工单已结束", 409);
        row.status = next;
        set("orders", rows);
        this.notify(tenant, "工单状态 " + next);
      } else if (action === "warning.create") {
        this.permit(a, ["editor", "reviewer", "owner"]);
        if (!get("devices").some((x) => x.id === body.device))
          fail("设备不存在");
        this.accessDevice(a, body.device);
        result = {
          id: randomUUID(),
          device: body.device,
          title: String(body.title || "设备异常").slice(0, 100),
          level: ["high", "medium", "low"].includes(body.level)
            ? body.level
            : "medium",
          status: "pending",
          created: this.now().toISOString(),
        };
        const rows = get("warnings");
        rows.unshift(result);
        set("warnings", rows);
        this.notify(tenant, "设备预警 " + result.title);
      } else if (action === "warning.handle") {
        this.permit(a, ["editor", "reviewer", "owner"]);
        const [rows, row] = find("warnings", body.id);
        this.accessDevice(a, row.device);
        if (row.status !== "pending") fail("预警已处理", 409);
        if (!["handled", "ignored"].includes(body.status)) fail("处理状态无效");
        row.status = body.status;
        row.operator = a.user;
        row.handledAt = this.now().toISOString();
        set("warnings", rows);
      } else if (action === "task.create") {
        this.permit(a, ["editor", "reviewer", "owner"]);
        if (
          !get("devices").some((x) => x.id === body.device) ||
          !get("users").some((x) => x.id === body.assignee)
        )
          fail("请选择设备及单个任务接收人");
        this.accessDevice(a, body.device);
        result = {
          id: randomUUID(),
          title: String(body.title || "现场检查").slice(0, 100),
          devices: [body.device],
          assignee: body.assignee,
          status: "pending",
          due:
            body.due || new Date(this.now().getTime() + 86400000).toISOString(),
        };
        const rows = get("tasks");
        rows.unshift(result);
        set("tasks", rows);
        this.notify(tenant, "收到指派任务 " + result.title);
      } else if (action === "task.advance") {
        this.permit(a, ["applicant", "editor", "owner"]);
        const [rows, row] = find("tasks", body.id);
        if (row.assignee !== a.user && role !== "owner")
          fail("仅接收人可处理此任务", 403);
        const next = { pending: "processing", processing: "completed" }[
          row.status
        ];
        if (!next) fail("任务已完成", 409);
        row.status = next;
        set("tasks", rows);
      } else if (action === "profile.update") {
        this.permit(a, ["applicant", "editor", "reviewer", "owner"]);
        const rows = get("users");
        const row = rows.find((x) => x.id === a.user);
        if (!row) fail("用户不存在", 404);
        for (const k of ["name", "phone", "email", "responsibility"])
          if (typeof body[k] === "string") row[k] = body[k].slice(0, 100);
        if (body.name) row.username = row.name;
        set("users", rows);
        result = row;
      } else if (["user.save", "tenant.save", "role.save"].includes(action)) {
        this.permit(a, ["editor", "reviewer", "owner"]);
        const key = { user: "users", tenant: "tenants", role: "roles" }[
          action.split(".")[0]
        ];
        if (!body.name?.trim()) fail("名称不能为空");
        const rows = get(key);
        const id = body.id || randomUUID();
        const row = rows.find((x) => x.id === id);
        const value = { id, name: body.name.trim().slice(0, 100) };
        if (key === "users") {
          if (body.phone && !/^\+?[\d ()-]{6,25}$/.test(body.phone)) fail("手机号码格式不正确");
          if (body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) fail("邮箱格式不正确");
        }
        if (key === "users")
          Object.assign(value, {
            phone: String(body.phone || ""),
            roles: body.roles || ["机手"],
            deviceScope: body.deviceScope || "2",
            orgs: Array.isArray(body.orgs) ? body.orgs : [],
            assignedDevices: Array.isArray(body.assignedDevices)
              ? body.assignedDevices
              : [],
            username: body.name.trim(),
            prefix: "+86",
            email: String(body.email || "").trim(),
            responsibility: "",
            created: this.now().toISOString(),
            personalDevices: [],
            forcePassword: false,
          });
        if (key === "roles")
          Object.assign(value, {
            permissions: body.permissions || ["read"],
            deviceScope: body.deviceScope || "2",
            scope: body.deviceScope || "2",
            type: "custom",
            description: "",
            assignedUserIds: [],
            defaultPermissions: [],
            created: this.now().toISOString(),
          });
        if (key === "tenants")
          Object.assign(value, {
            type: body.type || "enterprise",
            status: "active",
          });
        if (row) Object.assign(row, value);
        else rows.unshift(value);
        set(key, rows);
        result = value;
      } else fail("业务操作不存在", 404);
      this.log(tenant, role, action);
      return result;
    });
  }
  context(body) {
    const old = this.meta("context");
    const next = { ...old };
    if (body.tenant !== undefined) {
      if (!["personal", "enterprise", "agent", "multi"].includes(body.tenant))
        fail("租户不存在");
      if (['app', 'pc'].includes(body.client) && this.read(body.tenant, 'tenants', []).value.some(t => t.id === body.tenant && t.status === 'cancelled')) fail('企业租户已注销，请切换其他租户', 403);
      next.tenant = body.tenant;
    }
    if(body.identity!==undefined){
      if(!['equipment-owner','equipment-manager','equipment-operator','sany-agent','equipment-technician','sany-employee'].includes(body.identity))fail('身份不存在');
      next.identity=body.identity;
    }
    if(body.tenant!==undefined){
      this.seed(next.tenant);
      if(body.user===undefined&&!this.read(next.tenant,'users',[]).value.some(user=>user.id===next.user))next.user='demo-user';
    }
    if (body.user !== undefined) {
      if (
        !this.read(next.tenant, "users", []).value.some(
          (x) => x.id === body.user,
        )
      )
        fail("用户不存在");
      next.user = body.user;
    }
    if (body.role !== undefined) {
      if (
        ![
          "auto",
          "applicant",
          "editor",
          "reviewer",
          "viewer",
          "owner",
        ].includes(body.role)
      )
        fail("角色不存在");
      next.role = body.role;
    }
    if (body.advanceDays !== undefined) {
      if (
        !Number.isFinite(body.advanceDays) ||
        body.advanceDays < 0 ||
        body.advanceDays > 365
      )
        fail("快进天数应为 0–365");
      next.offset += body.advanceDays * 86400000;
    }
    if (body.fault !== undefined) {
      if (!["none", "unavailable", "latency"].includes(body.fault))
        fail("异常场景不存在");
      next.fault = body.fault;
    }
    this.setMeta("context", next);
    this.tick();
    this.log(next.tenant, "portal", "更新场景上下文");
  }
  snapshot(name) {
    if (!name?.trim() || name.length > 100) fail("快照名称应为 1–100 字");
    const id = randomUUID();
    const body = {
      documents: this.db.prepare("SELECT * FROM documents").all(),
      context: this.meta("context"),
    };
    this.db
      .prepare("INSERT INTO snapshots VALUES(?,?,?,?)")
      .run(id, name, JSON.stringify(body), this.now().toISOString());
    if (this.persistFiles) {
      const folder = new URL("../../data/snapshots/", import.meta.url);
      mkdirSync(folder, { recursive: true });
      writeFileSync(
        new URL(id + ".json", folder),
        JSON.stringify({ id, name, ...body }, null, 2),
      );
    }
    return id;
  }
  restore(id) {
    const row = this.db
      .prepare("SELECT body FROM snapshots WHERE id=?")
      .get(id);
    if (!row) fail("快照不存在", 404);
    const snap = JSON.parse(row.body);
    this.transaction(() => {
      this.db.exec("DELETE FROM documents");
      for (const d of snap.documents)
        this.db
          .prepare("INSERT INTO documents VALUES(?,?,?,?)")
          .run(d.tenant, d.key, d.value, d.revision);
      this.setMeta("context", snap.context);
      this.setMeta("epoch", this.meta("epoch") + 1);
      this.log(snap.context.tenant, "portal", "恢复场景快照");
    });
  }
  reset() {
    this.transaction(() => {
      this.db.exec("DELETE FROM documents;DELETE FROM audit;");
      this.setMeta("context", {
        tenant: "personal",
        role: "auto",
      identity: "equipment-owner",
        offset: 0,
        fault: "none",
        user: "demo-user",
      });
      this.setMeta("epoch", this.meta("epoch") + 1);
      for (const t of ["personal", "enterprise", "agent", "multi"]) this.seed(t);
    });
  }
  close() {
    this.db.close();
  }
}
