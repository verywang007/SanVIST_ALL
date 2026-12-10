import {spawn} from 'node:child_process';
import net from 'node:net';
async function checkPorts(ports) {
 for (const port of ports) await new Promise((resolve,reject)=>{
  const probe=net.createServer();
  probe.once('error',()=>reject(new Error(`端口 ${port} 已被占用，请先在之前的启动终端按 Ctrl+C，再重新运行。`)));
  probe.listen(port,'127.0.0.1',()=>probe.close(resolve));
 });
}
try { await checkPorts([5183, 5193]); } catch(error) { console.error(error.message); process.exit(1); }
const children=[];
let stopping=false;
function stop(code=0){if(stopping)return;stopping=true;for(const child of children)child.kill('SIGTERM');process.exitCode=code;}
for(const args of [['--watch','mock/services/mock-server/server.mjs'],['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5183','--strictPort']]){
 const child=spawn(process.execPath,args,{cwd:new URL('../',import.meta.url),stdio:'inherit',env:{...process.env,PORT:'5193',SANVIST_UNIFIED:'1'}});children.push(child);
 child.on('error',error=>{console.error(error);stop(1);});child.on('exit',code=>{if(!stopping)stop(code||1);});
}
process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
console.log('admin 原型：http://127.0.0.1:5183（独立数据服务 5193）');
