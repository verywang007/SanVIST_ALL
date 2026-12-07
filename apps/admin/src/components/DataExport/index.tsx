import {useCallback,useEffect,useState} from 'react';
import {exportRequest,exportDate,type ExportView} from '@/services/dataExport';
import './DataExport.css';
const status:Record<string,string>={PACKING:'打包中',READY:'可下载',PARTIAL:'部分失败',FAILED:'打包失败',SUPERSEDED:'已替换',EXPIRED:'已到期'};
export default function DataExport({admin=false,user}:{admin?:boolean;user?:string}){
 const [view,setView]=useState<ExportView>();const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [progress,setProgress]=useState<string|null>(null);
 const [phone,setPhone]=useState('');const [email,setEmail]=useState('');const [contactLoaded,setContactLoaded]=useState(false);
 const refresh=useCallback(async()=>{try{const result=await exportRequest<ExportView>('view',{admin,user});setView(result);setError('');return result;}catch(e){setError((e as Error).message);}},[admin,user]);
 useEffect(()=>{let mounted=true;void refresh().then(result=>{if(result&&mounted){setPhone(result.contact.phone);setEmail(result.contact.email);setContactLoaded(true);}});const timer=setInterval(()=>{void refresh();},3000);return()=>{mounted=false;clearInterval(timer);};},[refresh]);
 const run=async(op:string,body:Record<string,unknown>={})=>{setBusy(true);setError('');try{const result=await exportRequest<{url?:string}>(op,{admin,user,...body});if(result?.url)window.open('http://127.0.0.1:5180'+result.url,'_blank','noopener');await refresh();}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const pack=(tenantId:string,name:string,retryFailed=false)=>{if(window.confirm(`打包 ${name} 的结构化业务数据？包含设备保养、维修、费用、预警、考勤等已开通模块；不包含附件。打包不阻塞注销。`))void run('pack',{tenantId,retryFailed});};
 return <section className="data-export" aria-label="业务数据下载">
  <h2>{admin?'租户数据处理与交付':'业务数据下载'}</h2>
  <p>仅支持本人个体租户及本人创建且当前归属本人的企业、代理商租户；受邀租户不允许下载。导出不包含附件。</p>
  <small>本地原型：ZIP 为当前可用原型数据；通知、身份核验和真实业务库/备份删除为模拟，不代表实际发送或完成清理。</small>
  {error&&<p role="alert" className="export-error">{error}</p>}
  {!view?<p>正在读取…</p>:<>
   <p>账号：{view.status==='COOLING'?'冷静期':view.status==='CANCELLED'?'已注销':view.status==='REVOKED'?'已撤销':'未申请'} · 下载最终截止：{exportDate(view.deadline)}</p>
   <p>数据处理：{view.cleanup==='DELETED_SIMULATED'?'到期原型文件已清理；真实业务数据删除仅模拟':view.cleanup==='CLEANUP_FAILED'?'清理失败，待重试':'按租户分别处理'}</p>
   {view.status!=='CANCELLED'&&contactLoaded&&<fieldset><legend>数据交付联系方式</legend><label>手机号<input aria-label="数据交付手机号" value={phone} onChange={e=>setPhone(e.target.value)}/></label><label>邮箱<input aria-label="数据交付邮箱" type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><button disabled={busy} onClick={()=>void run('contact',{phone,email})}>确认联系方式</button><p>仅用于注销结果、领取通知及到期提醒；通知在原型中模拟发送。</p></fieldset>}
   {view.status==='NORMAL'&&<p>当前为未申请或页面预览状态。请先提交注销申请，或在统一框架演示工具载入冷静期后操作。</p>}
   {!admin&&['NORMAL','REVOKED'].includes(view.status)&&<button disabled={busy} onClick={()=>{if(window.confirm('载入冷静期演示将为当前原型账号创建一笔模拟注销申请，是否继续？'))void run('preview');}}>载入冷静期下载演示</button>}
   {!view.tenants.length&&<p>您暂无可打包下载的自有租户业务数据。</p>}
   {view.tenants.map(tenant=>{
    const latest=tenant.jobs.at(-1);const pending=tenant.jobs.some(job=>job.status==='PACKING');const expired=!!view.deadline&&Date.parse(view.now)>=Date.parse(view.deadline);
    return <article key={tenant.id}><h3>{tenant.name}<span>{tenant.type}</span></h3><p>{tenant.basis} · {tenant.members}</p><p>模块：{view.modules.map(m=>m.name).join('、')}</p>
     <p>状态：{latest?status[latest.status]||latest.status:'未申请'}{latest?.final?' · 最终数据包':''}</p>
     {latest&&<><p>数据截止：{exportDate(latest.snapshot)}</p><p>文件大小：{latest.size?`${(latest.size/1024).toFixed(1)} KB`:'—'}</p></>}
     {pending&&<button onClick={()=>setProgress(progress===tenant.id?null:tenant.id)}>查看进度</button>}
     {(!latest||progress===tenant.id||latest.status==='PARTIAL'||latest.status==='FAILED')&&<ul>{(latest?.modules||view.modules.map(m=>({...m,status:'WAIT',count:0}))).map(m=><li key={m.name}>{m.name}：{m.status==='FAILED'?'失败：'+('reason' in m?m.reason:''):m.status==='NOT_APPLICABLE'?'不适用（原型尚未接入）':m.status==='EMPTY'?'无数据':m.status==='WAIT'?'未申请':pending?'正在生成':`${m.count} 条`}</li>)}</ul>}
     <div className="export-actions">
      {['COOLING','CANCELLED'].includes(view.status)&&!expired&&<button disabled={busy||pending||(!admin&&view.status==='CANCELLED')} onClick={()=>pack(tenant.id,tenant.name,latest?.status==='PARTIAL')}>{latest?.status==='PARTIAL'?'重试失败模块':latest?'重新打包':'打包数据'}</button>}
      {!admin&&view.status!=='CANCELLED'&&tenant.jobs.filter(job=>['READY','PARTIAL'].includes(job.status)).slice(-2).map(job=><button key={job.id} disabled={busy||expired} onClick={()=>void run('download',{id:job.id})}>{job.status==='PARTIAL'?'下载已完成数据':'下载数据包'}{job!==latest?'（上一版本）':''}</button>)}
     </div>
    </article>;
   })}
   {view.status==='CANCELLED'&&!admin&&<button disabled={busy} onClick={()=>void run('issue')}>打开独立领取页（原型通知预览）</button>}
   {admin&&view.status==='CANCELLED'&&<button disabled={busy} onClick={()=>void run('notify')}>重发领取通知（模拟）</button>}
   {admin&&view.cleanup==='CLEANUP_FAILED'&&<button disabled={busy} onClick={()=>void run('cleanup')}>重试清理（模拟）</button>}
   {admin&&<details><summary>下载交付与审计记录</summary>{view.deliveries.map((d,i)=><p key={i}>{exportDate(d.time)} · {d.channel} · {d.status}</p>)}{view.audit.map((a,i)=><p key={i}>{exportDate(a.time)} · {a.action}</p>)}<p>管理员不提供客户文件下载权限；重新打包、重发通知不延长期限。</p></details>}
   <p>冷静期数据包是当时快照。注销生效后冻结最终快照并保留 90 天，通过邮箱、短信独立领取；打包异常不延长期限。</p>
  </>}
 </section>;
}
