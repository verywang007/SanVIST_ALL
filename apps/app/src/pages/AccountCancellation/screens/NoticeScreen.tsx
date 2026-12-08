import { COUNTRIES } from '@/data/countries';
import {matchesAccountPhone} from '@/services/cancellationPhone';
import type { Dispatch, SetStateAction } from 'react';
import { ACCOUNT_TENANTS, groupTenants, TENANT_DEMO_CODE, type ApplyForm } from '../data';
import { Ico } from '../icons';
import { TenantImpact } from '../parts';
import { useResendTimer } from '@/hooks/useResendTimer';
import { useToast } from '@/components/Toast/useToast';

interface Props {
  form: ApplyForm;
  setForm: Dispatch<SetStateAction<ApplyForm>>;
  onNext: () => void;
}

/** 第 1 步：注销须知 + 申请信息 */
export function NoticeScreen({ form, setForm, onNext }: Props) {
  const toast = useToast();
  const [seconds, startTimer] = useResendTimer(60);
  const phoneReady = form.dial === '86' && matchesAccountPhone(form.phone);
  const phoneMismatch = form.phone.length === 11 && !phoneReady;
  const sendCode = () => {
    if (!phoneReady || seconds) return;
    startTimer();
    setForm(f => ({ ...f, tenantCode: '' }));
    toast('验证码已发送');
  };
  const valid = phoneReady && form.tenantCode === TENANT_DEMO_CODE;
  const tenants = ACCOUNT_TENANTS;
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
            {groups.joined.length > 0 && <>，{groups.joined.length} 个租户中您将显示为“已注销”</>}。<b>注销前请将您的数据进行导出</b>，如未导出，<b>冷静期后将进行匿名处理</b>。
          </p>
        </div>

        <TenantImpact tenants={tenants} allowTransfer={false} showMetadata={false} showTreatment />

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
              <div className="tenant-verify-dial"><span aria-hidden="true">+{form.dial} ▾</span>
              <select aria-label="国家或地区区号" value={form.dial} onChange={e => setForm(f => ({ ...f, dial: e.target.value, tenantCode: '' }))}>
                {[...new Set(COUNTRIES.map(country => country.dial))].map(dial => <option key={dial} value={dial}>+{dial} {COUNTRIES.filter(country => country.dial === dial).map(country => country.name).join(' / ')}</option>)}
              </select></div>
              <input className="tenant-verify-input" type="tel" inputMode="numeric" maxLength={11}
                value={form.phone} placeholder="请输入当前账户绑定的手机号" aria-invalid={phoneMismatch} aria-describedby={phoneMismatch?'cancellation-phone-error':undefined}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 11), tenantCode: '' }))} />
            </div>
            {phoneMismatch&&<div id="cancellation-phone-error" className="tenant-verify-error" role="alert">请输入当前账户绑定的手机号</div>}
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
