const form=document.querySelector('#verify'),feedback=document.querySelector('#feedback'),packages=document.querySelector('#packages');
const token=location.hash.slice(1);let ticket='';
const date=value=>new Date(value).toLocaleString(undefined,{timeZoneName:'short'});
async function request(op,body){const response=await fetch('/api/exports/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!response.ok)throw Error((await response.json()).error);return response;}
async function claim(renew=false){
 const body=Object.fromEntries(new FormData(form));feedback.textContent='正在核验…';
 try{const result=await(await request('claim',{...body,token,renew})).json();ticket=result.ticket;packages.replaceChildren();feedback.textContent='下载最终截止：'+date(result.deadline);form.hidden=false;
  if(!result.jobs.length){packages.textContent='最终数据包尚未生成，请稍后重新核验领取。';form.hidden=false;}
  for(const job of result.jobs){const article=document.createElement('article'),title=document.createElement('h2'),note=document.createElement('p'),button=document.createElement('button');title.textContent=job.name+' · '+job.type;note.textContent='快照：'+date(job.snapshot)+' · '+({PACKING:'打包中',READY:'可下载',PARTIAL:'部分失败，请检查失败模块',FAILED:'打包失败，请联系客服',EXPIRED:'已到期'}[job.status]||job.status);button.textContent=job.status==='PARTIAL'?'下载已完成数据':'下载最终数据包';button.disabled=!['READY','PARTIAL'].includes(job.status);button.onclick=async()=>{button.disabled=true;try{const response=await request('download',{ticket,id:job.id}),url=URL.createObjectURL(await response.blob()),a=document.createElement('a');a.href=url;a.download=job.id+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){feedback.textContent=e.message;form.hidden=false;}finally{button.disabled=false;}};article.append(title,note);for(const module of job.modules){const p=document.createElement('p');p.textContent=module.name+'：'+(module.status==='FAILED'?module.reason:module.status==='NOT_APPLICABLE'?'不适用（原型尚未接入）':module.count+' 条');article.append(p);}article.append(button);packages.append(article);}
 }catch(e){feedback.textContent=e.message;form.hidden=false;}
}
form.onsubmit=e=>{e.preventDefault();void claim();};document.querySelector('#renew').onclick=()=>{if(form.reportValidity())void claim(true);};
// 页面打开、邮件预读及 GET 请求均不核销领取凭证。
