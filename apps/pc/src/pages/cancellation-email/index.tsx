import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {exportRequest} from '@/services/dataExport';
import styles from './index.module.css';
interface Email {preview:boolean;deadline:string;recipient:string;token?:string}
export default function CancellationEmail(){
 const [email,setEmail]=useState<Email>();const [error,setError]=useState('');
 useEffect(()=>{let active=true;exportRequest<Email>('email').then(data=>{if(active)setEmail(data);}).catch(e=>{if(active)setError((e as Error).message);});return()=>{active=false;};},[]);
 const url=window.location.origin+'/#/cancellation-download'+(email?.token?'?token='+encodeURIComponent(email.token):'');
 return <main className={styles.page}><header className={styles.top}><strong>SANVIST</strong><Link to="/scenes">返回场景目录</Link></header><article className={styles.mail}><h1>SANVIST 账户注销完成及业务数据下载通知</h1><dl className={styles.metadata}><dt>发件人</dt><dd>SANVIST 服务通知</dd><dt>收件人</dt><dd>{email?.recipient||'数据交付邮箱'}</dd><dt>通知类型</dt><dd>注销完成通知{email?.preview?'（样例）':''}</dd></dl>{error?<p role="alert">{error}</p>:!email?<p>正在读取邮件…</p>:<div className={styles.body}><p>您好：</p><p>您的 SANVIST 账户已完成注销。您可以在<strong>{new Date(email.deadline).toLocaleString('zh-CN',{timeZoneName:'short'})}</strong>之前，点击下方链接下载您的业务数据。</p><a className={styles.primary} href={url} target="_blank" rel="noopener noreferrer">下载业务数据 ↗</a><p>链接将在独立页面打开。进入数据内容前，请验证账户绑定的手机号和验证码，无需登录原账户。</p><p>仅提供您自己的个体租户及本人创建且当前归属本人的企业、代理商租户数据；不包含附件。重新打包或再次下载不会延长最终期限。</p><p className={styles.note}>{email.preview?'当前为邮件样例，账号完成注销后才生成有效领取链接。可通过统一框架推进冷静期完成演示。':'本地原型邮件展示，未真实发送邮件。'}</p></div>}</article></main>;
}
