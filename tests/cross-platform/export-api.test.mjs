import {test} from 'node:test';import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {once} from 'node:events';
test('导出 HTTP 流程、ZIP 可解压、注销后独立领取与到期关闭',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sanvist-export-')),base='http://127.0.0.1:15932';const child=spawn(process.execPath,['services/mock-server/server.mjs'],{env:{...process.env,PORT:'15932',SANVIST_DB:join(dir,'test.sqlite')},stdio:'pipe'});let errors='';child.stderr.on('data',d=>errors+=d);
 const post=(path,body={})=>fetch(base+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tenant:'personal',client:'app',...body})});
 const json=async(path,body={})=>{const r=await post(path,body),data=await r.json();assert.equal(r.status,200,JSON.stringify(data));return data;};
 try{
  let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(base+'/api/context')).ok;}catch{}if(ready)break;if(child.exitCode!==null)throw Error(errors);await new Promise(r=>setTimeout(r,30));}assert(ready,errors);
  assert.equal((await fetch(base+'/claim.html')).status,200);
  await json('exports/contact',{phone:'13341312180',email:'owner@example.com'});
  await json('action',{action:'cancellation.set',record:{status:'COOLING'}});
  assert.equal((await post('action',{action:'task.create'})).status,403);
  assert.equal((await post('exports/pack',{tenantId:'multi:multi'})).status,403);
  const job=await json('exports/pack',{tenantId:'personal:personal'});let view;
  for(let i=0;i<50;i++){view=await json('exports/view');if(view.tenants[0].jobs[0].status==='READY')break;await new Promise(r=>setTimeout(r,100));}
  assert.equal(view.tenants[0].jobs[0].status,'READY');const response=await post('exports/download',{id:job.id});assert.equal(response.headers.get('content-type'),'application/zip');const file=join(dir,'data.zip');writeFileSync(file,Buffer.from(await response.arrayBuffer()));const result=execFileSync('/usr/bin/unzip',['-t',file],{encoding:'utf8'});assert(result.includes('No errors'));
  await json('context',{client:'portal',advanceDays:15});const final=await json('exports/view');assert.equal(final.status,'CANCELLED');assert.equal((await post('exports/download',{id:job.id})).status,403);
  const {url}=await json('exports/issue');const token=url.split('#')[1];await fetch(base+'/claim.html');
  const claim=await json('exports/claim',{token,phone:'13341312180',code:'111111'});assert(claim.ticket);assert.equal((await post('exports/claim',{token,phone:'13341312180',code:'111111'})).status,410);
  await json('context',{client:'portal',advanceDays:90});const expired=await json('exports/view');assert.equal(expired.cleanup,'DELETED_SIMULATED');assert.equal((await post('exports/issue')).status,410);
 }finally{const stopped=once(child,'exit');child.kill('SIGTERM');await stopped;rmSync(dir,{recursive:true,force:true});}
});
