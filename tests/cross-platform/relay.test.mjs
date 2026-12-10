import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('三端各自订阅自己的服务，不通过工作台转发业务事件',()=>{
 for(const [i,name] of ['app','pc','admin'].entries()){
 const source=readFileSync(new URL(`../../apps/${name}/src/unified/shared.ts`,import.meta.url),'utf8');
 assert.ok(source.includes(`http://127.0.0.1:${5191+i}`));
 assert.ok(source.includes("new EventSource(api+'/api/events')"));
 assert.ok(!source.includes('sanvist:subscribe'));
 }
});
