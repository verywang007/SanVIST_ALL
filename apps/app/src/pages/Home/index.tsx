import { removeItem, STORAGE_KEYS } from '@/services/storage';
import { LegalPage } from '@/components/LegalPage';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DemoBar, DemoButton, DemoText, DemoSelect } from '@/components/DemoBar/DemoBar';
import { DeviceFrame } from '@/components/DeviceFrame/DeviceFrame';
import { PATHS, withQuery } from '@/router/paths';
import { BottomSheet, SheetBody } from '@/components/BottomSheet/BottomSheet';
import { ACCOUNTS } from '../Mine/data';
import { switchTenant, sharedContext, sharedRead } from '@/unified/shared';
import { HomeScreen } from './HomeScreen';
import './Home.css';

function Home() {
  const [legal, setLegal] = useState<'privacy' | 'service' | null>(null);

  return (
    <>
      <HomeScreen onLegal={setLegal} />
      {legal && <LegalPage key={legal} kind={legal} onBack={() => setLegal(null)} />}
    </>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const tenant = sharedRead<{ id: string; type: string; status: string }[]>('tenants', []).find(item => item.id === sharedContext().tenant);
  const tenantCancelled = tenant?.type !== 'personal' && ['cancelled', 'canceled', '注销', '已注销'].includes(tenant?.status.toLowerCase() ?? '');
  const avatarDemo = params.get('avatarConsent') === '1';
  const avatarScene = params.get('avatarScene') === 'publish' ? 'publish' : 'comment';
  const [replay, setReplay] = useState(0);
  const [tenantPrompt, setTenantPrompt] = useState<'cancelled' | 'cooling' | null>(null);
  const [switchingTenant, setSwitchingTenant] = useState(false);
  const [switchError, setSwitchError] = useState('');
  const resetAvatar = () => {
    removeItem(STORAGE_KEYS.avatarDisplay);

    setReplay(k => k + 1);
  };
  return (
    <DeviceFrame
      className={"pg-home" + (avatarDemo ? " pg-avatar-demo" : "")}
      toastDuration={1600}
      demo={
        <DemoBar>
          <DemoButton onClick={() => { setTenantPrompt(null); setSwitchingTenant(false); setSwitchError(''); navigate(PATHS.home, { replace: true }); }}>正常首页</DemoButton>
          <DemoButton onClick={() => { setSwitchError(''); setSwitchingTenant(true); }}>切换租户</DemoButton>
          {!avatarDemo && <DemoButton onClick={() => { resetAvatar(); navigate(withQuery(PATHS.home, { avatarConsent: '1' }), { replace: true }); }}>首次头像授权</DemoButton>}
          {avatarDemo ? <>
            <DemoSelect label="场景" value={avatarScene} options={[{ value: 'comment', label: '首次发表评论' }, { value: 'publish', label: '首次发布帖子' }]} onChange={v => { navigate(withQuery(PATHS.home, { avatarConsent: '1', avatarScene: v }), { replace: true }); setReplay(k => k + 1); }} />
            <DemoText>个人头像展示授权 · 同意或暂不授权均继续发送，暂不授权展示系统默认头像</DemoText>
            <DemoButton onClick={() => setReplay(k => k + 1)}>重放当前场景</DemoButton>
            <DemoButton onClick={resetAvatar}>清除授权记录</DemoButton>
          </> : <><DemoButton onClick={() => {
            removeItem(STORAGE_KEYS.avatarDisplay);
        
            window.alert('头像授权已清除，下次评论或发布时将重新弹出授权。');
          }}>清除头像授权</DemoButton></>}
          <DemoButton onClick={() => setTenantPrompt('cancelled')}>触发企业租户已注销</DemoButton>
          <DemoButton onClick={() => setTenantPrompt('cooling')}>触发企业租户注销中</DemoButton>
        </DemoBar>
      }
    >
      <Home key={`${avatarScene}-${replay}`} />
      {!switchingTenant && (tenantCancelled || tenantPrompt) && <div className="tenant-cancel-mask">
        <section className="tenant-cancel-dialog" role="alertdialog" aria-modal="true" aria-labelledby="tenant-cancel-title" aria-describedby="tenant-cancel-message">
          <h2 id="tenant-cancel-title">{tenantPrompt === 'cooling' ? '租户注销中' : '租户已注销'}</h2>
          <p id="tenant-cancel-message">{tenantPrompt === 'cooling' ? '您当前加入的租户提交注销申请，暂不可访问。选择其他租户继续使用。' : '您当前加入的租户已注销，请选择其他租户后继续使用。'}</p>
          <button autoFocus onClick={() => { setSwitchError(''); setSwitchingTenant(true); }}>切换租户</button>
        </section>
      </div>}
      <BottomSheet open={switchingTenant} title="切换身份" onClose={() => setSwitchingTenant(false)}>
        <SheetBody>
          {ACCOUNTS.map(account => (
            <button key={account.id} type="button"
              style={{ display: 'block', width: '100%', padding: '16px 0', border: 0, borderBottom: '1px solid var(--line)', background: 'none', textAlign: 'left', color: 'var(--text-strong)' }}
              onClick={() => {
                try {
                  switchTenant(({ a1: 'personal', a2: 'enterprise', a3: 'agent' } as Record<string, string>)[account.id]);
                  setTenantPrompt(null);
                  setSwitchingTenant(false);
                } catch (error) {
                  setSwitchError(error instanceof Error ? error.message : '切换失败，请重试');
                }
              }}
            >
              <strong>{account.name}</strong>
              <div>{account.tag}</div>
            </button>
          ))}
          {switchError && <p role="alert">{switchError}</p>}
        </SheetBody>
      </BottomSheet>
    </DeviceFrame>
  );
}
