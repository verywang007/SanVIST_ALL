import { createPortal } from 'react-dom';
import { BottomSheet, SheetBody } from '@/components/BottomSheet/BottomSheet';
import { useState } from 'react';
import { ChevronLeft } from '@/components/icons';
import { groupTenants, TENANT_KIND_LABEL, type AccountTenant } from './data';

/* 注销申请页内复用的小组件 */

export const Header = ({
  title,
  onBack,
  hideBack = false,
}: {
  title: string;
  onBack: () => void;
  hideBack?: boolean;
}) => (
  <div className="sub-hd">
    {!hideBack && <button className="sub-back" type="button" aria-label="返回" onClick={onBack}>
      <ChevronLeft />
    </button>}
    <div className="sub-title">{title}</div>
    <span className="sub-right" />
  </div>
);

export interface AlertSpec {
  title: string;
  message: string;
  cancel?: string;
  ok?: string;
  /** 确认按钮用红字 */
  danger?: boolean;
  onOk?: () => void;
  onCancel?: () => void;
}

/** 系统确认弹窗（kit.css 的 .alert 样式） */
export const Alert = ({ data, onClose }: { data: AlertSpec | null; onClose: () => void }) =>
  !data ? null : (
    <div className="alert-wrap">
      <div className="alert">
        <div className="alert-t">{data.title}</div>
        <p className="alert-m">{data.message}</p>
        <div className="alert-btns">
          <button
            className="alert-btn"
            onClick={() => {
              onClose();
              data.onCancel?.();
            }}
          >
            {data.cancel || '取消'}
          </button>
          <button
            className={'alert-btn ' + (data.danger ? 'danger-text' : 'primary')}
            onClick={() => {
              onClose();
              data.onOk?.();
            }}
          >
            {data.ok || '确认'}
          </button>
        </div>
      </div>
    </div>
  );

const TENANT_GROUPS = [
  {
    key: 'personal',
    title: '个体租户',
    badge: '随账号注销',
    tone: 'danger',
    desc: '账号默认拥有。',
  },
  {
    key: 'created',
    title: '创建的租户',
    badge: '随账号注销',
    tone: 'danger',
    desc: '提交注销申请后，其他成员无法继续访问',
  },
  {
    key: 'joined',
    title: '受邀加入的租户',
    badge: '显示已注销',
    tone: 'muted',
    desc: '租户正常运行，您将无法再访问。',
  },
] as const;

/** 注销后各租户的处理方式 */
export function TenantImpact({ tenants }: { tenants: AccountTenant[] }) {
  const groups = groupTenants(tenants);
  const [owners, setOwners] = useState<Record<string, string>>({});
  const [overlayRoot, setOverlayRoot] = useState<Element | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [ownerSearch, setOwnerSearch] = useState('');
  const candidates = [
    { name: '杨大明', phone: '15673290484' },
    { name: '设备管理员', phone: '13800138000' },
    { name: '安全主管', phone: '13900139000' },
  ];
  const keyword = ownerSearch.trim().toLocaleLowerCase();
  const filteredCandidates = candidates.filter(u => `${u.name} ${u.phone}`.toLocaleLowerCase().includes(keyword));
  return (
    <section className="cancel-section">
      <div className="cancel-section-title">
        名下租户处理方式
        <em>共 {tenants.length} 个</em>
      </div>
      <div className="tenant-groups">
        {TENANT_GROUPS.filter(g => g.key !== 'joined' || groups.joined.length > 0).map(g => (
          <div className={"tenant-group" + (g.key === 'created' ? ' tenant-group-created' : '')} key={g.key}>
            <div className="tenant-group-hd">
              <strong>{g.title}</strong>
              <span className={'tenant-badge is-' + g.tone}>{g.badge}</span>
            </div>
            <p className={"tenant-group-desc" + (g.key === 'created' ? ' tenant-warning' : '')}>{g.desc}</p>
            <ul className="tenant-list">
              {groups[g.key].length === 0 && <li className="tenant-empty">您当前未创建企业或代理商租户</li>}
              {groups[g.key].map(t => (
                <li className="tenant-item" key={t.name + t.kind}>
                  <span className={'tenant-kind is-' + t.kind}>{TENANT_KIND_LABEL[t.kind]}</span>
                  <div className="tenant-item-copy">
                    <div className="tenant-name-row"><strong>{t.name}</strong>
                    {g.key === 'created' && <button type="button" className="tenant-transfer" onClick={e => { setOverlayRoot(e.currentTarget.closest('.cancel-app')); setDraft(owners[t.name] || ''); setOwnerSearch(''); setEditing(t.name); }}>{owners[t.name] ? '重新选择' : '转让租户'}</button>}</div>
                    <span>
                      {t.role}
                      {t.meta ? '：' + t.meta : ''}
                    </span>
                    {owners[t.name] && <span className="tenant-new-owner">新租户负责人：{owners[t.name]}<button type="button" className="tenant-owner-delete" aria-label={'删除' + t.name + '的新负责人'} onClick={() => setOwners(current => { const next = { ...current }; delete next[t.name]; return next; })}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m9 9 6 6m0-6-6 6" stroke="white" strokeWidth="2" strokeLinecap="round"/></svg></button></span>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {overlayRoot && createPortal(<div className="tenant-transfer-overlay" data-open={editing !== null}><BottomSheet open={editing !== null} onClose={() => setEditing(null)} title="选择新租户负责人">
        <SheetBody>
          <p className="tenant-picker-note">{editing} · 请选择一名成员</p>
          <input className="tenant-owner-search" type="search" value={ownerSearch} onChange={e => setOwnerSearch(e.target.value)} placeholder="搜索成员姓名或手机号" aria-label="搜索新租户负责人" />
          <div className="tenant-owner-options" role="radiogroup" aria-label="新租户负责人">
            {filteredCandidates.length === 0 && <p className="tenant-owner-search-empty" role="status">未找到匹配的成员</p>}
            {filteredCandidates.map(u => {
              const value = u.name + ' ' + u.phone;
              return <button type="button" className="tenant-owner-option" role="radio" aria-checked={draft === value} key={u.phone} onClick={() => setDraft(value)}>
                <div><strong>{u.name}</strong><span>{u.phone}</span></div>
                <i className={draft === value ? 'is-selected' : ''}>{draft === value ? '✓' : ''}</i>
              </button>;
            })}
          </div>
          <button type="button" className="cancel-btn" disabled={!draft} onClick={() => { if (editing) setOwners(current => ({ ...current, [editing]: draft })); setEditing(null); }}>确认选择</button>
        </SheetBody>
      </BottomSheet></div>, overlayRoot)}
    </section>
  );
}
