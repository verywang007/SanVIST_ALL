import {useEffect,useState} from 'react';
import DataExport from '@/components/DataExport';
import {sharedRead,simulatedNow} from '@/unified/shared';
import './CancellationContent.css';
interface Record {status:string;no:string;applyTime:string;coolingEnd:string;reason:string;source?:string}
const date=(value?:string)=>value?new Date(value).toLocaleString('zh-CN',{timeZoneName:'short'}):'—';
export default function CancellationContent(){
 const read=()=>sharedRead<Record|null>('mysany.cancelPrototype.v1',null);
 const [record,setRecord]=useState(read);
 useEffect(()=>{const timer=setInterval(()=>setRecord(read()),3000);return()=>clearInterval(timer);},[]);
 if(!record)return <p>暂无注销申请。</p>;
 const remaining=Math.max(0,Math.ceil((Date.parse(record.coolingEnd)-+simulatedNow())/86400000));
 const deadline=new Date(Date.parse(record.coolingEnd)+90*86400000).toISOString();
 return <div className="pc-cancellation-content">
  <section className="pc-cancel-summary"><header><div><h2>{record.status==='CANCELLED'?'已注销':'注销中'}</h2><span>{record.status==='CANCELLED'?'已生效':'冷静期'}</span></div>{record.status==='COOLING'&&<strong>{remaining}天<small>后生效</small></strong>}</header>
   <p>{record.source==='MANUAL'?'客服代为申请。':''}冷静期内可下载数据或撤销注销，正常业务访问暂停。数据下载最终截止时间为<strong className="deadline">{date(deadline)}</strong>，注销生效后通过独立领取链接下载，逾期关闭下载。</p>
  </section>
  <DataExport/>

 </div>;
}
