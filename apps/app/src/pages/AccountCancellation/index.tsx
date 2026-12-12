import {useState} from 'react';
import {PackingDemoContext,type PackingDemoState} from '@/components/DataExport/demo';
import { readStoredRecord } from '@/mock/cancellation';
import { pendingOrders } from '@/mock/pendingOrders';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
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
   ?source=manual           冷静期预览：后管代客发起的申请
   ========================================================= */

const STATE_OPTIONS = [
  { value: 'NORMAL', label: statusLabel('NORMAL') + '（新申请）' },
  { value: 'COOLING', label: statusLabel('COOLING') },
];
const SOURCE_OPTIONS = [
  { value: 'app', label: 'App自助' },
  { value: 'manual', label: '后管代客' },
];
export default function AccountCancellationPage() {
  const [packingState,updatePackingState]=useState<PackingDemoState>('INITIAL');
  const [completedAt,setCompletedAt]=useState<string|null>(null);
  const setPackingState=(next:PackingDemoState)=>{
    setCompletedAt(next==='READY'?new Date().toISOString():null);
    updatePackingState(next);
  };
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requestedState=String(params.get('state')||'').toUpperCase();
  const stored=readStoredRecord();
  const state=params.get('reset')==='1'?'NORMAL':requestedState==='COOLING'?'COOLING':requestedState==='NORMAL'?'NORMAL':stored?.status==='COOLING'?'COOLING':'NORMAL';
  const source = params.get('source') === 'manual' ? 'manual' : 'app';

  const go = (next: { state?: string; source?: string }) => {
    const s = next.state ?? state;
    navigate(
      withQuery(PATHS.cancellation, {
        reset: s === 'NORMAL' ? '1' : undefined,
        skipOrders: s === 'NORMAL' ? '1' : undefined,
        state: s && s !== 'NORMAL' ? s : undefined,
        source: s === 'COOLING' && (next.source ?? source) === 'manual' ? 'manual' : undefined,
      }),
      { replace: true },
    );
  };

  if (pendingOrders().length && (!state || state === 'NORMAL') && params.get('skipOrders') !== '1') return <Navigate to={withQuery(PATHS.mine, { view: 'cancellationOrders' })} replace />;

  return (
    <PackingDemoContext.Provider value={{state:packingState,completedAt,setState:setPackingState}}><DeviceFrame
      className="pg-cancel kit"
      demo={
        <DemoBar>
          <div className="cancellation-demo-controls">
          <DemoSelect
            label="申请状态"
            value={state}
            options={STATE_OPTIONS}
            onChange={v => go({ state: v })}
          />
          {state === 'COOLING' && (
            <DemoSelect
              label="注销来源"
              value={source}
              options={SOURCE_OPTIONS}
              onChange={v => go({ source: v })}
            />
          )}
          <DemoSelect label="打包状态" value={packingState} options={[{value:'INITIAL',label:'初始化'},{value:'PACKING',label:'打包中'},{value:'READY',label:'打包完成'},{value:'FAILED',label:'打包失败'}]} onChange={setPackingState}/>
          </div>
        </DemoBar>
      }
    >
      {/* 状态参数变化时重新初始化流程，确保控制按钮立即生效。 */}
      <AccountCancellation key={`${state}-${source}`} />
    </DeviceFrame></PackingDemoContext.Provider>
  );
}
