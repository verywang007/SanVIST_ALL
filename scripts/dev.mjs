import {spawn} from 'node:child_process';
const selected=process.argv[2];
if(selected&&!['app','pc','admin'].includes(selected))throw Error('未知应用');
import net from 'node:net';
async function checkPorts(ports) {
 for (const port of ports) await new Promise((resolve,reject)=>{
  const probe=net.createServer();
  probe.once('error',()=>reject(new Error(`端口 ${port} 已被占用，请先在之前的启动终端按 Ctrl+C，再重新运行。`)));
  probe.listen(port,'127.0.0.1',()=>probe.close(resolve));
 });
}
try { await checkPorts(selected ? [5181+['app','pc','admin'].indexOf(selected),5191+['app','pc','admin'].indexOf(selected)] : [5180,5181,5182,5183,5191,5192,5193]); } catch(error) { console.error(error.message); process.exit(1); }
const children=[];let stopping=false;
function stop(code=0){if(stopping)return;stopping=true;for(const child of children)child.kill('SIGTERM');process.exitCode=code;}
const targets=selected?[selected]:['app','pc','admin'];
for(const name of targets){const child=spawn(process.execPath,['scripts/dev.mjs'],{cwd:new URL(`../apps/${name}/`,import.meta.url),stdio:'inherit'});children.push(child);child.on('error',error=>{console.error(error);stop(1)});child.on('exit',code=>{if(!stopping)stop(code||1)});}
if(!selected){const child=spawn(process.execPath,['apps/portal/server.mjs'],{cwd:new URL('../',import.meta.url),stdio:'inherit'});children.push(child);child.on('error',error=>{console.error(error);stop(1)});child.on('exit',code=>{if(!stopping)stop(code||1)});console.log('统一工作台：http://127.0.0.1:5180');}
process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
