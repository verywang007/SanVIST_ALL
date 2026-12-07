import { sharedContext } from '@/unified/shared';
export interface ExportJob {id:string;tenant:string;name:string;type:string;status:string;created?:string;snapshot:string;deadline:string;size?:number;final:boolean;modules:{name:string;status:string;count:number;reason?:string}[]}
export interface ExportView {prototype:boolean;user:string;scope:string;status:string;deadline:string|null;now:string;cleanup:string;contact:{phone:string;email:string};tenants:{id:string;name:string;type:string;basis:string;members:string;jobs:ExportJob[]}[];deliveries:{time:string;status:string;channel?:string}[];audit:{time:string;action:string}[];modules:{name:string;tables:string[]}[]}
const client='app';
export async function exportRequest<T>(op:string,body:Record<string,unknown>={}):Promise<T>{
 const response=await fetch('http://127.0.0.1:5180/api/exports/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client,tenant:sharedContext().tenant,...body})});
 if(!response.ok){const error=await response.json();throw Error(error.error||'数据服务不可用');}
 if(op==='download'){
  const blob=await response.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=String(body.id)+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return undefined as T;
 }
 return response.json() as Promise<T>;
}
export const exportDate=(value?:string|null)=>value?new Date(value).toLocaleString(undefined,{timeZoneName:'short'}):'—';
