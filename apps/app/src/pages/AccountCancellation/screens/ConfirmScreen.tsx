import type { TenantType } from '@/mock/cancellation';
import { ACCOUNT_TENANTS, groupTenants, type ApplyForm } from '../data';

interface Props {
  form: ApplyForm;
  tenantType: TenantType;
  /** 脱敏后的验证手机 */
  tenantContact: string;
  onSubmit: () => void;
}

/** 确认申请信息 */
export function ConfirmScreen({ form, tenantType, tenantContact, onSubmit }: Props) {
  const groups = groupTenants(ACCOUNT_TENANTS[tenantType]);
  const tenantText =
    groups.personal.length + groups.created.length + ' 个租户注销' +
    (groups.joined.length ? '；' + groups.joined.length + ' 个受邀加入的租户中显示为已注销' : '');
  const benefits = '120 积分清零';
  const rows: [string, string][] = [
    ['验证手机', tenantContact],
    ['注销原因', form.desc.trim() || '未填写'],
    ['租户处理', tenantText],
    ['账号权益', benefits],
    ['注销流程', '提交申请 → 15 天冷静期 → 注销完成'],
  ];

  return (
    <>
      <div className="cancel-scroll fade-in">
        <div className="review-user">
          <span className="review-avatar">旺</span>
          <div>
            <strong>旺是旺旺的旺</strong>
            <span>{tenantContact} · 身份验证已通过</span>
          </div>
        </div>
        <div className="cancel-section-title" style={{ marginTop: 14 }}>
          确认申请信息
        </div>
        <dl className="review-card">
          {rows.map(([k, v]) => (
            <div className="review-row" key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="review-notice">
          提交后即进入 15 天冷静期，期间可撤销申请恢复使用；冷静期结束后系统执行注销，注销完成后无法恢复账号。
        </div>
      </div>
      <div className="cancel-foot">
        <button className="cancel-btn" onClick={onSubmit}>
          确认提交
        </button>
      </div>
    </>
  );
}
