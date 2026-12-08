import {currentAccountPhone, matchesAccountPhone} from '@/services/cancellationPhone';
import DataExport from '@/components/DataExport';
import {exportRequest} from '@/services/dataExport';
import { simulatedNow } from '@/unified/shared';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { StatusBar } from '@/components/StatusBar/StatusBar';
import { useToast } from '@/components/Toast/useToast';
import {
  entryScreen,
  resolveInitialRecord,
  withdrawRecord,
  type CancelScreen,
} from '@/flows/cancellation';
import { createRecord, maskPhone, saveRecord, type CancelRecord } from '@/mock/cancellation';
import { PATHS, withQuery } from '@/router/paths';
import { EMPTY_FORM, TENANT_DEMO_CODE, type ApplyForm } from './data';
import { Alert, Header, type AlertSpec } from './parts';
import { ConfirmScreen } from './screens/ConfirmScreen';
import { NoticeScreen } from './screens/NoticeScreen';
import { DetailScreen } from './screens/ResultScreens';

/* =========================================================
   注销申请
   ---------------------------------------------------------
   入口：我 → 设置 → 注销申请
   流程：申请注销（影响 + 手机验证 + 原因）→ 确认申请 → 冷静期详情
   分支规则（入口画面、时间线等）见 flows/cancellation.ts
   ========================================================= */

const TITLES: Partial<Record<CancelScreen, string>> = {
  confirm: '确认申请',
};

function remainingText(end: string): string {
  const diff = Math.max(0, new Date(end).getTime() - simulatedNow().getTime());
  const days = Math.ceil(diff / 86400000);
  return days + '天';
}

export function AccountCancellation() {
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [record, setRecord] = useState<CancelRecord>(() =>
    resolveInitialRecord({ state: params.get('state'), reset: params.get('reset') === '1', source: params.get('source') }),
  );
  const [nav, setNav] = useState<CancelScreen[]>(() => [entryScreen(record)]);
  const [form, setForm] = useState<ApplyForm>(() => ({ ...EMPTY_FORM, phone: currentAccountPhone(), tenantCode: TENANT_DEMO_CODE }));
  const [dialog, setDialog] = useState<AlertSpec | null>(null);
  const [countdown, setCountdown] = useState(() => remainingText(record.coolingEnd));

  const screen = nav[nav.length - 1];
  const tenantContact = form.phone ? '+' + form.dial + ' ' + maskPhone(form.phone) : '';

  const goBack = () => {
    if (nav.length <= 1) return navigate(withQuery(PATHS.mine, { view: 'setting' }));
    setNav(st => st.slice(0, -1));
  };

  /* 冷静期倒计时 */
  useEffect(() => {
    if (record.status !== 'COOLING') return;
    setCountdown(remainingText(record.coolingEnd));
    const id = setInterval(() => setCountdown(remainingText(record.coolingEnd)), 1000);
    return () => clearInterval(id);
  }, [record.status, record.coolingEnd]);

  const submit = () =>
    setDialog({
      title: '确认提交注销申请？',
      message:
        '提交后即进入 15 天冷静期，期间您可以随时撤销申请；冷静期结束后系统将执行注销。',
      cancel: '再想想',
      ok: '确认提交',
      danger: true,
      onOk: async () => {
        if(form.dial !== '86'||!matchesAccountPhone(form.phone)){toast('请输入当前账户绑定的手机号');return;}
        try {if(form.email.trim())await exportRequest('contact',{phone:form.phone,email:form.email});} catch(e){toast((e as Error).message);return;}
        const next: CancelRecord = {
          ...createRecord('COOLING', true),
          reason: form.desc.trim() || '未填写',
          tenantContact,
          deliveryEmail:form.email,
          source: 'APP',
        };
        saveRecord(next);
        setRecord(next);
        setNav(['detail']);
        navigate(PATHS.cancellation, { replace: true });
      },
    });

  const withdraw = () =>
    setDialog({
      title: '确认撤销注销申请？',
      message: '撤销后本次注销流程将终止，账号继续正常使用。如仍需注销，可以重新提交申请。',
      cancel: '继续注销',
      ok: '确认撤销',
      danger: true,
      onOk: () => {
        setRecord(withdrawRecord(record));
        toast('注销申请已撤销');
        navigate(PATHS.home, { replace: true });
      },
    });

  if(record.status==='CANCELLED')return <><StatusBar signal="dots" network="5g" battery={83}/><Header title="注销已生效" onBack={()=>navigate(PATHS.login)}/><main className="cancel-scroll"><p>账号及名下租户已注销，正常业务访问已停止。请通过独立领取链接下载最终数据。</p><DataExport/></main></>;
  return (
    <>
      <StatusBar time="15:19" signal="bars" network="wifi" battery={49} />
      <div className="cancel-app">
        <Header title={TITLES[screen] ?? '注销申请'} hideBack={screen === 'detail'} onBack={goBack} />
        <main className="cancel-main">
          {screen === 'notice' && (
            <NoticeScreen
              form={form}
              setForm={setForm}
              onNext={() => setNav(st => [...st, 'confirm'])}
            />
          )}
          {screen === 'confirm' && (
            <ConfirmScreen form={form} tenantContact={tenantContact} onSubmit={submit} />
          )}
          {screen === 'detail' && (
            <DetailScreen
              record={record}
              countdown={countdown}
              onExit={() => navigate(PATHS.login, { replace: true })}
              onWithdraw={withdraw}
            />
          )}
        </main>
      </div>
      <Alert data={dialog} onClose={() => setDialog(null)} />
    </>
  );
}
