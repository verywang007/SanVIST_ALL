import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const require=createRequire(import.meta.url);
const {transform}=require('../../apps/pc/node_modules/esbuild');
for(const app of ['pc','admin'])test(`${app} 场景目录：跨组排序、嵌套分组、删除保护与刷新恢复`,async()=>{
 const saved=new Map();let slots=[],cursor=0;const effects=[];let prompt='';
 const context=vm.createContext({
  useState(initial){const index=cursor++;if(!(index in slots))slots[index]=typeof initial==='function'?initial():initial;return [slots[index],value=>{slots[index]=typeof value==='function'?value(slots[index]):value}];},
  useEffect(callback){effects.push(callback);},
  localStorage:{getItem:key=>saved.get(key)||null,setItem:(key,value)=>saved.set(key,value)},
  window:{prompt:()=>prompt},document:{addEventListener(){},removeEventListener(){}},crypto,
 });
 const source=readFileSync(new URL(`../../apps/${app}/src/components/EditableDirectory/useDirectory.ts`,import.meta.url),'utf8');
 const {code}=await transform(source,{loader:'ts',format:'esm'});
 vm.runInContext(code.replace(/^import .*?;\n/m,'').replace(/export \{[\s\S]*?\};?\s*$/,''),context);
 const entries=[{id:'a',to:'/a',title:'A',group:'one'},{id:'b',to:'/b',title:'B',group:'one'},{id:'c',to:'/c',title:'C',group:'two'}];
 const groups=[{id:'one',title:'第一组'},{id:'two',title:'第二组'}];
 context.entries=entries;context.groups=groups;
 const render=()=>{cursor=0;effects.length=0;const result=vm.runInContext("useDirectory(entries,groups,'layout')",context);effects.forEach(effect=>effect());return result;};
 const ids=(state,group)=>Array.from(state.entriesIn(group),e=>e.id);
 let state=render();assert.deepEqual(ids(state,'one'),['a','b']);
 state.moveTo('a','two',{id:'c',after:false});state=render();assert.deepEqual(ids(state,'one'),['b']);assert.deepEqual(ids(state,'two'),['a','c']);
 state.shift('a',1);state=render();assert.deepEqual(ids(state,'two'),['c','a']);
 prompt='新增分组';state.addGroup();state=render();const custom=state.sections.find(g=>g.title===prompt);assert(custom);
 prompt='子分组';state.addGroup(custom.id);state=render();const child=state.sections.find(g=>g.title===prompt);assert.equal(child.depth,1);assert(state.deleteReason(custom.id));
 state.moveTo('b',child.id);state=render();assert(state.deleteReason(child.id));
 state.moveTo('b','two');state=render();assert.equal(state.deleteReason('one'),'');state.deleteGroup('one');state=render();assert(!state.sections.some(g=>g.id==='one'));
 state.deleteGroup(child.id);state=render();state.deleteGroup(custom.id);state=render();assert(!state.sections.some(g=>g.id===custom.id));
 prompt='重命名';state.renameGroup('two');state=render();assert.equal(state.groupTitle('two'),prompt);
 state.renamePage('a');state=render();assert.equal(state.edits.pages.a.title,prompt);
 const order=ids(state,'two');slots=[];state=render();assert.deepEqual(ids(state,'two'),order);assert.equal(state.groupTitle('two'),prompt);
 entries.push({id:'new',to:'/new',title:'新增页面',group:'one'});state=render();assert(state.sections.some(g=>g.id==='one'));assert.deepEqual(ids(state,'one'),['new']);
});
