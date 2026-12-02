import { Link } from 'react-router-dom';
import { useState, type ReactNode } from 'react';
import { useDirectory, type Entry, type Section } from './useDirectory';
import './EditableDirectory.css';
export default function EditableDirectory({entries:DEFAULT_ENTRIES,groups,title,storageKey,extra}:{entries:Entry[];groups:Section[];title:string;storageKey:string;extra?:ReactNode}){
 const {sections,active,setActive,groupTitle,renameGroup,addGroup,deleteReason,deleteGroup,entriesIn,groupOf,edits,menu,setMenu,dragging,setDragging,dropGroup,setDropGroup,dropCard,setDropCard,groupDropProps,moveTo,endDrag,renamePage,shift}=useDirectory(DEFAULT_ENTRIES,groups,storageKey);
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
    <div className="editable-directory">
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
          <h1>{title}</h1>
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
        <div className="dir-extra">{extra}</div>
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
