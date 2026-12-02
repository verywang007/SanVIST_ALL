import { Link, useSearchParams } from 'react-router-dom';
import { Segmented } from 'antd';
import { APP_TITLE } from '@/config/app';
import { BUILDING_PREFIX, FLAT_LEAVES, MENU } from '@/config/menu';
import { DIRECTORY, FUNCTION_GROUPS, ROLES } from '@/config/directory';
import { PAGES } from '@/router/pages';
import EditableDirectory from '@/components/EditableDirectory';
import type { Entry, Section } from '@/components/EditableDirectory/useDirectory';

type View = 'function' | 'role';
export default function Directory(){
 const [params,setParams]=useSearchParams();
 const view:View=params.get('view')==='role'?'role':'function';
 const categories=view==='function'?FUNCTION_GROUPS:ROLES;
 const groups:Section[]=categories.map(g=>({id:g.key,title:g.title}));
 groups.push({id:'other',title:'其他'});
 const entries:Entry[]=[];
 for(const leaf of FLAT_LEAVES.filter(l=>PAGES[l.path])){
  const entry=DIRECTORY[leaf.path];
  const targets=view==='function'?(entry?[entry.group]:['other']):(entry?.roles.length?entry.roles:['other']);
  for(const group of targets)entries.push({id:`${group}:${leaf.path}`,to:leaf.path,title:leaf.name,group,note:[entry?.desc,leaf.trail.join(' / '),entry?.inferred?'角色待确认':''].filter(Boolean).join(' · ')});
 }
 for(const menu of MENU){
  const leaves=FLAT_LEAVES.filter(l=>l.trail[0]===menu.name&&l.path.startsWith(BUILDING_PREFIX));
  if(!leaves.length)continue;
  const group=`building:${menu.name}`;
  groups.push({id:group,title:`建设中 · ${menu.name}`});
  for(const leaf of leaves)entries.push({id:leaf.path,to:leaf.path,title:leaf.name,group,note:'建设中 · '+leaf.trail.join(' / ')});
 }
 return <EditableDirectory key={view} title={`${APP_TITLE}原型 · 场景目录`}
  storageKey={`sanvist.admin.directoryLayout.${view}.v1`} groups={groups} entries={entries}
  extra={<><Segmented<View> value={view} options={[{label:'按功能',value:'function'},{label:'按角色',value:'role'}]} onChange={v=>setParams(v==='role'?{view:'role'}:{},{replace:true})}/><Link style={{marginLeft:16}} to="/">进入系统 →</Link></>}
 />;
}
