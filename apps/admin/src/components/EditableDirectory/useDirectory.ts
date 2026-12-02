import { useEffect, useState } from 'react';
export interface Entry {id:string;to:string;title:string;note?:string;group:string}
export interface Section {id:string;title:string;parentId?:string}
interface DirectoryEdits {
 groups:Record<string,string>;pages:Record<string,{title?:string;group?:string}>;
 customGroups:Section[];deletedGroups:string[];order:string[];
}
function loadEdits(key:string):DirectoryEdits {
 try {
  const saved=JSON.parse(localStorage.getItem(key)||'null') as Partial<DirectoryEdits>|null;
  return {groups:saved?.groups||{},pages:saved?.pages||{},customGroups:saved?.customGroups||[],deletedGroups:saved?.deletedGroups||[],order:saved?.order||[]};
 }catch{return {groups:{},pages:{},customGroups:[],deletedGroups:[],order:[]};}
}
type DropCard={id:string;after:boolean};
export function useDirectory(DEFAULT_ENTRIES:Entry[],DEFAULT_SECTIONS:Section[],storageKey:string){
  const [edits, setEdits] = useState<DirectoryEdits>(() => loadEdits(storageKey));
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropGroup, setDropGroup] = useState<string | null>(null);
  const [dropCard, setDropCard] = useState<DropCard | null>(null);

  const allGroups = [...DEFAULT_SECTIONS, ...edits.customGroups];
  const knownGroup = (id?: string) => !!id && allGroups.some(g => g.id === id) && !edits.deletedGroups.includes(id);
  const groupOf = (entry: Entry) => {
    const g = edits.pages[entry.id]?.group;
    return knownGroup(g) ? (g as string) : entry.group;
  };
  // 被删除的默认分组若仍有默认页面，继续显示
  const visibleGroups = allGroups.filter(
    group => !edits.deletedGroups.includes(group.id) || DEFAULT_ENTRIES.some(e => groupOf(e) === group.id),
  );
  const sections: (Section & { depth: number })[] = [];
  const appendGroups = (parentId?: string, depth = 0) => {
    visibleGroups
      .filter(group => group.parentId === parentId)
      .forEach(group => {
        sections.push({ ...group, depth });
        appendGroups(group.id, depth + 1);
      });
  };
  appendGroups();

  const [active, setActive] = useState(sections[0]?.id || '');

  const rank = (id: string) => {
    const i = edits.order.indexOf(id);
    return i < 0 ? edits.order.length + DEFAULT_ENTRIES.findIndex(e => e.id === id) : i;
  };
  const entriesIn = (group: string) =>
    DEFAULT_ENTRIES.filter(e => groupOf(e) === group).sort((a, b) => rank(a.id) - rank(b.id));

  useEffect(() => {
    try {localStorage.setItem(storageKey, JSON.stringify(edits));} catch { /* 当前会话仍可整理目录 */ }
  }, [edits, storageKey]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(null);
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, []);
  const groupTitle = (id: string) => edits.groups[id] || allGroups.find(section => section.id === id)?.title || id;
  const renameGroup = (id: string) => {
    const value = window.prompt('修改分组名称', groupTitle(id));
    if (value?.trim()) setEdits(previous => ({ ...previous, groups: { ...previous.groups, [id]: value.trim() } }));
  };
  const addGroup = (parentId?: string) => {
    const value = window.prompt(parentId ? '新增下级分组名称' : '新增一级分组名称');
    if (!value?.trim()) return;
    const id = `custom-${crypto.randomUUID()}`;
    setEdits(previous => ({ ...previous, customGroups: [...previous.customGroups, { id, title: value.trim(), parentId }] }));
    setActive(id);
  };
  const deleteReason = (id: string) =>
    entriesIn(id).length
      ? '分组内有页面，请先将页面移到其他分组'
      : sections.some(section => section.parentId === id)
        ? '请先删除下级分组'
        : '';
  const deleteGroup = (id: string) => {
    if (deleteReason(id)) return;
    setEdits(previous => ({
      ...previous,
      deletedGroups: [...previous.deletedGroups, id],
      customGroups: previous.customGroups.filter(group => group.id !== id),
    }));
    if (active === id) setActive(sections.find(section => section.id !== id)?.id || '');
  };

  /** 把页面移到某分组：有目标页面时插到它前 / 后，否则放到分组末尾 */
  const moveTo = (id: string, group: string, target?: DropCard) => {
    if (!DEFAULT_ENTRIES.some(e => e.id === id) || !sections.some(s => s.id === group)) return;
    if (target?.id === id) return;
    const list = sections.flatMap(s => entriesIn(s.id).map(e => e.id)).filter(x => x !== id);
    let index = list.length;
    if (target) {
      index = list.indexOf(target.id) + (target.after ? 1 : 0);
    } else {
      for (let i = list.length - 1; i >= 0; i--) {
        const e = DEFAULT_ENTRIES.find(x => x.id === list[i]);
        if (e && groupOf(e) === group) {
          index = i + 1;
          break;
        }
      }
    }
    list.splice(index, 0, id);
    setEdits(previous => ({ ...previous, order: list, pages: { ...previous.pages, [id]: { ...previous.pages[id], group } } }));
    setMenu(null);
  };
  /** 组内上移 / 下移一位 */
  const shift = (id: string, step: -1 | 1) => {
    const entry = DEFAULT_ENTRIES.find(e => e.id === id);
    if (!entry) return;
    const group = groupOf(entry);
    const list = entriesIn(group);
    const neighbor = list[list.findIndex(e => e.id === id) + step];
    if (neighbor) moveTo(id, group, { id: neighbor.id, after: step === 1 });
  };
  const renamePage = (id: string) => {
    const entry = DEFAULT_ENTRIES.find(item => item.id === id);
    if (!entry) return;
    const value = window.prompt('修改页面名称', edits.pages[id]?.title || entry.title);
    if (value?.trim())
      setEdits(previous => ({ ...previous, pages: { ...previous.pages, [id]: { ...previous.pages[id], title: value.trim() } } }));
    setMenu(null);
  };

  const endDrag = () => {
    setDragging(null);
    setDropGroup(null);
    setDropCard(null);
  };
  const dropOnGroup = (group: string, event: React.DragEvent) => {
    event.preventDefault();
    moveTo(event.dataTransfer.getData('application/mysany-page'), group);
    endDrag();
  };
  const groupDropProps = (id: string) => ({
    onDragOver: (event: React.DragEvent) => {
      if (!dragging) return;
      event.preventDefault();
      setDropGroup(id);
      setDropCard(null);
    },
    onDragLeave: () => setDropGroup(null),
    onDrop: (event: React.DragEvent) => dropOnGroup(id, event),
  });

  return {sections,active,setActive,groupTitle,renameGroup,addGroup,deleteReason,deleteGroup,entriesIn,groupOf,edits,menu,setMenu,dragging,setDragging,dropGroup,setDropGroup,dropCard,setDropCard,groupDropProps,moveTo,endDrag,renamePage,shift};
}
