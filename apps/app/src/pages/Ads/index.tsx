import { useState } from 'react';
import { DemoBar, DemoButton } from '@/components/DemoBar/DemoBar';
import { DeviceFrame } from '@/components/DeviceFrame/DeviceFrame';
import { BatteryIcon, SignalIcon, WifiIcon } from '@/components/StatusBar/StatusBar';
import { useToast } from '@/components/Toast/useToast';
import { Skyline } from './Skyline';
import './Ads.css';

/* =========================================================
   个性化推荐授权（独立场景：APP 启动时的系统授权弹窗）
   ========================================================= */

/** 弹窗文案（需求原文） */
const ADS_ALERT = {
  t: '“MySANY”个性化推荐',
  m: '根据您的浏览记录，为您推荐相关产品及资讯信息',
  cancel: '不允许',
  ok: '允许',
};

function Ads() {
  const toast = useToast();
  const [open, setOpen] = useState(true);

  /* 选择后保持结果，通过右上角控制按钮手动重放。 */
  const choose = (ok: boolean) => {
    setOpen(false);
    toast(ok ? '已开启个性化推荐' : '已关闭个性化推荐');

  };

  return (
    <>
      <Skyline />

      {/* 状态栏（含灵动岛 / 返回 App Store） */}
      <div className="sbar">
        <div className="sbar-l">
          <span className="sbar-time">11:45</span>
          <span className="sbar-back">
            <svg viewBox="0 0 8 11" aria-hidden="true">
              <path d="M7.6 0L0 5.5l7.6 5.5z" />
            </svg>
            App Store
          </span>
        </div>
        <div className="sbar-r">
          <SignalIcon variant="bars" />
          <WifiIcon />
          <BatteryIcon level={36} />
        </div>
        <div className="island">
          <span className="il-app">
            <i />
          </span>
          <span className="il-pic" />
        </div>
      </div>

      {/* 分页圆点 */}
      <div className="dots">
        <i />
        <i />
      </div>

      {/* 系统授权弹窗 */}
      {open && (
        <div className="alert-wrap">
          <div className="alert">
            <div className="alert-t">{ADS_ALERT.t}</div>
            <p className="alert-m">{ADS_ALERT.m}</p>
            <div className="alert-btns">
              <button className="alert-btn" onClick={() => choose(false)}>
                {ADS_ALERT.cancel}
              </button>
              <button className="alert-btn primary" onClick={() => choose(true)}>
                {ADS_ALERT.ok}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function AdsPage() {
  const [replay, setReplay] = useState(0);
  return (
    <DeviceFrame className="pg-ads kit" toastDuration={1600} demo={<DemoBar><DemoButton onClick={() => setReplay(value => value + 1)}>重放个性化推荐授权</DemoButton></DemoBar>}>
      <Ads key={replay} />
    </DeviceFrame>
  );
}
