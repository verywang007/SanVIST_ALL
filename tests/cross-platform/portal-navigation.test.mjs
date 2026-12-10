import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('统一工作台只展示三端，不暴露共享业务数据接口',()=>{
 const html=readFileSync(new URL('../../apps/portal/index.html',import.meta.url),'utf8');
 const script=readFileSync(new URL('../../apps/portal/portal.js',import.meta.url),'utf8');
 for(const name of ['app','pc','admin','all'])assert.ok(html.includes(`data-view="${name}"`));
 assert.ok(!/fetch\(|EventSource|\/api\//.test(script));
 assert.ok(script.includes('event.source!==frame.contentWindow'));
});
