import {useEffect,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {DeviceFrame} from '@/components/DeviceFrame/DeviceFrame';
import {StatusBar} from '@/components/StatusBar/StatusBar';
import {Header} from '@/pages/AccountCancellation/parts';
import {PATHS,withQuery} from '@/router/paths';
import {exportRequest} from '@/services/dataExport';
import './Sms.css';
interface Message {status:string;preview:boolean;deadline:string;token?:string}
export default function CancellationSms(){
 const navigate=useNavigate();const [message,setMessage]=useState<Message>();const [error,setError]=useState('');
 useEffect(()=>{let active=true;exportRequest<Message>('sms').then(data=>{if(active)setMessage(data);}).catch(e=>{if(active)setError((e as Error).message);});return()=>{active=false;};},[]);
 const link=withQuery(PATHS.cancellationData,{token:message?.token});
 const date=message?new Date(message.deadline).toLocaleString('zh-CN',{year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZoneName:'short'}):'';
 return <DeviceFrame className="pg-cancellation-sms kit"><StatusBar signal="dots" network="5g" battery={83}/><Header title="短信" onBack={()=>navigate(PATHS.directory)}/><main className="sms-reading"><div className="sms-sender"><span>S</span><strong>SANVIST</strong><small>服务通知</small></div>{error?<p role="alert">{error}</p>:!message?<p>正在读取短信…</p>:<><p className="sms-time">{message.preview?'注销完成短信样例':'注销完成后发送'}</p><article className="sms-bubble">【SANVIST】您的 SANVIST 账户已完成注销。您可以在<strong>{date}</strong>之前，点击<Link to={link}>「业务数据下载链接」</Link>下载您的业务数据。进入后需验证手机号和验证码，超过期限将无法下载。</article>{message.preview&&<p className="sms-prototype-note">当前为短信样例，未实际发送。账号完成注销后才会生成有效领取链接；可在统一框架推进冷静期完成演示。</p>}</>}</main></DeviceFrame>;
}
