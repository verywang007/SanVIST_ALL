import {randomBytes,createHash,randomUUID} from 'node:crypto';
import {fail} from './core.mjs';
import {zip} from './export-zip.mjs';
const DAY=86400000;
const MODULES=[['设备保养',['保养清单','保养记录'],'export.maintenance'],['维修管理',['维修列表','费用审批','配件管理'],'orders'],['费用核算',['费用明细','工作量明细','核算统计'],'export.costs'],['监控中心',['预警中心'],'warnings'],['人员管理',['考勤监控','考勤统计','考勤明细'],'legacy:ms_attendance_records']];
const hash=value=>createHash('sha256').update(value).digest('hex');
const label={personal:'个体租户',enterprise:'企业租户',agent:'代理商租户'};
const redact=(value)=>Array.isArray(value)?value.map(redact):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([key])=>!/password|secret|token|验证码|密码|附件|attachment|image|video|file|url/i.test(key)).map(([key,val])=>[key,redact(val)])):value;
const cell=value=>'"'+String(typeof value==='object'?JSON.stringify(value):value??'').replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"';
export class Exports {
 constructor(business){this.b=business;}
 relationships(user){
  const rows=[];
  for(const scope of ['personal','enterprise','agent','multi']){
   this.b.seed(scope);
   const tenants=this.b.read(scope,'tenants').value||[];
   for(const row of tenants){
    // 升级迁移基线中的四个演示租户；新建或转让记录不推断归属。
    const owner=row.ownerId??(row.id===scope?(scope==='multi'?'other-user':'demo-user'):null);
    const creator=row.creatorId??(row.id===scope?(scope==='multi'?'other-user':'demo-user'):null);
    const allowed=scope==='personal'?owner===user:creator===user&&owner===user;
    if(allowed&&scope!=='multi')rows.push({id:scope+':'+row.id,scope,tenantId:row.id,name:row.name,type:label[scope],basis:scope==='personal'?'本人所属个体租户':'本人创建且当前归属本人',members:'注销后其他成员失去该租户访问权限'});
   }
  }
  return rows;
 }
 record(scope,user){return this.b.read(scope,'cancellation:'+user).value;}
 load(scope,user){return this.b.read(scope,'export:'+user).value||{user,scope,jobs:[],deliveries:[],audit:[],contact:{phone:'',email:''},cleanup:'NOT_DUE'};}
 save(state,action){if(action){state.audit.push({time:this.b.now().toISOString(),action});this.b.log(state.scope,state.user,action);}this.b.write(state.scope,'export:'+state.user,state);}
 auth(body,admin=false){
  const a=this.b.actor(body);
  if(admin){this.b.permit(a,['reviewer','owner']);if(!['admin','portal'].includes(a.client))fail('仅后管可操作',403);}
  else if(a.client==='admin')fail('管理员不能直接下载客户文件',403);
  const user=admin?(body.user||a.user):a.user;
  if(!['COOLING','CANCELLED'].includes(this.record(a.tenant,user)?.status)){
   const related=this.b.db.prepare("SELECT tenant,value FROM documents WHERE key=?").all('cancellation:'+user).find(row=>['COOLING','CANCELLED'].includes(JSON.parse(row.value)?.status));
   if(related)a.tenant=related.tenant;
  }
  return {...a,user};
 }
 view(body){
  const admin=body.admin===true,a=this.auth(body,admin);this.tick();const state=this.load(a.tenant,a.user),record=this.record(a.tenant,a.user);
  const tenants=this.relationships(a.user).map(t=>({...t,jobs:state.jobs.filter(j=>j.tenant===t.id).map(({files,snapshotData,...j})=>({...j,modules:j.modules.map(({rows,...m})=>m)}))}));
  return {prototype:true,deletedAt:state.deletedAt,user:a.user,scope:a.tenant,status:record?.status||'NORMAL',deadline:record?.coolingEnd?new Date(Date.parse(record.coolingEnd)+90*DAY).toISOString():null,contact:state.contact,tenants,deliveries:state.deliveries.map(({tokenHash,...d})=>d),audit:state.audit,cleanup:state.cleanup,now:this.b.now().toISOString(),modules:MODULES.map(([name,tables])=>({name,tables}))};
 }
 contact(body){const a=this.auth(body,body.admin===true);const state=this.load(a.tenant,a.user);if(!/^1\d{10}$/.test(body.phone||'')||!/^\S+@\S+\.\S+$/.test(body.email||''))fail('请填写有效手机号和邮箱');state.contact={phone:body.phone,email:body.email};this.save(state,'确认数据交付联系方式（原型）');return {ok:true};}
 pack(body){
  const admin=body.admin===true,a=this.auth(body,admin),record=this.record(a.tenant,a.user);
  if(!['COOLING','CANCELLED'].includes(record?.status))fail('当前不在注销数据处理期');
  const tenant=this.relationships(a.user).find(t=>t.id===body.tenantId);if(!tenant)fail('仅允许导出本人自有且未转让的租户',403);
  const deadline=Date.parse(record.coolingEnd)+90*DAY;if(+this.b.now()>=deadline)fail('下载期已结束',410);
  const state=this.load(a.tenant,a.user);
  const pending=state.jobs.find(j=>j.tenant===tenant.id&&j.status==='PACKING');if(pending)return {id:pending.id};
  if(!admin&&body.outcome)fail('用户不能指定打包结果',403);
  const outcome=body.outcome||'READY';if(!['READY','PARTIAL','FAILED'].includes(outcome))fail('打包模拟状态无效');
  const previous=body.retryFailed?state.jobs.filter(j=>j.tenant===tenant.id&&j.status==='PARTIAL').at(-1):null;
  const final=record.status==='CANCELLED';const snapshot=previous?.snapshot||(final?record.coolingEnd:this.b.now().toISOString());
  const modules=MODULES.map(([name,tables,key],index)=>{
    // 冻结后的重试复用最终快照，不重新读取业务数据。
    const frozen=previous?.snapshotData?.[index]||state.finalSnapshots?.[tenant.id]?.[index];
    const source=this.b.read(tenant.scope,key,[]);const value=frozen?.rows??source.value;
    const rows=redact((Array.isArray(value)?value:[]).filter(row=>row.tenantId?row.tenantId===tenant.tenantId:tenant.tenantId===tenant.scope));
    if(previous?.modules?.[index]?.status!=='FAILED'&&previous?.snapshotData?.[index])return previous.snapshotData[index];
    return {name,tables,rows,count:rows.length,status:outcome==='FAILED'||(outcome==='PARTIAL'&&index===0)?'FAILED':!source.revision?'NOT_APPLICABLE':rows.length?'READY':'EMPTY',reason:outcome==='FAILED'||(outcome==='PARTIAL'&&index===0)?'原型模拟模块生成失败':''};
  });
  if(final){state.finalSnapshots??={};state.finalSnapshots[tenant.id]??=structuredClone(modules);}
  const job={id:randomUUID(),tenant:tenant.id,name:tenant.name,type:tenant.type,status:'PACKING',outcome,created:this.b.now().toISOString(),readyAt:Date.now()+2500,snapshot,deadline:new Date(deadline).toISOString(),final,modules,files:null};
  state.jobs.push(job);this.save(state,(admin?'后管重试':'申请')+'打包 '+tenant.name);return {id:job.id};
 }
 finish(job){
  job.status=job.outcome;job.snapshotData=structuredClone(job.modules);const files={};
  for(const module of job.modules){if(['FAILED','NOT_APPLICABLE'].includes(module.status))continue;const keys=[...new Set(module.rows.flatMap(row=>Object.keys(row||{})))];files[module.name+'/'+module.tables[0]+'.csv']='\ufeff'+(keys.length?[keys.map(cell).join(','),...module.rows.map(row=>keys.map(key=>cell(row[key])).join(','))].join('\r\n'):'无数据\r\n');
    module.tableResults=module.tables.map((name,index)=>({name,status:index===0?module.status:'NOT_APPLICABLE',count:index===0?module.count:0,note:index===0?'':'该子表在当前原型尚未接入，不伪造业务记录'}));}
  files['导出说明.txt']=JSON.stringify({租户:job.name,类型:job.type,生成时间:this.b.now().toISOString(),数据截止:job.snapshot,时区:'UTC（界面按本机时区展示）',最终下载截止:job.deadline,结果:job.status,模块:job.modules.map(({rows,...m})=>m),说明:'本次导出不包含附件，不包含密码、验证码、令牌及连接密钥。原型数据；缺失模块仅生成无数据说明。最终包冻结于注销生效时。'},null,2);
  job.files=files;job.size=zip(files).length;job.modules=job.modules.map(({rows,...m})=>m);
 }
 tick(){
  const rows=this.b.db.prepare("SELECT tenant,key,value FROM documents WHERE key LIKE 'cancellation:%'").all();
  for(const row of rows){
   const record=JSON.parse(row.value);if(!record?.coolingEnd)continue;const user=row.key.slice('cancellation:'.length),state=this.load(row.tenant,user);let changed=false;
   const deadline=Date.parse(record.coolingEnd)+90*DAY;
   if(record.status==='CANCELLED'&&!state.finalStarted){
    state.jobs.forEach(j=>{if(j.status==='PACKING')j.status='SUPERSEDED';});
    state.finalStarted=true;this.save(state,'注销生效：冻结自有租户最终快照（模拟）');
    if(+this.b.now()<deadline)for(const tenant of this.relationships(user))this.pack({client:'portal',admin:true,user,tenant:row.tenant,tenantId:tenant.id,outcome:state.finalOutcome||'READY'});
    for(const owned of this.relationships(user)){
     const tenants=this.b.read(owned.scope,'tenants').value;const tenant=tenants.find(t=>t.id===owned.tenantId);if(tenant){tenant.status='cancelled';tenant.cancelledAt=record.coolingEnd;this.b.write(owned.scope,'tenants',tenants);}
    }
    const current=this.load(row.tenant,user);current.finalStarted=true;current.jobs.forEach(j=>{if(!j.final&&j.status==='PACKING')j.status='SUPERSEDED';});this.save(current);continue;
   }
   if(record.status==='CANCELLED'&&+this.b.now()>=deadline){
    if(state.cleanupFault&&state.cleanup!=='CLEANUP_FAILED'){state.cleanup='CLEANUP_FAILED';this.save(state,'到期关闭下载；模拟清理失败，等待人工重试');continue;}
    if(!['DELETED_SIMULATED','CLEANUP_FAILED'].includes(state.cleanup)){
     state.cleanup='DELETED_SIMULATED';state.deletedAt=this.b.now().toISOString();state.jobs.forEach(j=>{j.files=null;j.modules=[];j.status='EXPIRED';});delete state.finalSnapshots;state.deliveries=[];state.contact={phone:'',email:''};state.tickets=[];this.save(state,'到期关闭下载，清理原型导出文件；真实业务库及备份删除仅模拟');
    }
    continue;
   }
   for(const job of state.jobs)if(job.status==='PACKING'&&Date.now()>=job.readyAt){this.finish(job);changed=true;}
   if(record.status==='CANCELLED'&&state.contact.phone&&state.contact.email&&!state.notified&&state.jobs.some(j=>j.final)&&!state.jobs.some(j=>j.final&&j.status==='PACKING')){
    state.notified=true;state.deliveries.push({time:this.b.now().toISOString(),channel:'邮箱及短信',status:'最终数据包领取通知模拟发送成功（未真实发送）'});changed=true;
   }
   if(record.status==='CANCELLED'&&state.notified){for(const days of [7,1])if(deadline-+this.b.now()<=days*DAY&&!state['reminded'+days]){state['reminded'+days]=true;state.deliveries.push({time:this.b.now().toISOString(),channel:'邮箱及短信',status:`距到期 ${days} 天提醒（模拟）`});changed=true;}}
   if(changed)this.save(state,'更新打包与交付结果（原型）');
  }
 }
 preview(body){const a=this.auth(body);const record=this.record(a.tenant,a.user);if(record&&['COOLING','CANCELLED'].includes(record.status))fail('已有注销申请');return this.b.mutate({...body,tenant:a.tenant,action:'cancellation.set',record:{status:'COOLING',reason:'原型冷静期下载演示'}});}
 cleanup(body){const a=this.auth(body,true),state=this.load(a.tenant,a.user),record=this.record(a.tenant,a.user);if(record?.status!=='CANCELLED'||+this.b.now()<Date.parse(record.coolingEnd)+90*DAY)fail('尚未到清理期限');state.cleanup='NOT_DUE';state.cleanupFault=false;this.save(state,'重试清理（原型）');this.tick();return {ok:true};}
 simulate(body){
  const a=this.auth(body,true);if(a.client!=='portal')fail('仅演示工具可模拟结果',403);
  const record=this.record(a.tenant,a.user);
  if(!record||record.status!=='COOLING')fail('请先进入冷静期');
  const state=this.load(a.tenant,a.user);state.cleanupFault=body.cleanupFailure===true;state.finalOutcome=body.outcome||'READY';this.save(state,'配置导出与清理演示场景');
  for(const tenant of this.relationships(a.user))this.pack({...body,user:a.user,tenantId:tenant.id,outcome:body.outcome||'READY'});
  return {ok:true};
 }
 notify(body){const a=this.auth(body,true),record=this.record(a.tenant,a.user),state=this.load(a.tenant,a.user);if(!record||record.status!=='CANCELLED')fail('正式注销后才发送独立领取通知');if(+this.b.now()>=Date.parse(record.coolingEnd)+90*DAY)fail('下载期已结束',410);if(!state.contact.phone||!state.contact.email)fail('客户尚未确认交付联系方式');state.deliveries.push({id:randomUUID(),time:this.b.now().toISOString(),channel:'邮箱及短信',status:'模拟发送成功（未真实发送）'});this.save(state,'重发领取通知（模拟），不延长保留期限');return {ok:true};}
 issue(body){const a=this.auth(body),record=this.record(a.tenant,a.user);if(record?.status!=='CANCELLED')fail('独立领取仅用于已注销账号');const state=this.load(a.tenant,a.user);if(+this.b.now()>=Date.parse(record.coolingEnd)+90*DAY)fail('下载期已结束',410);const smsPhone=['sms','email'].includes(body.channel)?this.b.read(a.tenant,'users',[]).value.find(u=>u.id===a.user)?.phone:null;if(['sms','email'].includes(body.channel)?!smsPhone:(!state.contact.phone||!state.contact.email))fail('未确认交付联系方式，请联系客户支持');const token=randomBytes(32).toString('hex');state.deliveries.push({tokenHash:hash(token),channel:body.channel==='sms'?'SMS':body.channel==='email'?'EMAIL':undefined,phoneHash:smsPhone?hash(smsPhone):undefined,expires:Math.min(+this.b.now()+DAY,Date.parse(record.coolingEnd)+90*DAY),used:false,time:this.b.now().toISOString(),status:body.channel==='sms'?'注销完成短信（原型模拟）':body.channel==='email'?'注销完成邮件（原型模拟）':'原型预览领取链接'});this.save(state,'生成独立领取凭证（原型）');return {url:'/claim.html#'+token};}
 sms(body){
  const a=this.auth(body),record=this.record(a.tenant,a.user);
  if(record?.status!=='CANCELLED')return {status:record?.status||'NORMAL',preview:true,deadline:new Date((record?.coolingEnd?Date.parse(record.coolingEnd):+this.b.now())+90*DAY).toISOString()};
  const result=this.issue({...body,channel:'sms'});return {status:'CANCELLED',preview:false,deadline:new Date(Date.parse(record.coolingEnd)+90*DAY).toISOString(),token:result.url.split('#')[1]};
 }
 email(body){
  const a=this.auth(body),record=this.record(a.tenant,a.user),state=this.load(a.tenant,a.user);
  const recipient=state.contact.email||this.b.read(a.tenant,'users',[]).value.find(u=>u.id===a.user)?.email||'您确认的数据交付邮箱';
  const deadline=new Date((record?.coolingEnd?Date.parse(record.coolingEnd):+this.b.now())+90*DAY).toISOString();
  if(record?.status!=='CANCELLED')return {preview:true,deadline,recipient};
  const result=this.issue({...body,channel:'email'});return {preview:false,deadline,recipient,token:result.url.split('#')[1]};
 }
 smsCode(body){
  if(!/^[a-f0-9]{64}$/.test(body.token||''))fail('请从有效的注销完成通知链接进入',403);
  for(const row of this.b.db.prepare("SELECT value FROM documents WHERE key LIKE 'export:%'").all()){
   const state=JSON.parse(row.value),delivery=state.deliveries.find(d=>d.tokenHash===hash(body.token));if(!delivery)continue;
   const record=this.record(state.scope,state.user);if(record?.status!=='CANCELLED'||+this.b.now()>=Date.parse(record.coolingEnd)+90*DAY)fail('数据下载期限已结束',410);
   if(delivery.phoneHash!==hash(body.phone||''))fail('手机号与领取账户绑定号码不一致',403);
   if(delivery.codeSentAt&&Date.now()-delivery.codeSentAt<60000)fail('请在 60 秒后重新获取验证码',429);
   delivery.codeSentAt=Date.now();delivery.codeExpires=Date.now()+5*60000;delivery.attempts=0;this.save(state,'发送独立领取验证码（原型模拟）');return {ok:true};
  }fail('领取链接无效',403);
 }
 ticketState(ticket){
  if(!ticket)fail('请先验证手机号和验证码',403);
  for(const row of this.b.db.prepare("SELECT value FROM documents WHERE key LIKE 'export:%'").all()){
   const state=JSON.parse(row.value);if(!state.tickets?.some(t=>t.hash===hash(ticket)&&t.expires>+this.b.now()))continue;
   const record=this.record(state.scope,state.user);if(record?.status!=='CANCELLED'||+this.b.now()>=Date.parse(record.coolingEnd)+90*DAY)fail('数据下载期限已结束',410);return state;
  }fail('验证已失效，请重新验证手机号',403);
 }
 claimView(body){
  this.tick();const state=this.ticketState(body.ticket),record=this.record(state.scope,state.user);
  return {prototype:true,user:state.user,scope:state.scope,status:'CANCELLED',deadline:new Date(Date.parse(record.coolingEnd)+90*DAY).toISOString(),contact:{phone:'',email:''},cleanup:state.cleanup,now:this.b.now().toISOString(),modules:MODULES.map(([name,tables])=>({name,tables})),deliveries:[],audit:[],tenants:this.relationships(state.user).map(t=>({...t,jobs:state.jobs.filter(j=>j.tenant===t.id&&j.final).map(({files,snapshotData,...j})=>({...j,modules:j.modules.map(({rows,...m})=>m)}))}))};
 }
 claimPack(body){const state=this.ticketState(body.ticket);return this.pack({client:'portal',role:'owner',admin:true,user:state.user,tenant:state.scope,tenantId:body.tenantId,retryFailed:body.retryFailed});}
 claim(body){
  if(!/^[a-f0-9]{64}$/.test(body.token||''))fail('领取凭证无效',403);
  for(const row of this.b.db.prepare("SELECT value FROM documents WHERE key LIKE 'export:%'").all()){
   const state=JSON.parse(row.value),d=state.deliveries.find(x=>x.tokenHash===hash(body.token));if(!d)continue;
   const record=this.record(state.scope,state.user);if(record?.status!=='CANCELLED'||+this.b.now()>=Date.parse(record.coolingEnd)+90*DAY||(+this.b.now()>=d.expires&&!body.renew))fail('链接或下载期限已到期',410);
   if(d.used&&!body.renew)fail('领取凭证已使用，请重新核验领取',410);
   // 仅本地原型：独立验证码模拟，不代表生产身份验证。
   d.attempts=(d.attempts||0)+1;if(d.attempts>5){this.save(state);fail('尝试次数过多，请重新领取',429);}
   if(['SMS','EMAIL'].includes(d.channel)&&(!d.codeExpires||Date.now()>=d.codeExpires))fail('请先获取验证码，验证码 5 分钟内有效',403);
   if(body.code!=='111111'||(d.phoneHash?hash(body.phone||'')!==d.phoneHash:body.phone!==state.contact.phone)){this.save(state);fail('手机号或验证码不正确',403);}
   d.used=true;if(['SMS','EMAIL'].includes(d.channel))d.codeExpires=0;const ticket=randomBytes(32).toString('hex');state.tickets??=[];state.tickets.push({hash:hash(ticket),expires:Math.min(+this.b.now()+15*60000,Date.parse(record.coolingEnd)+90*DAY)});this.save(state,'独立身份核验领取（模拟）');
   return {ticket,deadline:new Date(Date.parse(record.coolingEnd)+90*DAY).toISOString(),jobs:state.jobs.filter(j=>j.final).map(({files,snapshotData,...j})=>({...j,modules:j.modules.map(({rows,...m})=>m)}))};
  }fail('领取凭证无效',403);
 }
 download(body){
  this.tick();let state;
  if(body.ticket){for(const row of this.b.db.prepare("SELECT value FROM documents WHERE key LIKE 'export:%'").all()){const candidate=JSON.parse(row.value);if(candidate.tickets?.some(t=>t.hash===hash(body.ticket)&&t.expires>+this.b.now())){state=candidate;break;}}if(!state)fail('下载凭证失效',403);}
  else{const a=this.auth(body);state=this.load(a.tenant,a.user);const record=this.record(a.tenant,a.user);if(record?.status==='CANCELLED')fail('注销后请通过独立领取链接下载',403);if(!['COOLING','REVOKED'].includes(record?.status))fail('当前不可下载',403);}
  const job=state.jobs.find(j=>j.id===body.id);if(!job||!job.files||(body.ticket&&!job.final)||!['READY','PARTIAL'].includes(job.status))fail('数据包尚不可下载',409);
  if(!this.relationships(state.user).some(t=>t.id===job.tenant))fail('租户关系已变更',403);
  if(+this.b.now()>=Date.parse(job.deadline))fail('下载期已结束',410);
  this.save(state,'下载数据包 '+job.name);return {name:job.id+'.zip',data:zip(job.files)};
 }
}
