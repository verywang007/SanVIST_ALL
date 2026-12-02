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

test('四类租户隔离及六种身份可切换、持久化和恢复，身份不冒充权限角色',()=>{
 const {b,act}=fixture();
 try{
  const identities=['equipment-owner','equipment-manager','equipment-operator','sany-agent','equipment-technician','sany-employee'];
  for(const identity of identities){b.context({identity});assert.equal(b.state('personal').context.identity,identity);assert.equal(b.meta('context').role,'auto');}
  for(const tenant of ['personal','enterprise','agent','multi']){b.context({tenant});assert.equal(b.state(tenant).context.tenant,tenant);assert(b.read(tenant,'users').value.some(x=>x.id==='demo-user'));}
  b.context({tenant:'agent',identity:'sany-agent'});act('binding.submit',{tenant:'agent',device:'AGENT-ONLY'});assert.equal(b.read('personal','bindings').value.length,0);
  const snapshot=b.snapshot('代理商身份');b.context({tenant:'enterprise',identity:'equipment-manager'});b.restore(snapshot);assert.equal(b.meta('context').tenant,'agent');assert.equal(b.meta('context').identity,'sany-agent');
  assert.throws(()=>b.context({identity:'unknown'}));assert.equal(b.meta('context').identity,'sany-agent');
  b.reset();assert.equal(b.meta('context').identity,'equipment-owner');
 }finally{b.close();}
});

test('同屏状态响应不携带旧页面的大型集合，按需存储数据仍保留',()=>{
 const{b}=fixture();try{const large=Array.from({length:19407},(_,id)=>({id,name:'组织样本'}));b.write('personal','legacy:admin.customer.organization.rows',large);const state=b.state('personal');assert(!Object.hasOwn(state.documents,'legacy:admin.customer.organization.rows'));assert(JSON.stringify(state).length<50000);assert.equal(b.read('personal','legacy:admin.customer.organization.rows').value.length,19407);}finally{b.close();}
});


test('统一凭据绑定原共享用户，拒绝错误密码、验证码和锁定注销账户',()=>{
 const{b,act}=fixture();try{
  const users=b.read('personal','users').value;const old=users.find(x=>x.id==='demo-user');delete old.loginAccount;old.phone='13812345678';old.name='保留的昵称';b.write('personal','users',users);
  const binding=act('binding.submit',{device:'KEEP-001'});b.seed('personal');
  b.context({user:'u0'});const login=b.login({tenant:'personal',mode:'password',account:'13341312180',password:'111'});
  assert.equal(login.user.id,'demo-user');assert.equal(login.user.phone,'13341312180');assert.equal(login.user.name,'保留的昵称');assert.equal(b.read('personal','bindings').value[0].id,binding.id);
  assert.throws(()=>b.login({mode:'password',account:'13341312180',password:'wrong'}),e=>e.status===401);
  assert.throws(()=>b.login({mode:'otp',account:'13341312180',code:'123456'}),e=>e.status===401);
  assert.equal(b.login({mode:'otp',account:'13341312180',code:'111111'}).user.id,'demo-user');
  const current=b.read('personal','users').value;current.find(x=>x.id==='demo-user').status='LOCK';b.write('personal','users',current);
  assert.throws(()=>b.login({mode:'password',account:'13341312180',password:'111'}),e=>e.status===403);
  current.find(x=>x.id==='demo-user').status='UNLOCK';b.write('personal','users',current);act('cancellation.set',{record:{status:'COOLING'}});b.context({advanceDays:16});
  assert.throws(()=>b.login({mode:'password',account:'13341312180',password:'111'}),e=>e.status===403);
 }finally{b.close();}
});
