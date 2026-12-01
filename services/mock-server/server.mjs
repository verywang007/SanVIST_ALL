import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { transition } from '../../packages/workflow/index.mjs';
import { authorize } from '../../packages/permissions/index.mjs';
const runtime=fileURLToPath(new URL('../../data/runtime/',import.meta.url));mkdirSync(runtime,{recursive:true});
const db=new DatabaseSync(process.env.SANVIST_DB || runtime+'prototype.sqlite');
db.exec(`CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY, tenant TEXT, device TEXT, status TEXT, created TEXT); CREATE TABLE IF NOT EXISTS logs(id INTEGER PRIMARY KEY, detail TEXT, created TEXT);`);
const streams=new Set();
const state=()=>({requests:db.prepare('SELECT * FROM requests ORDER BY created DESC').all(),logs:db.prepare('SELECT * FROM logs ORDER BY id DESC LIMIT 100').all()});
function changed(detail){db.prepare('INSERT INTO logs(detail,created) VALUES(?,?)').run(detail,new Date().toISOString());for(const s of streams)s.write('data: '+JSON.stringify(state())+'\n\n');}
function send(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 const origin=req.headers.origin;
 if(origin && !/^http:\/\/(127\.0\.0\.1|localhost):518[0-3]$/.test(origin))return send(res,403,{error:'仅允许本地原型访问'});
 if(origin)res.setHeader('Access-Control-Allow-Origin',origin);
 res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
 if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
 try {
 if(req.method==='GET'&&url.pathname==='/api/state')return send(res,200,state());
 if(req.method==='GET'&&url.pathname==='/api/events'){res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});res.write('data: '+JSON.stringify(state())+'\n\n');streams.add(res);const t=setInterval(()=>res.write(': heartbeat\n\n'),15000);req.on('close',()=>{clearInterval(t);streams.delete(res)});return;}
 if(req.method==='POST'&&url.pathname.startsWith('/api/')){
 let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>65536)throw Object.assign(new Error('请求过大'),{status:413});}const body=JSON.parse(raw||'{}');
 if(url.pathname==='/api/reset'){db.exec('BEGIN; DELETE FROM requests; DELETE FROM logs; COMMIT;');changed('重置联调沙盒');return send(res,200,state());}
 if(url.pathname==='/api/requests'){
 authorize(body.role,'submit');if(!['personal','enterprise','multi'].includes(body.tenant)||typeof body.device!=='string'||!body.device.trim()||body.device.length>100)throw Object.assign(new Error('请选择租户并填写设备编号'),{status:400});
 if(db.prepare("SELECT id FROM requests WHERE tenant=? AND device=? AND status IN ('pending','approved')").get(body.tenant,body.device.trim()))throw Object.assign(new Error('该设备已有待审或通过的申请'),{status:409});
 const id=crypto.randomUUID();db.prepare('INSERT INTO requests VALUES(?,?,?,?,?)').run(id,body.tenant,body.device.trim(),'pending',new Date().toISOString());changed('提交设备绑定申请 '+body.device);return send(res,201,state());}
 const match=url.pathname.match(/^\/api\/requests\/([^/]+)\/(approve|reject|withdraw)$/);
 if(match){authorize(body.role,match[2]);const row=db.prepare('SELECT * FROM requests WHERE id=?').get(match[1]);if(!row)throw Object.assign(new Error('申请不存在'),{status:404});if(row.tenant!==body.tenant)throw Object.assign(new Error('不可操作其他租户申请'),{status:403});const next=transition(row.status,match[2]);db.prepare('UPDATE requests SET status=? WHERE id=?').run(next,row.id);changed(row.device+' '+next);return send(res,200,state());}
 return send(res,404,{error:'接口不存在'});
 }
 if(req.method==='GET'&&['/','/portal.js','/portal.css'].includes(url.pathname)){
 const path=url.pathname==='/'?'index.html':url.pathname.slice(1);res.writeHead(200,{'Content-Type':path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html; charset=utf-8'});return res.end(readFileSync(new URL('../../apps/portal/'+path,import.meta.url)));}
 send(res,404,{error:'资源不存在'});
 }catch(e){send(res,e.status||400,{error:e.message});}
});
server.listen(Number(process.env.PORT||5180),'127.0.0.1');
function close(){for(const s of streams)s.end();server.close(()=>{db.close();process.exit()});}process.on('SIGTERM',close);process.on('SIGINT',close);
