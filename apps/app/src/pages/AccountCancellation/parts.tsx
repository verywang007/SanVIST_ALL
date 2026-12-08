import { createPortal } from 'react-dom';
import { BottomSheet, SheetBody } from '@/components/BottomSheet/BottomSheet';
import { useState } from 'react';
import { ChevronLeft } from '@/components/icons';
import { groupTenants, TENANT_KIND_LABEL, type AccountTenant } from './data';
import { useMineOptional } from '../Mine/MineContext';
import type { DialogSpec } from '../Mine/data';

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
  messageAlign?: 'left';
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
        <p className="alert-m" style={{ textAlign: data.messageAlign }}>{data.message}</p>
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
    desc: '账号默认拥有，租户内数据将按规则删除或匿名化。',
  },
  {
    key: 'created',
    title: '创建的租户',
    badge: '随账号注销',
    tone: 'danger',
    desc: '注销后租户下的其他成员也将无法继续访问。可以在「设置-租户管理」中将租户转让给其他人。',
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
export function TenantImpact({ tenants, allowTransfer = true, showMetadata = true, showTreatment = false }: { tenants: AccountTenant[]; allowTransfer?: boolean; showMetadata?: boolean; showTreatment?: boolean }) {
  const mine = useMineOptional();
  const [dialog, setDialog] = useState<AlertSpec | null>(null);
  const confirm = mine?.confirm ?? ((spec: DialogSpec) => setDialog({ title: spec.t, message: spec.m, messageAlign: spec.messageAlign, cancel: spec.cancel, ok: spec.ok, onOk: spec.onOk }));
  const groups = groupTenants(tenants);
  const [transferred, setTransferred] = useState<string[]>([]);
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
      <div className="tenant-groups">
        {TENANT_GROUPS.filter(g => g.key !== 'joined' || groups.joined.length > 0 || transferred.length > 0).map(g => {
          const groupTenants = g.key === 'created'
            ? groups.created.filter(t => !transferred.includes(t.name))
            : g.key === 'joined'
              ? [...groups.joined, ...tenants.filter(t => transferred.includes(t.name)).map(t => ({ ...t, relation: 'joined' as const, role: '', meta: '受邀加入' }))]
              : groups.personal;
          return (
          <div className={"tenant-group" + (g.key === 'created' ? ' tenant-group-created' : '')} key={g.key}>
            <div className="tenant-group-hd">
              <strong>{g.title}</strong>
              {showTreatment && g.badge && <span className={'tenant-badge is-' + g.tone}>{g.badge}</span>}
            </div>
            {showTreatment ? <p className="tenant-group-desc">{g.desc}</p> : g.key === 'personal' && <p className="tenant-group-desc">账号默认拥有。</p>}
            <ul className="tenant-list">
              {groupTenants.length === 0 && g.key === 'created' && <li className="tenant-empty">您当前未创建企业或代理商租户</li>}
              {groupTenants.map(t => (
                <li className="tenant-item" key={t.name + t.kind}>
                  <span className={'tenant-kind is-' + t.kind}>{TENANT_KIND_LABEL[t.kind]}</span>
                  <div className="tenant-item-copy">
                    <div className="tenant-name-row"><strong>{t.name}</strong>
                    {allowTransfer && g.key === 'created' && <button type="button" className="tenant-transfer" onClick={e => { setOverlayRoot(e.currentTarget.closest('.cancel-app')); setDraft(owners[t.name] || ''); setOwnerSearch(''); setEditing(t.name); }}>{owners[t.name] ? '重新选择' : '转让租户'}</button>}</div>
                    {showMetadata && (t.role || t.meta) && <span>{t.role}{t.role && t.meta ? '：' : ''}{t.meta}</span>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
          );
        })}
      </div>
      {allowTransfer && overlayRoot && createPortal(<div className="tenant-transfer-overlay" data-open={editing !== null}><BottomSheet open={editing !== null} onClose={() => setEditing(null)} title="选择新租户负责人">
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
          <button type="button" className="cancel-btn" disabled={!draft} onClick={() => {
            if (!editing) return;
            const tenantName = editing;
            const newOwner = draft;
            setEditing(null);
            confirm({ t: '是否确认转让？', messageAlign: 'left', m: '租户负责人转让后，新负责人将成为该租户的所有者，您将只会是该租户内的受邀用户。确认后您需要重新登录应用。', cancel: '取消', ok: '确认', onOk: () => { setOwners(current => ({ ...current, [tenantName]: newOwner })); setTransferred(current => current.includes(tenantName) ? current : [...current, tenantName]); } });
          }}>确认选择</button>
        </SheetBody>
      </BottomSheet></div>, overlayRoot)}
      {!mine && <Alert data={dialog} onClose={() => setDialog(null)} />}
    </section>
  );
}
