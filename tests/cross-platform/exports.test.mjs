import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Business} from '../../packages/business/core.mjs';
import {Exports} from '../../packages/business/exports.mjs';
const DAY=86400000;
function setup(){const b=new Business(':memory:');b.reset();const e=new Exports(b);const user={client:'app',tenant:'personal'},admin={client:'admin',tenant:'personal',admin:true,user:'demo-user'};const act=record=>b.mutate({...user,role:'applicant',action:'cancellation.set',record});const finish=()=>{const state=e.load('personal','demo-user');for(const j of state.jobs)j.readyAt=0;e.save(state);e.tick();};return {b,e,user,admin,act,finish};}
test('导出仅限自有未转让租户，任务幂等，ZIP 隔离且移除附件与密钥',()=>{
 const {b,e,user,admin,act,finish}=setup();try{
  act({status:'COOLING'});e.contact({...user,phone:'13341312180',email:'owner@example.com'});
  assert.equal(e.view(user).tenants.length,3);
  assert.throws(()=>e.pack({...user,tenantId:'multi:multi'}),/自有/);
  b.write('personal','orders',[{id:'OWN-ROW',tenantId:'personal',description:'=CMD',password:'HIDDEN-PASSWORD',attachment:'PRIVATE-FILE'},{id:'OTHER-ROW',tenantId:'somebody-else'}]);
  const first=e.pack({...user,tenantId:'personal:personal'});assert.equal(e.pack({...user,tenantId:'personal:personal'}).id,first.id);
  finish();const file=e.download({...user,id:first.id});assert.equal(file.data.readUInt32LE(0),0x04034b50);const text=file.data.toString();assert(text.includes('OWN-ROW'));assert(!text.includes('OTHER-ROW'));assert(!text.includes('HIDDEN-PASSWORD'));assert(!text.includes('PRIVATE-FILE'));
  assert.throws(()=>e.download({...admin,id:first.id}),/管理员/);
  const tenants=b.read('enterprise','tenants').value;tenants[0].ownerId='new-owner';b.write('enterprise','tenants',tenants);assert.equal(e.view(user).tenants.length,2);assert.throws(()=>e.pack({...user,tenantId:'enterprise:enterprise'}),/未转让/);
 }finally{b.close();}
});
test('部分失败如实记录，重新打包期间旧包可下载；撤销后不执行注销删除',()=>{
 const {b,e,user,admin,act,finish}=setup();try{
  act({status:'COOLING'});e.pack({...admin,tenantId:'personal:personal',outcome:'PARTIAL'});finish();const first=e.view(user).tenants[0].jobs[0];assert.equal(first.status,'PARTIAL');assert(first.modules.some(m=>m.status==='FAILED'));
  e.pack({...user,tenantId:'personal:personal'});assert(e.download({...user,id:first.id}).data.length>0);
  act({status:'REVOKED'});b.context({advanceDays:120});b.tick();e.tick();assert.notEqual(e.load('personal','demo-user').cleanup,'DELETED_SIMULATED');assert(!e.load('personal','demo-user').jobs.some(j=>j.final));
 }finally{b.close();}
});
test('最终快照冻结、独立核验一次性领取、重领不延期、90 天到期关闭',()=>{
 const {b,e,user,admin,act,finish}=setup();try{
  act({status:'COOLING'});e.contact({...user,phone:'13341312180',email:'owner@example.com'});b.write('personal','orders',[{id:'BEFORE-FINAL'}]);
  const record=e.record('personal','demo-user');const expected=Date.parse(record.coolingEnd)+90*DAY;
  b.context({advanceDays:15});b.tick();e.tick();finish();assert.equal(e.view(user).status,'CANCELLED');const job=e.view(user).tenants[0].jobs.find(j=>j.final);assert(job);assert.equal(Date.parse(job.deadline),expected);
  assert.throws(()=>e.download({...user,id:job.id}),/独立领取/);
  b.write('personal','orders',[{id:'AFTER-FINAL'}]);e.pack({...admin,tenantId:'personal:personal'});finish();
  const issue=e.issue(user),token=issue.url.split('#')[1];assert.equal(e.load('personal','demo-user').deliveries.at(-1).used,false);
  assert.throws(()=>e.claim({token,phone:'13341312180',code:'000000'}),/验证码/);
  const claim=e.claim({token,phone:'13341312180',code:'111111'});assert.equal(Date.parse(claim.deadline),expected);
  assert.throws(()=>e.claim({token,phone:'13341312180',code:'111111'}),/已使用/);
  const latest=claim.jobs.filter(j=>j.tenant==='personal:personal').at(-1),file=e.download({ticket:claim.ticket,id:latest.id});assert(file.data.toString().includes('BEFORE-FINAL'));assert(!file.data.toString().includes('AFTER-FINAL'));
  const renewed=e.claim({token,phone:'13341312180',code:'111111',renew:true});assert.equal(Date.parse(renewed.deadline),expected);
  e.notify(admin);assert.equal(Date.parse(e.view(user).deadline),expected);
  b.context({advanceDays:90});b.tick();e.tick();assert.equal(e.view(user).cleanup,'DELETED_SIMULATED');assert(e.load('personal','demo-user').jobs.every(j=>!j.files));assert.throws(()=>e.download({ticket:renewed.ticket,id:latest.id}),/失效|结束/);assert.throws(()=>e.issue(user),/结束/);assert.throws(()=>e.notify(admin),/结束/);
 }finally{b.close();}
});

test('清理失败不误标已删除，重试清理不延长期限；跨租户仍访问同一申请',()=>{
 const {b,e,user,admin,act,finish}=setup();try{
  act({status:'COOLING'});e.contact({...user,phone:'13341312180',email:'owner@example.com'});
  e.simulate({client:'portal',tenant:'personal',admin:true,outcome:'PARTIAL',cleanupFailure:true});finish();
  assert.equal(e.view({...user,tenant:'enterprise'}).status,'COOLING');
  b.context({advanceDays:15});b.tick();e.tick();finish();assert.equal(b.read('enterprise','tenants').value[0].status,'cancelled');assert.notEqual(b.read('multi','tenants').value[0].status,'cancelled');
  const deadline=e.view(user).deadline;b.context({advanceDays:90});b.tick();e.tick();assert.equal(e.view(user).cleanup,'CLEANUP_FAILED');assert.throws(()=>e.issue(user),/结束/);
  e.cleanup(admin);assert.equal(e.view(user).cleanup,'DELETED_SIMULATED');assert.equal(e.view(user).deadline,deadline);
 }finally{b.close();}
});

test('注销完成短信：先核验接收手机号及验证码，再按独立凭证查看和重新打包',()=>{
 const {b,e,user,act,finish}=setup();try{
  assert.equal(e.sms(user).preview,true);
  act({status:'COOLING'});b.context({advanceDays:15});b.tick();e.tick();finish();
  const sms=e.sms(user);assert.equal(sms.preview,false);assert(sms.token);assert.throws(()=>e.claimView({}),/验证/);
  assert.throws(()=>e.smsCode({token:sms.token,phone:'13800000000'}),/不一致/);
  assert.throws(()=>e.claim({token:sms.token,phone:'13341312180',code:'111111',renew:true}),/先获取验证码/);
  e.smsCode({token:sms.token,phone:'13341312180'});
  assert.throws(()=>e.smsCode({token:sms.token,phone:'13341312180'}),/60 秒/);
  assert.throws(()=>e.claim({token:sms.token,phone:'13341312180',code:'000000',renew:true}),/验证码不正确/);
  const result=e.claim({token:sms.token,phone:'13341312180',code:'111111',renew:true});assert(result.ticket);
  assert.throws(()=>e.claim({token:sms.token,phone:'13341312180',code:'111111',renew:true}),/先获取验证码/);
  const view=e.claimView({ticket:result.ticket});assert.equal(view.tenants.length,3);assert.equal(view.deadline,sms.deadline);assert(!JSON.stringify(view).includes('snapshotData'));
  assert.throws(()=>e.claimPack({ticket:result.ticket,tenantId:'multi:multi'}),/自有/);
  e.claimPack({ticket:result.ticket,tenantId:'personal:personal'});finish();const job=e.claimView({ticket:result.ticket}).tenants[0].jobs.at(-1);assert(e.download({ticket:result.ticket,id:job.id}).data.length>0);
  b.setMeta('context',{...b.meta('context'),offset:b.meta('context').offset+16*60000});assert.throws(()=>e.claimView({ticket:result.ticket}),/失效/);
 }finally{b.close();}
});

test('PC 注销邮件独立领取：核验前拒绝访问，核验后不依赖原登录账号',()=>{
 const {b,e,user,act,finish}=setup();try{
  assert.equal(e.email({...user,client:'pc'}).preview,true);
  act({status:'COOLING'});b.context({advanceDays:15});b.tick();e.tick();finish();
  const email=e.email({...user,client:'pc'});assert(email.token);assert.equal(email.preview,false);
  assert.throws(()=>e.claim({token:email.token,phone:'13341312180',code:'111111',renew:true}),/先获取验证码/);
  assert.throws(()=>e.smsCode({token:email.token,phone:'13800000000'}),/不一致/);
  e.smsCode({token:email.token,phone:'13341312180'});
  const claimed=e.claim({token:email.token,phone:'13341312180',code:'111111',renew:true});
  const other=b.read('personal','users').value.find(u=>u.id!=='demo-user');assert(other);b.context({user:other.id,role:'viewer'});
  const view=e.claimView({ticket:claimed.ticket});assert.equal(view.user,'demo-user');assert.equal(view.deadline,email.deadline);assert.equal(view.tenants.length,3);
  e.claimPack({ticket:claimed.ticket,tenantId:'personal:personal'});finish();const job=e.claimView({ticket:claimed.ticket}).tenants[0].jobs.at(-1);assert.equal(job.status,'READY');assert(e.download({ticket:claimed.ticket,id:job.id}).data.length);
 }finally{b.close();}
});
