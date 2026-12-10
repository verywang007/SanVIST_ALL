import {useCallback,useEffect,useState} from 'react';
import {exportRequest,exportDate,type ExportView} from '@/services/dataExport';
import './DataExport.css';
export default function DataExport({admin=false,user,ticket}:{admin?:boolean;user?:string;ticket?:string}){
 const [view,setView]=useState<ExportView>();const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [packingTenant,setPackingTenant]=useState<string|null>(null);
 const refresh=useCallback(async()=>{try{const result=await exportRequest<ExportView>(ticket?'claim-view':'view',{admin,user,ticket});setView(result);setError('');return result;}catch(e){if(ticket)setView(undefined);setError((e as Error).message);}},[admin,user,ticket]);
 useEffect(()=>{void refresh();const timer=setInterval(()=>{void refresh();},3000);return()=>clearInterval(timer);},[refresh]);
 const run=async(op:string,body:Record<string,unknown>={})=>{setBusy(true);setError('');try{const result=await exportRequest<{url?:string}>(ticket&&op==='pack'?'claim-pack':op,{admin,user,ticket,...body});if(result?.url)window.open('http://127.0.0.1:5192'+result.url,'_blank','noopener');await refresh();}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const pack=async(tenantId:string,name:string,retryFailed=false,repack=false)=>{if(!repack&&!window.confirm(`打包 ${name} 的结构化业务数据？导出不包含附件。打包不阻塞注销。`))return;setPackingTenant(tenantId);try{await run('pack',{tenantId,retryFailed});}finally{setPackingTenant(null);}};
 const expired=!!view?.deadline&&!!view?.now&&Date.parse(view.now)>=Date.parse(view.deadline);
 const groups=[{key:'personal',title:'个体租户',tenants:view?.tenants.filter(t=>t.type==='个体租户')||[]},{key:'created',title:'创建的租户',tenants:view?.tenants.filter(t=>t.type!=='个体租户')||[]}];
 return <section className="mobile-data-export cancel-section" aria-label="业务数据下载">
  <div className="cancel-section-title">业务数据下载{view&&<em>共 {view.tenants.length} 个租户</em>}</div>
  {error&&<p role="alert" className="export-error">{error}</p>}
  {!view?<p className="export-note">正在读取…</p>:<>
   <div className="tenant-groups">{groups.filter(group=>group.tenants.length>0).map(group=><div className="tenant-group" key={group.key}>
    <div className="tenant-group-hd"><strong>{group.title}</strong></div>
    <ul className="tenant-list">{group.tenants.map(tenant=>{
     const latest=tenant.jobs.at(-1),pending=packingTenant===tenant.id||latest?.status==='PACKING';
     const downloadable=latest&&['READY','PARTIAL'].includes(latest.status)?latest:undefined;
     const kind=tenant.type==='个体租户'?'personal':tenant.type==='代理商租户'?'agent':'enterprise';
     const enabled=['COOLING','CANCELLED'].includes(view.status)&&!expired&&!(!ticket&&!admin&&view.status==='CANCELLED');
     const failed=latest?.status==='FAILED'||latest?.status==='PARTIAL';
     return <li className="tenant-export-entry" key={tenant.id}>
      <div className="tenant-item">
       <span className={'tenant-kind is-'+kind}>{kind==='personal'?'个体':kind==='agent'?'代理商':'企业'}</span>
       <div className="tenant-item-copy"><strong title={tenant.name}>{tenant.name}</strong><span>{kind==='personal'?'所有者 · 默认租户':'创建者'}{latest?.final?' · 最终数据包':''}</span></div>
       <button className="export-text-action" disabled={busy||pending||!enabled} onClick={()=>pack(tenant.id,tenant.name,latest?.status==='PARTIAL',Boolean(latest))}>{expired?'已到期':pending?'打包中':latest?.status==='PARTIAL'?'重试打包':latest?'重新打包':'打包数据'}</button>
      </div>
      {latest&&!pending&&<div className="export-row-footer"><span>打包时间：{exportDate(latest.created||latest.snapshot)}</span>
       {!admin&&(ticket||view.status!=='CANCELLED')&&downloadable&&<button className="export-text-action export-download" disabled={busy||expired} onClick={()=>void run('download',{id:downloadable.id})}>{downloadable.status==='PARTIAL'?'下载已完成数据':'下载数据包'}</button>}
      </div>}
      {!pending&&failed&&<div className="export-row-status">{latest?.status==='PARTIAL'?'部分模块失败，可下载已完成数据或重试。':'打包失败，请重新打包。'}</div>}
     </li>;
    })}</ul>
   </div>)}</div>
   {!view.tenants.length&&<p className="export-note">您暂无可打包下载的自有租户业务数据。</p>}
   {expired&&<p className="export-note">下载期限已结束，下载入口已关闭。</p>}
   {view.status==='CANCELLED'&&!ticket&&!admin&&!expired&&<button className="export-text-action" disabled={busy} onClick={()=>void run('issue')}>通过独立领取页下载</button>}

  </>}
 </section>;
}
