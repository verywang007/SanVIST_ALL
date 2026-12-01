import { spawnSync } from 'node:child_process';
let failed=false;
for(const name of ['app','pc','admin']) {console.log(`\n[${name}] ${process.argv[2]}`);const r=spawnSync('npm',['run',process.argv[2]],{cwd:new URL(`../apps/${name}/`,import.meta.url),stdio:'inherit'});if(r.status!==0)failed=true;}
process.exitCode=failed?1:0;
