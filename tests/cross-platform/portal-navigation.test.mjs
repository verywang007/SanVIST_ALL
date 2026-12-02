import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
test('共享业务打开独立公共页面，切回原页面保留三端位置',()=>{
 class Element{
  constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.hidden=false;this.attributes={};this.active=new Set();this.classList={toggle:(name,on)=>on?this.active.add(name):this.active.delete(name),add:name=>this.active.add(name),remove:name=>this.active.delete(name)};this.contentWindow={postMessage:()=>{}};}
  append(...children){this.children.push(...children);}
  setAttribute(key,value){this.attributes[key]=value;}
  getAttribute(key){return this.attributes[key]??null;}
  addEventListener(){}
  set src(value){this.attributes.src=value;}
  get src(){return this.attributes.src||'';}
  querySelectorAll(selector){return this.children.flatMap(child=>[...(selector==='iframe'&&child.tagName==='iframe'?[child]:[]),...child.querySelectorAll(selector)]);}
  querySelector(selector){if(selector==='iframe[data-mode="original"]')return this.querySelectorAll('iframe').find(frame=>frame.dataset.mode==='original');return null;}
 }
 const ids=Object.fromEntries(['frames','shared','shared-frame','manage','business','original','independent','hide','show'].map(id=>[id,new Element()]));ids['shared-frame'].dataset.src='/center.html?client=portal';
 const buttons=['app','pc','admin','all','manage'].map(value=>{const button=new Element('button');button.dataset.view=value;return button});
 const panels=()=>ids.frames.children;
 const document={body:new Element(),createElement:tag=>new Element(tag),querySelector(selector){if(selector.startsWith('#'))return ids[selector.slice(1)];const match=selector.match(/^\[data-app="(\w+)"\]$/);return match?panels().find(panel=>panel.dataset.app===match[1]):null;},querySelectorAll(selector){if(selector==='[data-app]')return panels();if(selector==='[data-view]')return buttons;return [];}};
 const listeners={};const opened=[];const context=vm.createContext({document,window:{addEventListener:(type,listener)=>(listeners[type]??=[]).push(listener),open:(...args)=>opened.push(args)},location:{search:''},URLSearchParams,URL,crypto});
 const script=readFileSync(new URL('../../apps/portal/portal.js',import.meta.url),'utf8');vm.runInContext(script.slice(0,script.indexOf('async function post(')),context);
 vm.runInContext("show('all')",context);
 const frames=panels().map(panel=>panel.querySelector('iframe[data-mode="original"]'));frames[0].src='http://127.0.0.1:5181/#/home';frames[1].src='http://127.0.0.1:5182/#/devices';frames[2].src='http://127.0.0.1:5183/#/customer/account';const saved=frames.map(frame=>frame.src);
 // 模拟 iframe 内部导航：实际地址改变，但 src 仍是首次加载地址。
 for(const [index,key] of ['app','pc','admin'].entries()){
  buttons.find(button=>button.dataset.view===key).onclick();
  const url=`http://127.0.0.1:${5181+index}/?preview=1#/detail?id=42&tab=history`;
  Object.defineProperty(frames[index].contentWindow,'location',{get(){throw Error('cross origin');}});
  for(const listener of listeners.message)listener({source:frames[index].contentWindow,origin:`http://127.0.0.1:${5181+index}`,data:{type:'sanvist:location',url}});
  // 其他来源不能覆盖当前页。
  for(const listener of listeners.message)listener({source:{},origin:`http://127.0.0.1:${5181+index}`,data:{type:'sanvist:location',url:'https://example.com/'}});
  ids.independent.onclick();assert.equal(opened.pop()[0],url);assert.equal(frames[index].src,saved[index]);
 }
 vm.runInContext("show('all')",context);
 ids.business.onclick();assert.equal(ids.shared.hidden,false);assert.equal(ids.frames.hidden,true);assert.equal(ids['shared-frame'].src,'/center.html?client=portal');assert.deepEqual(frames.map(frame=>frame.src),saved);assert(ids.business.active.has('active'));assert(buttons.every(button=>!button.active.has('active')));
 ids.independent.onclick();assert.equal(opened[0][0],'/center.html?client=portal');
 ids.original.onclick();assert.equal(ids.frames.hidden,false);assert.equal(ids.shared.hidden,true);assert(panels().every(panel=>!panel.hidden));assert.deepEqual(frames.map(frame=>frame.src),saved);
 buttons.find(button=>button.dataset.view==='pc').onclick();ids.business.onclick();ids.original.onclick();assert.equal(panels().find(panel=>panel.dataset.app==='pc').hidden,false);assert.equal(panels().find(panel=>panel.dataset.app==='app').hidden,true);assert.deepEqual(frames.map(frame=>frame.src),saved);
 const request={source:frames[0].contentWindow,origin:'http://127.0.0.1:5181',data:{type:'sanvist:open-business',tab:'bindings'}};
 for(const listener of listeners.message)listener({...request,source:{}});assert.equal(ids.shared.hidden,true);
 for(const listener of listeners.message)listener(request);assert.equal(ids.shared.hidden,false);assert.equal(ids['shared-frame'].src,'/center.html?client=portal&tab=bindings');assert.deepEqual(frames.map(frame=>frame.src),saved);
 ids.original.onclick();assert.equal(panels().find(panel=>panel.dataset.app==='pc').hidden,false);

});
