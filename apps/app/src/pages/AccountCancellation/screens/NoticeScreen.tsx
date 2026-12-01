import type { Dispatch, SetStateAction } from 'react';
import { type TenantType } from '@/mock/cancellation';
import { ACCOUNT_TENANTS, groupTenants, TENANT_DEMO_CODE, type ApplyForm } from '../data';
import { Ico } from '../icons';
import { TenantImpact } from '../parts';
import { useResendTimer } from '@/hooks/useResendTimer';
import { useToast } from '@/components/Toast/useToast';

interface Props {
  form: ApplyForm;
  setForm: Dispatch<SetStateAction<ApplyForm>>;
  tenantType: TenantType;
  onNext: () => void;
}

/** 第 1 步：注销须知 + 申请信息 */
export function NoticeScreen({ form, setForm, tenantType, onNext }: Props) {
  const toast = useToast();
  const [seconds, startTimer] = useResendTimer(60);
  const phoneReady = /^1\d{10}$/.test(form.phone);
  const sendCode = () => {
    if (!phoneReady || seconds) return;
    startTimer();
    setForm(f => ({ ...f, tenantCode: '' }));
    toast('验证码已发送');
  };
  const valid = phoneReady && form.tenantCode === TENANT_DEMO_CODE;
  const tenants = ACCOUNT_TENANTS[tenantType];
  const groups = groupTenants(tenants);
  const removed = groups.personal.length + groups.created.length;

  return (
    <>
      <div className="cancel-scroll fade-in">
        <div className="cancel-hero">
          <span className="cancel-hero-ico">
            <Ico.warn />
          </span>
          <p>
            <strong>注销后账号不可恢复</strong>
            {removed} 个租户将随账号注销
            {groups.joined.length > 0 && <>，{groups.joined.length} 个租户中您将显示为“已注销”</>}。
          </p>
        </div>

        <TenantImpact tenants={tenants} />

        <section className="cancel-section">
          <div className="cancel-section-title">其他影响</div>
          <div className="impact-list">
            {[
              [<Ico.shield />, '必要业务记录将去标识化保留', '订单、维护、授权及审计记录按规则保存'],
              [<Ico.gift />, '积分和未使用权益将清零', '星星、积分和活动权益注销后无法找回'],
            ].map(([ico, title, desc], i) => (
              <div className="impact-row" key={i}>
                <span className="impact-dot">{ico}</span>
                <div className="impact-copy">
                  <strong>{title}</strong>
                  <p>{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="cancel-section">
          <div className="tenant-verify-card">
            <div className="tenant-verify-row">
              <label>手机号</label>
              <input className="tenant-verify-input" type="tel" inputMode="numeric" maxLength={11}
                value={form.phone} placeholder="请输入 11 位手机号"
                onChange={e => setForm(f => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 11), tenantCode: '' }))} />
            </div>
            <div className="tenant-verify-row">
              <label>验证码</label>
              <input className="tenant-verify-input tenant-verify-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                value={form.tenantCode} placeholder="请输入短信验证码"
                onChange={e => setForm(f => ({ ...f, tenantCode: e.target.value.replace(/\D/g, '').slice(0, 6) }))} />
              <button className="tenant-verify-send" disabled={!phoneReady || seconds > 0} onClick={sendCode}>
                {seconds ? seconds + 's 后重发' : '获取验证码'}
              </button>
            </div>
            {form.tenantCode.length === 6 && form.tenantCode !== TENANT_DEMO_CODE && <div className="tenant-verify-error">验证码不正确</div>}
          </div>
          <textarea
            className="reason-note"
            maxLength={200}
            value={form.desc}
            onChange={e => setForm(f => ({ ...f, desc: e.target.value }))}
            placeholder="注销原因（选填）"
          />
          <div className="text-count">{form.desc.length}/200</div>
        </section>

      </div>
      <div className="cancel-foot">
        <button className="cancel-btn" disabled={!valid} onClick={onNext}>
          提交
        </button>
      </div>
    </>
  );
}
