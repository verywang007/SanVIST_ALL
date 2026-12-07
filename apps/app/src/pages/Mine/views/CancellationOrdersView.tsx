import { Ico } from '../../AccountCancellation/icons';
import { useState } from 'react';
import { ORDER_TYPES, readOrders, pendingOrders, cancelOrder, type OrderKey } from '@/mock/pendingOrders';
import { useMine } from '../MineContext';

export function CancellationOrdersView({ type }: { type?: OrderKey }) {
  const { confirm, toast } = useMine();
  const [, refresh] = useState(0);
  const pending = pendingOrders();
  if (type) return <div className="pf-list cancellation-order-list">
    {readOrders().filter(o => o.type === type).map(o => <div className="pf-row cancellation-order-row" key={o.id}>
      <span className="pf-lbl">{o.id}<small className="cancellation-order-status">{o.status}</small></span>
      {o.status === '处理中' && <button className="cancellation-order-action" onClick={() => confirm({ t: '确认取消此工单？', m: '取消后将停止此工单的后续处理。', ok: '确认取消', onOk: () => { cancelOrder(o.id); refresh(n => n + 1); toast('工单已取消'); } })}>取消工单</button>}
    </div>)}
  </div>;
  return <>
    <div className="cancel-scroll fade-in">
      <div className="cancel-hero">
        <span className="cancel-hero-ico"><Ico.warn /></span>
        <p><strong>{pending.length ? '请先处理进行中的工单' : '工单已全部处理完成'}</strong>为避免注销后仍收到工单跟进通知，请前往对应租户取消或删除正在进行中的工单，全部处理完成后再继续申请注销。</p>
      </div>
      <section className="cancel-section">
        <div className="cancel-section-title">工单处理<em>{pending.length ? `共 ${pending.length} 条待处理` : '全部处理完成'}</em></div>
        <div className="impact-list cancellation-type-list">
          {[...new Set(pending.map(order => order.tenantName))].map(tenantName => (
            <div className="cancellation-tenant-group" key={tenantName}>
            <div className="cancellation-type-row">
              <span className="pf-lbl">{tenantName}</span>
              <span className="pf-val cancellation-count">{pending.filter(order => order.tenantName === tenantName).length} 条待处理</span>
            </div>
            <div className="cancellation-tenant-categories">
              {ORDER_TYPES.map(category => {
                const count = pending.filter(order => order.tenantName === tenantName && order.type === category.key).length;
                return count > 0 ? <div className="cancellation-category-row" key={category.key}><span>{category.title}</span><span>{count} 条待处理</span></div> : null;
              })}
            </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  </>;
}
