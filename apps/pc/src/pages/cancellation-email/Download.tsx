import {useEffect,useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import DataExport from '@/components/DataExport';
import {exportRequest} from '@/services/dataExport';
import styles from './index.module.css';
export default function CancellationDownload(){
 const [params]=useSearchParams();const token=params.get('token')||'';
 const [phone,setPhone]=useState(''),[code,setCode]=useState(''),[ticket,setTicket]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[seconds,setSeconds]=useState(0);
 useEffect(()=>{if(!seconds)return;const timer=setTimeout(()=>setSeconds(seconds-1),1000);return()=>clearTimeout(timer);},[seconds]);
 const send=async()=>{setBusy(true);setError('');try{await exportRequest('sms-code',{token,phone});setSent(true);setSeconds(60);}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const verify=async()=>{setBusy(true);setError('');try{const result=await exportRequest<{ticket:string}>('claim',{token,phone,code,renew:true});setTicket(result.ticket);setCode('');}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 return <main className={styles.page}><header className={styles.top}><strong>SANVIST</strong><span>注销业务数据领取</span></header>{!ticket?<section className={styles.verify}><h1>验证账户手机号</h1><p>验证通过后可查看并下载自有租户业务数据，无需登录 APP 或 PC 账户。</p><form onSubmit={e=>{e.preventDefault();void verify();}}><label>手机号<input type="tel" maxLength={11} autoComplete="tel" value={phone} placeholder="请输入账户绑定的手机号" onChange={e=>{setPhone(e.target.value.replace(/\D/g,'').slice(0,11));setCode('');setSent(false);}}/></label><label>验证码<div className={styles.codeRow}><input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} placeholder="请输入 6 位验证码" onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))}/><button type="button" disabled={busy||seconds>0||!/^1\d{10}$/.test(phone)||!token} onClick={()=>void send()}>{seconds?`${seconds}s 后重发`:'获取验证码'}</button></div></label>{(error||!token)&&<p className={styles.error} role="alert">{error||'请从有效的注销完成邮件链接进入。'}</p>}<button className={styles.primary} type="submit" disabled={busy||!sent||code.length!==6||!token}>{busy?'正在验证…':'验证并查看数据'}</button></form><p className={styles.note}>本地原型：验证码 111111，发送及核验为模拟。</p></section>:<section className={styles.download}><div className={styles.downloadHead}><h1>业务数据下载</h1><button onClick={()=>{setTicket('');setSent(false);}}>重新验证</button></div><p>身份验证已通过。重新打包直接开始，无需再次输入手机号或验证码；验证过期后需重新核验。</p><DataExport ticket={ticket}/></section>}</main>;
}
