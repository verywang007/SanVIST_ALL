import { simulatedNow } from '@/unified/shared';
import {
  createRecord,
  formatDateTime,
  isCancelStatus,
  readRecord,
  readStoredRecord,
  saveRecord,
  type CancelRecord,
  type CancelStatus,
  type TenantType,
} from '@/mock/cancellation';

/* =========================================================
   注销申请：状态 → 界面 的全部分支规则
   ---------------------------------------------------------
   业务规则（与 docs/账号注销PRD.md 一致）：
   1. 无平台审核、无硬拦截：提交后直接进入冷静期 COOLING
   2. 来源分 APP 自助 / 后管代客，两种来源客户都可在 APP 内撤销
   3. 冷静期结束后系统执行注销，不可撤销
   页面里不写状态判断，统一查这里的配置表。
   ========================================================= */

/* ── 入口：进入注销页时展示哪个画面 ───────────────────── */

export type CancelScreen = 'notice' | 'confirm' | 'detail';

/** 冷静期 → 冷静期详情；其余（未申请 / 已撤销）→ 申请注销页 */
export function entryScreen(record: CancelRecord): CancelScreen {
  return record.status === 'COOLING' ? 'detail' : 'notice';
}

/* ── 原型演示参数（URL 查询参数）─────────────────────── */

export interface CancelDemoParams {
  /** ?state=COOLING 直接预览冷静期（本机已有冷静期记录时沿用该记录） */
  state?: string | null;
  /** ?reset=1 清空本机记录，从新申请开始 */
  reset?: boolean;
  /** ?source=manual 预览后管代客发起的申请 */
  source?: string | null;
}

export function resolveInitialRecord({ state, reset, source }: CancelDemoParams): CancelRecord {
  if (reset) {
    const r = createRecord('NORMAL');
    saveRecord(r);
    return r;
  }
  const requested = String(state || '').toUpperCase();
  if (isCancelStatus(requested) && requested !== 'NORMAL') {
    const stored = readStoredRecord();
    const record = stored?.status === requested ? stored : createRecord(requested);
    return String(source || '').toLowerCase() === 'manual'
      ? { ...record, source: 'MANUAL', reason: '客户来电申请注销，客服代为提交', tenantContact: undefined }
      : record;
  }
  return readRecord();
}

export function resolveTenant(tenant?: string | null): TenantType {
  return String(tenant || '').toLowerCase() === 'enterprise' ? 'enterprise' : 'individual';
}

/** 状态中文名，用于演示控制条 */
export function statusLabel(status: CancelStatus): string {
  return { NORMAL: '未申请', COOLING: '冷静期', REVOKED: '已撤销', CANCELLED: '已注销' }[status];
}

/* ── 冷静期详情：进度时间线 ──────────────────────────── */

export interface TimelineItem {
  title: string;
  note: string;
  time: string;
  done: boolean;
  current?: boolean;
}

export function buildTimeline(record: CancelRecord): TimelineItem[] {
  return [
    {
      title: '提交注销申请',
      note: record.source === 'MANUAL' ? '客服代为申请' : 'APP 自助申请',
      time: formatDateTime(record.applyTime),
      done: true,
    },
    {
      title: '注销冷静期',
      note: '截止 ' + formatDateTime(record.coolingEnd),
      time: '进行中',
      done: false,
      current: true,
    },
    {
      title: '注销完成',
      note: '账号停止登录',
      time: '待完成',
      done: false,
    },
  ];
}

/* ── 我的 - 设置：注销申请一行右侧的状态摘要 ─────────── */

export function settingsSummary(): string {
  return readStoredRecord()?.status === 'COOLING' ? '冷静期' : '';
}

/** 撤销申请：写入本机记录 */
export function withdrawRecord(record: CancelRecord): CancelRecord {
  const now = simulatedNow().toISOString();
  const next: CancelRecord = { ...record, status: 'REVOKED', revokeTime: now, updatedTime: now };
  saveRecord(next);
  return next;
}
