import { useEffect, useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_GROUPS } from '@/router/groups';
import { ROUTES } from '@/router/routes';
import { SCENARIOS } from '@/router/scenarios';
import { readJSON, writeJSON, STORAGE_KEYS } from '@/services/storage';
import './Directory.css';

/* =========================================================
   场景目录（原型入口）
   ---------------------------------------------------------
   默认按功能分组：路由页面 + 同功能的分支场景（router/scenarios.ts）。
   分组改名、新增 / 删除分组、页面改名、换组和组内排序都保存在当前浏览器。
   ========================================================= */

let directoryScrollPosition = 0;

interface Entry {
  /** 以链接地址作为页面的唯一标识 */
  id: string;
  to: string;
  title: string;
  note?: string;
  /** 默认所属分组 */
  group: string;
}

interface Section {
  id: string;
  title: string;
  parentId?: string;
}

const groupId = (name: string) => `fn-${name}`;

const DEFAULT_SECTIONS: Section[] = ROUTE_GROUPS.map(name => ({ id: groupId(name), title: name }));

/** 默认顺序：每个路由页面后紧跟同一路径的分支场景，其余分支场景排在分组末尾。
    在组件内调用（ROUTES 与本页互相引用，不能在模块顶层读取） */
const buildEntries = (): Entry[] => ROUTE_GROUPS.flatMap(name => {
  const scenarios = SCENARIOS.filter(s => s.group === name);
  const used = new Set<string>();
  const list: Entry[] = [];
  ROUTES.filter(r => r.group === name).forEach(r => {
    list.push({ id: r.path, to: r.path, title: r.title, note: r.entry, group: groupId(name) });
    scenarios
      .filter(s => s.to.startsWith(r.path + '?'))
      .forEach(s => {
        used.add(s.to);
        list.push({ id: s.to, to: s.to, title: s.title, note: s.note, group: groupId(name) });
      });
  });
  scenarios
    .filter(s => !used.has(s.to))
    .forEach(s => list.push({ id: s.to, to: s.to, title: s.title, note: s.note, group: groupId(name) }));
  return list;
});

interface DirectoryEdits {
  groups: Record<string, string>;
  pages: Record<string, { title?: string; group?: string }>;
  customGroups: Section[];
  deletedGroups: string[];
  /** 全部页面的显示顺序（页面 id），未出现的页面按默认顺序排在后面 */
  order: string[];
}

/** 读取本地调整；旧版本的页面 id 为「分组:序号:地址」，迁移为地址 */
function loadEdits(): DirectoryEdits {
  const saved = readJSON<Partial<DirectoryEdits>>(STORAGE_KEYS.directoryLayout);
  const pages: DirectoryEdits['pages'] = {};
  Object.entries(saved?.pages || {}).forEach(([key, value]) => {
    const id = key.match(/^[^:]+:\d+:(.*)$/)?.[1] ?? key;
    pages[id] = { ...pages[id], ...value };
  });
  return {
    groups: saved?.groups || {},
    pages,
    customGroups: saved?.customGroups || [],
    deletedGroups: saved?.deletedGroups || [],
    order: saved?.order || [],
  };
}

type DropCard = { id: string; after: boolean };

export default function DirectoryPage() {
  const [DEFAULT_ENTRIES] = useState(buildEntries);
  const [edits, setEdits] = useState<DirectoryEdits>(loadEdits);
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
    writeJSON(STORAGE_KEYS.directoryLayout, edits);
  }, [edits]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(null);
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, []);
  useLayoutEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    window.scrollTo({ top: directoryScrollPosition, behavior: 'instant' });
    return () => {
      history.scrollRestoration = previous;
    };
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

  const [query, setQuery] = useState('');
  const keywords = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const filteredEntriesIn = (group: string) => entriesIn(group).filter(entry => {
    const text = [edits.pages[entry.id]?.title, entry.title, entry.to, entry.note, groupTitle(group)].filter(Boolean).join(' ').toLocaleLowerCase();
    return keywords.every(word => text.includes(word));
  });
  const displayedSections = keywords.length ? sections.filter(section => filteredEntriesIn(section.id).length > 0) : sections;
  const resultCount = displayedSections.reduce((count, section) => count + filteredEntriesIn(section.id).length, 0);
  const menuEntry = menu ? DEFAULT_ENTRIES.find(e => e.id === menu.id) : undefined;
  const menuList = menuEntry ? entriesIn(groupOf(menuEntry)) : [];
  const menuIndex = menuList.findIndex(e => e.id === menu?.id);

  return (
    <div className="pg-directory">
      <aside className="dir-sidebar">
        <strong>分组导航</strong>
        <button className="dir-add-group" onClick={() => addGroup()}>
          ＋ 新增一级分组
        </button>
        <p>拖动页面到分组可移动</p>
        {displayedSections.map(section => (
          <div
            key={section.id}
            style={{ marginLeft: section.depth * 14 }}
            className={'dir-nav-row ' + (active === section.id ? 'active ' : '') + (dropGroup === section.id ? 'drop-target' : '')}
            {...groupDropProps(section.id)}
          >
            <button
              onClick={() => {
                setActive(section.id);
                document.getElementById(section.id)?.scrollIntoView({ block: 'start' });
              }}
            >
              {groupTitle(section.id)}
              <em>{filteredEntriesIn(section.id).length}</em>
            </button>
            <button aria-label={`修改${groupTitle(section.id)}名称`} onClick={() => renameGroup(section.id)}>
              ✎
            </button>
            <button title="新增下级分组" aria-label={`为${groupTitle(section.id)}新增下级分组`} onClick={() => addGroup(section.id)}>
              ＋
            </button>
            <button
              title={deleteReason(section.id) || '删除分组'}
              aria-label={`删除${groupTitle(section.id)}`}
              disabled={!!deleteReason(section.id)}
              onClick={() => deleteGroup(section.id)}
            >
              ×
            </button>
          </div>
        ))}
      </aside>
      <div className="dir-wrap">
        <div className="dir-head">
          <h1>MySANY APP 原型 · 场景目录</h1>
          <p>
            按功能分组。拖动页面卡片到另一张卡片的左 / 右侧可调整顺序或换组，拖到分组空白处或左侧导航可放到该组末尾；右键或点击“⋯”可改名、上移 / 下移、移动分组。可新增一级和下级分组，空分组可删除。调整保存在当前浏览器。
          </p>
          <div className="dir-search" role="search" aria-label="搜索场景页面">
            <label>
              <span>搜索页面</span>
              <input type="search" value={query} onChange={event => {setQuery(event.target.value); setMenu(null);}} placeholder="页面名称、路由或说明" />
            </label>
            {query && <button type="button" onClick={() => setQuery('')}>清空</button>}
            <span role="status" aria-live="polite">{keywords.length ? `找到 ${resultCount} 项` : `共 ${resultCount} 项`}</span>
          </div>
          {keywords.length > 0 && resultCount === 0 && <p className="dir-search-empty">未找到匹配页面，请尝试其他关键词。</p>}
        </div>
        {displayedSections.map(section => {
          const list = filteredEntriesIn(section.id);
          return (
            <section
              id={section.id}
              className={'dir-section ' + (dropGroup === section.id ? 'drop-target' : '')}
              key={section.id}
              {...groupDropProps(section.id)}
            >
              <h2>
                {section.parentId && <span className="dir-parent-name">{groupTitle(section.parentId)} / </span>}
                {groupTitle(section.id)}{' '}
                <button aria-label="修改分组名称" onClick={() => renameGroup(section.id)}>
                  ✎
                </button>
              </h2>
              <div className="dir-grid">
                {list.map(entry => (
                  <div
                    className={
                      'dir-card-wrap' +
                      (dragging === entry.id ? ' is-dragging' : '') +
                      (dropCard?.id === entry.id ? (dropCard.after ? ' drop-after' : ' drop-before') : '')
                    }
                    key={entry.id}
                    draggable
                    onDragStart={event => {
                      event.dataTransfer.setData('application/mysany-page', entry.id);
                      event.dataTransfer.effectAllowed = 'move';
                      setDragging(entry.id);
                    }}
                    onDragEnd={endDrag}
                    onDragOver={event => {
                      if (!dragging || dragging === entry.id) return;
                      event.preventDefault();
                      event.stopPropagation();
                      const rect = event.currentTarget.getBoundingClientRect();
                      setDropGroup(null);
                      setDropCard({ id: entry.id, after: event.clientX > rect.left + rect.width / 2 });
                    }}
                    onDrop={event => {
                      event.preventDefault();
                      event.stopPropagation();
                      // 放下时按鼠标位置重新计算，不依赖拖动经过时的状态（可能尚未渲染）
                      const rect = event.currentTarget.getBoundingClientRect();
                      const after = event.clientX > rect.left + rect.width / 2;
                      moveTo(event.dataTransfer.getData('application/mysany-page'), section.id, { id: entry.id, after });
                      endDrag();
                    }}
                    onContextMenu={event => {
                      event.preventDefault();
                      setMenu({ id: entry.id, x: Math.min(event.clientX, window.innerWidth - 260), y: Math.min(event.clientY, window.innerHeight - 280) });
                    }}
                  >
                    <Link
                      className="dir-card"
                      to={entry.to}
                      draggable={false}
                      onClick={() => {
                        directoryScrollPosition = window.scrollY;
                      }}
                    >
                      <strong>{edits.pages[entry.id]?.title || entry.title}</strong>
                      {entry.note && <span>{entry.note}</span>}
                      <code>#{entry.to}</code>
                    </Link>
                    <button
                      className="dir-more"
                      aria-label="页面操作"
                      onClick={event => {
                        const rect = event.currentTarget.getBoundingClientRect();
                        setMenu({ id: entry.id, x: Math.min(rect.left, window.innerWidth - 260), y: Math.min(rect.bottom, window.innerHeight - 280) });
                      }}
                    >
                      ⋯
                    </button>
                  </div>
                ))}
              </div>
              {!list.length && <p>暂无页面，可将页面拖到这里</p>}
            </section>
          );
        })}
      </div>
      {menu && menuEntry && (
        <>
          <div className="dir-menu-mask" onClick={() => setMenu(null)} />
          <div className="dir-menu" style={{ left: Math.max(8, menu.x), top: Math.max(8, menu.y) }}>
            <button onClick={() => renamePage(menu.id)}>修改页面名称</button>
            <button disabled={menuIndex <= 0} onClick={() => shift(menu.id, -1)}>
              上移
            </button>
            <button disabled={menuIndex >= menuList.length - 1} onClick={() => shift(menu.id, 1)}>
              下移
            </button>
            <label>
              移动到分组
              <select value={groupOf(menuEntry)} onChange={event => moveTo(menu.id, event.target.value)}>
                {sections.map(section => (
                  <option key={section.id} value={section.id}>
                    {'　'.repeat(section.depth)}
                    {groupTitle(section.id)}
                  </option>
                ))}
              </select>
            </label>
            <button onClick={() => setMenu(null)}>关闭</button>
          </div>
        </>
      )}
    </div>
  );
}
