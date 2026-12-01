import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
test('真实 API：事件同步、租户隔离、冲突校验及重启持久化',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sanvist-test-'));let child;
 const base='http://127.0.0.1:15880';
 async function start(){child=spawn(process.execPath,['services/mock-server/server.mjs'],{env:{...process.env,PORT:'15880',SANVIST_DB:join(dir,'test.sqlite')},stdio:'pipe'});for(let i=0;i<100;i++){try{if((await fetch(base+'/api/state')).ok)return;}catch{}await new Promise(r=>setTimeout(r,30));}throw Error('server not ready');}
 async function stop(){const done=once(child,'exit');child.kill('SIGTERM');await done;}
 async function post(path,body){const r=await fetch(base+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return {status:r.status,data:await r.json()};}
 try{await start();const controller=new AbortController();const stream=await fetch(base+'/api/events',{signal:controller.signal});const reader=stream.body.getReader();await reader.read();
 let r=await post('requests',{role:'applicant',tenant:'personal',device:'TEST-001'});assert.equal(r.status,201);const id=r.data.requests[0].id;
 const event=await Promise.race([reader.read(),new Promise((_,reject)=>setTimeout(()=>reject(Error('SSE timeout')),2000))]);assert.match(new TextDecoder().decode(event.value),/TEST-001/);controller.abort();
 assert.equal((await post(`requests/${id}/approve`,{role:'applicant',tenant:'personal'})).status,403);
 assert.equal((await post(`requests/${id}/approve`,{role:'reviewer',tenant:'enterprise'})).status,403);
 assert.equal((await post(`requests/${id}/withdraw`,{role:'applicant',tenant:'personal'})).status,200);
 assert.equal((await post(`requests/${id}/approve`,{role:'reviewer',tenant:'personal'})).status,409);
 await stop();await start();const state=await(await fetch(base+'/api/state')).json();assert.equal(state.requests[0].status,'withdrawn');assert.equal(state.logs.length,2);
 assert.equal((await post('reset',{})).data.requests.length,0);
 }finally{if(child?.exitCode===null)await stop();rmSync(dir,{recursive:true,force:true});}
});
