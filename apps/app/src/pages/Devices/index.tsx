import {openSharedBusiness} from '@/unified/openBusiness';
import {useState} from 'react';
import {useNavigate,useSearchParams} from 'react-router-dom';
import {DeviceFrame} from '@/components/DeviceFrame/DeviceFrame';
import {StatusBar} from '@/components/StatusBar/StatusBar';
import {PATHS, withQuery} from '@/router/paths';
import {sharedRead} from '@/unified/shared';
import './Devices.css';
interface Device {id:string;alias?:string;type:string;online:boolean;organization?:string;brand?:string;hours?:number;project?:string;}
function Devices(){
 const navigate=useNavigate();const[params]=useSearchParams();const[query,setQuery]=useState('');
 const[devices]=useState(()=>sharedRead<Device[]>('ms_devices',[]));const selected=devices.find(device=>device.id===params.get('device'));
 const list=devices.filter(device=>[device.id,device.alias,device.type].some(text=>text?.toLowerCase().includes(query.trim().toLowerCase())));
 return <><StatusBar signal="dots" network="5g" battery={83}/><header className="devices-header">{params.has('device')?<button aria-label="返回设备列表" onClick={()=>navigate(PATHS.devices)}>‹</button>:null}<h1>{params.has('device')?'设备详情':'设备'}</h1>{!params.has('device')&&<button onClick={()=>openSharedBusiness('bindings')}>绑定设备</button>}</header>
 <main className="devices-content">{params.has('device')?(selected?<article className="device-card"><h2>{selected.alias||selected.id}</h2><p>{selected.id}</p><dl><dt>设备类型</dt><dd>{selected.type}</dd><dt>品牌</dt><dd>{selected.brand||'—'}</dd><dt>状态</dt><dd>{selected.online?'在线':'离线'}</dd><dt>所属组织</dt><dd>{selected.organization||'未分配'}</dd><dt>关联项目</dt><dd>{selected.project||'未分配'}</dd><dt>累计工时</dt><dd>{selected.hours??0} h</dd></dl></article>:<p className="devices-empty">设备不存在或当前账号无权访问</p>):<><label className="devices-search"><span>搜索设备</span><input aria-label="搜索设备编号、昵称或类型" placeholder="设备编号 / 昵称 / 类型" value={query} onChange={event=>setQuery(event.target.value)}/></label><p className="devices-count">共 {devices.length} 台设备{query.trim()?' · 匹配 '+list.length+' 台':''}</p>{list.map(device=><button className="device-card device-link" key={device.id} onClick={()=>navigate(withQuery(PATHS.devices,{device:device.id}))}><div className="device-thumbnail">SANY</div><div><h2>{device.alias||device.type}</h2><p>{device.id}</p><small>{device.brand||'SANY'} · {device.online?'在线':'离线'}</small></div><span aria-hidden="true">›</span></button>)}{!list.length&&<p className="devices-empty">{devices.length?'未找到匹配的设备':'暂无绑定设备，可点击右上角绑定设备'}</p>}</>}</main></>;
}
export default function DevicesPage(){return <DeviceFrame className="pg-devices kit"><Devices/></DeviceFrame>;}
