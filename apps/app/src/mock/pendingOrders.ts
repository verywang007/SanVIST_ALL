import { ACCOUNT_TENANTS } from '@/pages/AccountCancellation/data';
import { readJSON, writeJSON, STORAGE_KEYS } from '@/services/storage';
export const ORDER_TYPES = [
  { key: 'ticket', title: '服务工单' },
  { key: 'inquiry', title: '主机询价' },
  { key: 'delivery', title: '主机交付' },
  { key: 'partsInquiry', title: '配件询价' },
  { key: 'parts', title: '配件交付' },
] as const;
export type OrderKey = typeof ORDER_TYPES[number]['key'];
const ORDER_TENANTS = ACCOUNT_TENANTS.filter(tenant => tenant.relation === 'own');
type Order = { tenantName?: string; id: string; type: OrderKey; status: '处理中' | '已完成' | '已取消' };
// 共用演示数据：我的列表与注销检查使用同一状态源。
export function readOrders(): Order[] {
  const orders: Order[] = readJSON<Order[]>(STORAGE_KEYS.pendingOrders) ?? ORDER_TYPES.flatMap((t, i) => [
    { id: `MY20261204${i}01`, type: t.key, status: '处理中' as const },
    { id: `MY20261204${i}02`, type: t.key, status: '已完成' as const },
  ]);
  return orders.map(order => ({ ...order, tenantName: order.tenantName || ORDER_TENANTS[Math.max(0, ORDER_TYPES.findIndex(type => type.key === order.type)) % ORDER_TENANTS.length].name }));
}
export function pendingOrders(type?: OrderKey) {
  return readOrders().filter(o => o.status === '处理中' && (!type || o.type === type));
}
export function cancelOrder(id: string) {
  writeJSON(STORAGE_KEYS.pendingOrders, readOrders().map(o => o.id === id && o.status === '处理中' ? { ...o, status: '已取消' } : o));
}

/** 仅复现工单前置处理，不变更注销申请记录。 */
export function resetPendingOrders() {
  writeJSON(STORAGE_KEYS.pendingOrders, ORDER_TYPES.flatMap((t, i) => [
    { id: `MY20261204${i}01`, type: t.key, status: '处理中' },
    { id: `MY20261204${i}02`, type: t.key, status: '已完成' },
  ]));
}

