import { useNavigate } from 'react-router-dom';
import { PATHS, withQuery } from '@/router/paths';
import { resetPendingOrders } from '@/mock/pendingOrders';
import { useState } from 'react';
import { DemoBar, DemoButton } from '@/components/DemoBar/DemoBar';
import { DeviceFrame } from '@/components/DeviceFrame/DeviceFrame';
import { Mine } from './Mine';
import './Mine.css';

export default function MinePage() {
  const navigate = useNavigate();
  const [replay, setReplay] = useState(0);
  const [dismissedCancelledTenant, setDismissedCancelledTenant] = useState(false);
  return (
    <DeviceFrame className="pg-mine kit" demo={
      <DemoBar>
        <DemoButton onClick={() => {
          resetPendingOrders();
          navigate(withQuery(PATHS.mine, { view: 'cancellationOrders' }));
          setReplay(value => value + 1);
        }}>注销前置条件待处理</DemoButton>

        {new URLSearchParams(window.location.hash.split('?')[1] || '').get('view') === 'cancellationOrders' && <DemoButton onClick={() => navigate(withQuery(PATHS.cancellation, { skipOrders: '1' }))}>注销前工单已处理</DemoButton>}

        <DemoButton onClick={() => setDismissedCancelledTenant(value => !value)}>
          {dismissedCancelledTenant ? '显示已注销租户' : '隐藏已注销租户'}
        </DemoButton>
      </DemoBar>
    }>
      <Mine key={replay} dismissedCancelledTenant={dismissedCancelledTenant} setDismissedCancelledTenant={setDismissedCancelledTenant} />
    </DeviceFrame>
  );
}
