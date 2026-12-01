import { removeItem, STORAGE_KEYS } from '@/services/storage';
import { LegalPage } from '@/components/LegalPage';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DemoBar, DemoButton, DemoText, DemoSelect } from '@/components/DemoBar/DemoBar';
import { DeviceFrame } from '@/components/DeviceFrame/DeviceFrame';
import { PATHS, withQuery } from '@/router/paths';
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
  const avatarDemo = params.get('avatarConsent') === '1';
  const avatarScene = params.get('avatarScene') === 'publish' ? 'publish' : 'comment';
  const [replay, setReplay] = useState(0);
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
          {avatarDemo ? <>
            <DemoSelect label="场景" value={avatarScene} options={[{ value: 'comment', label: '首次发表评论' }, { value: 'publish', label: '首次发布帖子' }]} onChange={v => { navigate(withQuery(PATHS.home, { avatarConsent: '1', avatarScene: v }), { replace: true }); setReplay(k => k + 1); }} />
            <DemoText>个人头像展示授权 · 同意或暂不授权均继续发送，暂不授权展示系统默认头像</DemoText>
            <DemoButton onClick={() => setReplay(k => k + 1)}>重放当前场景</DemoButton>
            <DemoButton onClick={resetAvatar}>清除授权记录</DemoButton>
          </> : <><button type="button" onClick={() => {
            removeItem(STORAGE_KEYS.avatarDisplay);
        
            window.alert('头像授权已清除，下次评论或发布时将重新弹出授权。');
          }}>清除头像授权</button></>}
        </DemoBar>
      }
    >
      <Home key={`${avatarScene}-${replay}`} />
    </DeviceFrame>
  );
}
