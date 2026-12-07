import {useEffect,useState} from 'react';
import {useNavigate,useSearchParams} from 'react-router-dom';
import {DeviceFrame} from '@/components/DeviceFrame/DeviceFrame';
import {StatusBar} from '@/components/StatusBar/StatusBar';
import {Header} from '@/pages/AccountCancellation/parts';
import DataExport from '@/components/DataExport';
import {exportRequest} from '@/services/dataExport';
import {PATHS} from '@/router/paths';
import '@/pages/AccountCancellation/AccountCancellation.css';
import './Sms.css';
export default function DataClaim(){
 const navigate=useNavigate();const [params]=useSearchParams();const token=params.get('token')||'';
 const [phone,setPhone]=useState(''),[code,setCode]=useState(''),[ticket,setTicket]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[seconds,setSeconds]=useState(0);
 useEffect(()=>{if(!seconds)return;const timer=setTimeout(()=>setSeconds(seconds-1),1000);return()=>clearTimeout(timer);},[seconds]);
 const send=async()=>{setBusy(true);setError('');try{await exportRequest('sms-code',{token,phone});setSent(true);setSeconds(60);}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const verify=async()=>{setBusy(true);setError('');try{const result=await exportRequest<{ticket:string}>('claim',{token,phone,code,renew:true});setTicket(result.ticket);setCode('');}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 return <DeviceFrame className="pg-cancellation-sms pg-cancel kit"><StatusBar signal="dots" network="5g" battery={83}/><Header title={ticket?'业务数据下载':'验证身份'} onBack={()=>ticket?setTicket(''):navigate(PATHS.cancellationSms)}/><main className="sms-claim-content">{!ticket?<section className="sms-verify-card"><h2>验证手机号</h2><p>请输入接收注销完成短信的账户手机号，验证通过后可下载自有租户业务数据，无需登录 APP。</p><form onSubmit={e=>{e.preventDefault();void verify();}}><label>手机号<input type="tel" inputMode="numeric" maxLength={11} value={phone} placeholder="请输入账户手机号" onChange={e=>{setPhone(e.target.value.replace(/\D/g,'').slice(0,11));setCode('');setSent(false);}}/></label><label>验证码<div className="sms-code-row"><input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} placeholder="请输入验证码" onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))}/><button type="button" disabled={busy||seconds>0||!/^1\d{10}$/.test(phone)||!token} onClick={()=>void send()}>{seconds?`${seconds}s 后重发`:'获取验证码'}</button></div></label>{(error||!token)&&<p className="sms-error" role="alert">{error||'请从有效的注销完成短信链接进入。'}</p>}<button className="cancel-btn" disabled={busy||!sent||code.length!==6||!token} type="submit">{busy?'正在验证…':'验证并查看数据'}</button></form><small>本地原型验证码：111111，短信发送与身份核验为模拟。</small></section>:<><p className="sms-verified">身份验证已通过，仅展示您的自有租户数据。<button onClick={()=>{setTicket('');setSent(false);}}>重新验证</button></p><DataExport ticket={ticket}/></>}</main></DeviceFrame>;
}
