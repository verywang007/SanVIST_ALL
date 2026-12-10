import {PackingDemoContext} from './demo';
import {useToast} from '@/components/Toast/useToast';
import {useCallback,useContext,useEffect,useRef,useState} from 'react';
import {exportRequest,exportDate,type ExportView} from '@/services/dataExport';
import './DataExport.css';
import {createPortal} from 'react-dom';
import {ACCOUNT_TENANTS} from '@/pages/AccountCancellation/data';
import {BottomSheet,SheetBody} from '@/components/BottomSheet/BottomSheet';
const commonSections = [
 {name:'整车部件',items:['整车部件']},
 {name:'设备保养',items:['设备保养清单','设备保养记录']},
 {name:'维修管理',items:['维修列表','费用审批','配件管理']},
 {name:'费用核算',items:['费用明细','工作量明细','核算统计']},
 {name:'监控中心',items:['预警中心']},
];
const businessSections = [{name:'人员管理',items:['勤监控','考勤统计','考勤明细']},{name:'重卡车队运营',items:['里程能耗','充电数据','电子围栏']}];
export default function DataExport({admin=false,user,ticket}:{admin?:boolean;user?:string;ticket?:string}){
 const demo=useContext(PackingDemoContext);
 const toast=useToast();
 const rootRef=useRef<HTMLElement>(null);
 const [view,setView]=useState<ExportView>();const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [packingTenant,setPackingTenant]=useState<string|null>(null);
 const refresh=useCallback(async()=>{try{const result=await exportRequest<ExportView>(ticket?'claim-view':'view',{admin,user,ticket});setView(result);setError('');return result;}catch(e){if(ticket)setView(undefined);setError((e as Error).message);}},[admin,user,ticket]);
 useEffect(()=>{void refresh();const timer=setInterval(()=>{void refresh();},3000);return()=>clearInterval(timer);},[refresh]);
 const run=async(op:string,body:Record<string,unknown>={})=>{setBusy(true);setError('');try{const result=await exportRequest<{url?:string}>(ticket&&op==='pack'?'claim-pack':op,{admin,user,ticket,...body});if(result?.url)window.open('http://127.0.0.1:5191'+result.url,'_blank','noopener');await refresh();}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const [selection,setSelection]=useState<{id:string;name:string;personal:boolean;retryFailed:boolean}|null>(null);
 const [selected,setSelected]=useState<string[]>([]);
 const [packNotice,setPackNotice]=useState(false);
 const [noticeTenant,setNoticeTenant]=useState<string|null>(null);
 const [acknowledged,setAcknowledged]=useState<Record<string,number>>({});
 const dismissNotice=()=>{if(noticeTenant)setAcknowledged(current=>({...current,[noticeTenant]:Date.now()+3000}));setPackNotice(false);demo?.setState('PACKING');};
 const sections=selection?.personal?commonSections:[...commonSections,...businessSections];
 const pack=(tenantId:string,name:string,retryFailed=false)=>{const tenant=view?.tenants.find(t=>t.id===tenantId);setSelection({id:tenantId,name,personal:tenant?.type==='个体租户',retryFailed});setSelected([]);};
 const confirmPack=async()=>{if(busy||!selection||!selected.length)return;const target=selection;setPackingTenant(target.id);setBusy(true);setError('');try{await exportRequest(ticket?'claim-pack':'pack',{admin,user,ticket,tenantId:target.id,retryFailed:target.retryFailed,modules:selected});setSelection(null);setNoticeTenant(target.id);setPackNotice(true);await refresh();}catch(e){setError((e as Error).message);}finally{setPackingTenant(null);setBusy(false);}};
 const toggleItems=(items:string[])=>setSelected(current=>items.every(item=>current.includes(item))?current.filter(item=>!items.includes(item)):[...new Set([...current,...items])]);
 const expired=!!view?.deadline&&!!view?.now&&Date.parse(view.now)>=Date.parse(view.deadline);
 const accountTenants=ACCOUNT_TENANTS.map((tenant,index)=>{
  const type=tenant.kind==='personal'?'个体租户':tenant.kind==='agent'?'代理商租户':'企业租户';
  const source=tenant.relation==='own'?view?.tenants.find(item=>item.type===type):undefined;
  return {...source,id:source?.id||`account-tenant-${index}`,name:tenant.name,type,jobs:source?.jobs||[],relation:tenant.relation,role:tenant.role,meta:tenant.meta,available:!!source};
 });
 const displayTenants=!admin&&!ticket?accountTenants.filter(tenant=>tenant.relation==='own'):(view?.tenants||[]).map(tenant=>({...tenant,relation:'own',role:tenant.type==='个体租户'?'所有者':'创建者',meta:'',available:true}));
 const isPacking=(id:string)=>packingTenant===id||(acknowledged[id]||0)>Date.now()||(packNotice&&noticeTenant===id);
 const groups=[{key:'personal',title:'个体租户',tenants:displayTenants.filter(t=>t.type==='个体租户')},{key:'created',title:'创建的租户',tenants:displayTenants.filter(t=>t.type!=='个体租户'&&t.relation==='own')},{key:'joined',title:'受邀加入的租户',tenants:displayTenants.filter(t=>t.relation==='joined')}];
 return <section ref={rootRef} className="mobile-data-export cancel-section" aria-label="业务数据下载">
  <div className="cancel-section-title">业务数据下载{view&&<em>共 {displayTenants.length} 个租户</em>}</div>
  {error&&<p role="alert" className="export-error">{error}</p>}
  {!view?<p className="export-note">正在读取…</p>:<>
   <div className="tenant-groups">{groups.filter(group=>group.tenants.length>0).map(group=><div className={"tenant-group"+(group.key==='created'?' tenant-group-created':'')} key={group.key}>
    <div className="tenant-group-hd"><strong>{group.title}</strong></div>
    <ul className="tenant-list">{group.tenants.map(tenant=>{
     const latest=demo?.state==='INITIAL'||demo?.state==='FAILED'?undefined:tenant.jobs.at(-1),pending=demo?demo.state==='PACKING':isPacking(tenant.id)||latest?.status==='PACKING';
     const downloadable=latest&&['READY','PARTIAL'].includes(latest.status)?latest:undefined;
     const kind=tenant.type==='个体租户'?'personal':tenant.type==='代理商租户'?'agent':'enterprise';
     const enabled=tenant.available&&tenant.relation==='own'&&['COOLING','CANCELLED'].includes(view.status)&&!expired&&!(!ticket&&!admin&&view.status==='CANCELLED');
     const failed=latest?.status==='FAILED'||latest?.status==='PARTIAL';
     return <li className="tenant-export-entry" key={tenant.id}>
      <div className="tenant-item">
       <span className={'tenant-kind is-'+kind}>{kind==='personal'?'个体':kind==='agent'?'代理商':'企业'}</span>
       <div className="tenant-item-copy"><strong title={tenant.name}>{tenant.name}</strong>{latest?.final&&<span>最终数据包</span>}</div>
       {(tenant.relation==='joined'||!tenant.available||expired||pending||demo?.state==='FAILED'||latest)&&<button className="export-text-action" disabled={busy||pending||!enabled} onClick={()=>pack(tenant.id,tenant.name,latest?.status==='PARTIAL')}>{tenant.relation==='joined'?'不可下载':!tenant.available?'暂无数据':expired?'已到期':pending?'打包中':demo?.state==='FAILED'?'重新打包':latest?.status==='PARTIAL'?'重试打包':latest?'重新打包':''}</button>}
      </div>
      {demo?.state==='FAILED'&&<div className="export-row-footer"><span className="export-failed">打包失败</span></div>}
      {demo?.state==='READY'&&<div className="export-row-footer"><span>打包完成 · {demo.completedAt&&new Date(demo.completedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})}</span><button className="export-text-action export-download" onClick={()=>{const job=tenant.jobs.at(-1);if(job&&['READY','PARTIAL'].includes(job.status))void run('download',{id:job.id});else toast('当前为打包完成演示，暂无实际数据包');}}>下载数据包</button></div>}
      {demo?.state!=='READY'&&latest&&!pending&&<div className="export-row-footer"><span>打包时间：{exportDate(latest.created||latest.snapshot)}</span>
       {!admin&&(ticket||view.status!=='CANCELLED')&&downloadable&&<button className="export-text-action export-download" disabled={busy||expired} onClick={()=>void run('download',{id:downloadable.id})}>{downloadable.status==='PARTIAL'?'下载已完成数据':'下载数据包'}</button>}
      </div>}
      {!pending&&failed&&<div className="export-row-status">{latest?.status==='PARTIAL'?'部分模块失败，可下载已完成数据或重试。':'打包失败，请重新打包。'}</div>}
     </li>;
    })}</ul>
   </div>)}</div>
   {!displayTenants.length&&<p className="export-note">您暂无可打包下载的自有租户业务数据。</p>}
   {expired&&<p className="export-note">下载期限已结束，下载入口已关闭。</p>}
   {view.status==='CANCELLED'&&!ticket&&!admin&&!expired&&<button className="export-text-action" disabled={busy} onClick={()=>void run('issue')}>通过独立领取页下载</button>}

  </>}
  {rootRef.current&&createPortal(<div className="mobile-data-export export-overlay"><BottomSheet className="export-content-sheet" open={!!selection} onClose={()=>{if(!busy)setSelection(null);}} title="选择数据内容">
   <SheetBody><div className="export-selection">
    <p>{selection?.name}</p>
    <label className="export-select-all"><input type="checkbox" checked={sections.every(section=>section.items.every(item=>selected.includes(item)))} onChange={()=>toggleItems(sections.flatMap(section=>section.items))}/>全选</label>
    {sections.map(section=><fieldset key={section.name}><legend><label><input type="checkbox" checked={section.items.every(item=>selected.includes(item))} onChange={()=>toggleItems(section.items)}/><strong>{section.name}</strong></label></legend>
     {section.items[0]!==section.name&&section.items.map(item=><label className="export-select-item" key={item}><input type="checkbox" checked={selected.includes(item)} onChange={()=>toggleItems([item])}/>{item}</label>)}
    </fieldset>)}
    {error&&<p role="alert" className="export-error">{error}</p>}
   </div></SheetBody>
   <div className="export-selection-footer"><button type="button" className="cancel-btn" disabled={busy||!selected.length} onClick={()=>void confirmPack()}>{busy?'提交中…':`确认打包（已选 ${selected.length} 项）`}</button>
   </div>
  </BottomSheet>
  <BottomSheet open={packNotice} onClose={dismissNotice} title="打包提示" cancelText="关闭"><SheetBody><div className="export-selection"><p role="status">数据打包中，时间预计10-20分钟，请稍后下载。</p><button className="cancel-btn" onClick={dismissNotice}>我知道了</button></div></SheetBody></BottomSheet>
 </div>,rootRef.current.closest('.device')||rootRef.current)}
 </section>;
}
