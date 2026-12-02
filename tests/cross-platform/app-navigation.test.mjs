import {test} from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);const {build}=require('../../apps/app/node_modules/esbuild');const React=require('../../apps/app/node_modules/react');const {renderToStaticMarkup}=require('../../apps/app/node_modules/react-dom/server');const {StaticRouter}=require('../../apps/app/node_modules/react-router-dom/server');
test('APP 四个主页面使用同一导航，设备链接始终一致，登录页无底栏',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sanvist-nav-'));try{
  const src=fileURLToPath(new URL('../../apps/app/src/',import.meta.url));const output=join(dir,'navigation.mjs');
  const result=await build({entryPoints:[src+'components/DeviceFrame/DeviceFrame.tsx'],outfile:output,bundle:true,write:false,format:'esm',platform:'node',jsx:'automatic',alias:{'@':src},loader:{'.css':'local-css'},plugins:[{name:'shared-react',setup(b){b.onResolve({filter:/^(react|react\/jsx-runtime|react-router-dom)$/},args=>({path:require.resolve('../../apps/app/node_modules/'+args.path),external:true}));}}]});
  writeFileSync(output,result.outputFiles.find(file=>file.path.endsWith('.mjs')).text);const{DeviceFrame}=await import(pathToFileURL(output).href);
  for(const route of ['/home','/devices','/audit','/mine','/devices?device=TEST']){
   const html=renderToStaticMarkup(React.createElement(StaticRouter,{location:route},React.createElement(DeviceFrame,{className:'test'},'页面内容')));
   assert.equal((html.match(/aria-label="主导航"/g)||[]).length,1);const nav=html.match(/<nav[\s\S]*?<\/nav>/)[0];
   for(const href of ['/home','/devices','/audit','/mine'])assert(nav.includes('href="'+href+'"'));
   assert.equal((nav.match(/aria-current="page"/g)||[]).length,1);assert(!nav.includes('disabled'));
   const active=nav.match(/<a[^>]*aria-current="page"[^>]*>/)[0];const expected=route.startsWith('/devices')?'/devices':route;assert(active.includes('href="'+expected+'"'));
  }
  const login=renderToStaticMarkup(React.createElement(StaticRouter,{location:'/login'},React.createElement(DeviceFrame,{className:'test'},'登录')));assert(!login.includes('aria-label="主导航"'));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
