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
    desc: '账号默认拥有，租户内数据将按规则删除或匿名化。',
  },
  {
    key: 'created',
    title: '创建的租户',
    badge: '随账号注销',
    tone: 'danger',
    desc: '租户下的其他成员也将无法继续访问。',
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
  return (
    <section className="cancel-section">
      <div className="cancel-section-title">
        名下租户处理方式
        <em>共 {tenants.length} 个</em>
      </div>
      <div className="tenant-groups">
        {TENANT_GROUPS.filter(g => g.key !== 'joined' || groups.joined.length > 0).map(g => (
          <div className="tenant-group" key={g.key}>
            <div className="tenant-group-hd">
              <strong>{g.title}</strong>
              <span className={'tenant-badge is-' + g.tone}>{g.badge}</span>
            </div>
            <p className="tenant-group-desc">{g.desc}</p>
            <ul className="tenant-list">
              {groups[g.key].length === 0 && <li className="tenant-empty">您当前未创建企业或代理商租户</li>}
              {groups[g.key].map(t => (
                <li className="tenant-item" key={t.name + t.kind}>
                  <span className={'tenant-kind is-' + t.kind}>{TENANT_KIND_LABEL[t.kind]}</span>
                  <div className="tenant-item-copy">
                    <strong>{t.name}</strong>
                    <span>
                      {t.role}
                      {t.meta ? ' · ' + t.meta : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
