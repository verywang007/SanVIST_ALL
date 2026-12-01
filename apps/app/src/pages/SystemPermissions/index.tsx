import { useEffect, useState } from 'react';
import { DeviceFrame } from '@/components/DeviceFrame/DeviceFrame';
import { DemoBar, DemoButton, DemoText } from '@/components/DemoBar/DemoBar';
import { BatteryIcon, SignalIcon, WifiIcon } from '@/components/StatusBar/StatusBar';
import { useToast } from '@/components/Toast/useToast';
import { Skyline } from '../Ads/Skyline';
import '../Ads/Ads.css';
import './SystemPermissions.css';

type PermissionKind = 'wireless' | 'notifications' | 'tracking';
const CONTENT = {
  wireless: {
    title: '允许“MySANY”使用无线数据？',
    description: '关闭无线数据时，部分功能可能无法使用。',
    options: ['无线局域网与蜂窝网络', '仅限无线局域网', '不允许'],
  },
  notifications: {
    title: '“MySANY”想给你发送通知',
    description: '通知可能包括提醒、声音和图标标记。可在“设置”中配置相关功能。',
    options: ['不允许', '允许'],
  },
  tracking: {
    title: '允许“MySANY”追踪你在其他公司的 App 和网站上的活动吗？',
    description: '"MySANY"为了帮助我们在统计分析中唯一标识所用，比如性能分析，为了对您投放个性的内容',
    options: ['要求 App 不追踪', '允许'],
  },
};

function PermissionScreen({ kind, open, onChoose }: { kind: PermissionKind; open: boolean; onChoose: (value: string) => void }) {
  const toast = useToast();
  const content = CONTENT[kind];
  return <>
    <Skyline />
    <div className="sbar"><div className="sbar-l"><span className="sbar-time">11:45</span><span className="sbar-back">◀ App Store</span></div><div className="sbar-r"><SignalIcon variant="dots"/><WifiIcon/><BatteryIcon level={36}/></div><div className="island"><span className="il-app"><i/></span><span className="il-pic"/></div></div>
    <div className="dots"><i/><i/></div>
    {open && <div className="permission-scrim"><section className={'permission-dialog '+kind} role="dialog" aria-modal="true" aria-labelledby="permission-title" aria-describedby="permission-description">
      {kind === 'tracking' && <div className="tracking-icon" aria-hidden="true"><svg viewBox="0 0 64 64"><rect width="58" height="58" rx="15" fill="#ff9d25"/><path d="M20 17v7c0 10 23 3 23 18v8" fill="none" stroke="white" strokeWidth="5"/><rect x="14" y="10" width="12" height="15" rx="4" fill="white"/></svg><span>✋</span></div>}
      <h1 id="permission-title">{content.title}</h1><p id="permission-description">{content.description}</p><div className="permission-options">{content.options.map((option,index) => <button className={kind === 'wireless' && index === 2 ? 'blue' : ''} key={option} onClick={() => { onChoose(option); toast(`已选择：${option}`); }}>{option}</button>)}</div>
    </section></div>}
  </>;
}
const PERMISSION_SEQUENCE: PermissionKind[] = ['tracking', 'notifications', 'wireless'];

export default function SystemPermissionPage({ kind }: { kind: PermissionKind }) {
  const [current, setCurrent] = useState<PermissionKind>(kind);
  const [open, setOpen] = useState(true);
  const [choice, setChoice] = useState('未选择');

  useEffect(() => {
    setCurrent(kind);
    setOpen(true);
    setChoice('未选择');
  }, [kind]);

  const choose = (value: string) => {
    setChoice(value);
    const next = PERMISSION_SEQUENCE[PERMISSION_SEQUENCE.indexOf(current) + 1];
    if (next) setCurrent(next);
    else setOpen(false);
  };

  return <DeviceFrame className="pg-ads pg-system-permissions kit" demo={<DemoBar><DemoText>{choice}</DemoText><DemoButton onClick={() => { setCurrent('tracking'); setChoice('未选择'); setOpen(true); }}>重新演示全部授权</DemoButton></DemoBar>}><PermissionScreen kind={current} open={open} onChoose={choose}/></DeviceFrame>;
}
