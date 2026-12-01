import { useNavigate, useSearchParams } from 'react-router-dom';
import { DemoBar, DemoSelect } from '@/components/DemoBar/DemoBar';
import { DeviceFrame } from '@/components/DeviceFrame/DeviceFrame';
import { statusLabel } from '@/flows/cancellation';
import { PATHS, withQuery } from '@/router/paths';
import { AccountCancellation } from './AccountCancellation';
import './AccountCancellation.css';

/* =========================================================
   注销申请页入口 + 原型演示控制
   ---------------------------------------------------------
   ?reset=1                 清空本机记录，从新申请开始
   ?state=COOLING           直接预览冷静期（不写入本机记录）
   ?tenant=enterprise       名下含本人创建的企业 / 代理商租户
   ?source=manual           冷静期预览：后管代客发起的申请
   ========================================================= */

const STATE_OPTIONS = [
  { value: '', label: '读取本机记录' },
  { value: 'NORMAL', label: statusLabel('NORMAL') + '（新申请）' },
  { value: 'COOLING', label: statusLabel('COOLING') },
];
const TENANT_OPTIONS = [
  { value: 'individual', label: '个体 + 受邀加入' },
  { value: 'enterprise', label: '个体 + 自建企业/代理商 + 受邀加入' },
];
const SOURCE_OPTIONS = [
  { value: 'app', label: 'App自助' },
  { value: 'manual', label: '后管代客' },
];
export default function AccountCancellationPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const state = params.get('reset') === '1' ? 'NORMAL' : String(params.get('state') || '').toUpperCase();
  const tenant = params.get('tenant') === 'enterprise' ? 'enterprise' : 'individual';
  const source = params.get('source') === 'manual' ? 'manual' : 'app';

  const go = (next: { state?: string; tenant?: string; source?: string }) => {
    const s = next.state ?? state;
    navigate(
      withQuery(PATHS.cancellation, {
        reset: s === 'NORMAL' ? '1' : undefined,
        state: s && s !== 'NORMAL' ? s : undefined,
        tenant: (next.tenant ?? tenant) === 'enterprise' ? 'enterprise' : undefined,
        source: s === 'COOLING' && (next.source ?? source) === 'manual' ? 'manual' : undefined,
      }),
      { replace: true },
    );
  };

  return (
    <DeviceFrame
      className="pg-cancel kit"
      demo={
        <DemoBar>
          <DemoSelect
            label="申请状态"
            value={state}
            options={STATE_OPTIONS}
            onChange={v => go({ state: v })}
          />
          <DemoSelect
            label="名下租户"
            value={tenant}
            options={TENANT_OPTIONS}
            onChange={v => go({ tenant: v })}
          />
          {state === 'COOLING' && (
            <DemoSelect
              label="注销来源"
              value={source}
              options={SOURCE_OPTIONS}
              onChange={v => go({ source: v })}
            />
          )}
        </DemoBar>
      }
    >
      <AccountCancellation />
    </DeviceFrame>
  );
}
