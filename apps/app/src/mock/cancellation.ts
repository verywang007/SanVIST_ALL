import { sharedRead, simulatedNow } from '@/unified/shared';
import { readJSON, STORAGE_KEYS, writeJSON } from '@/services/storage';

/* =========================================================
   注销申请记录
   注销申请页、登录后去向、设置页状态摘要共用这一条记录。
   状态口径与后管「客户管理 - 注销申请管理」一致。
   ========================================================= */

/** NORMAL 未申请 · COOLING 冷静期 · REVOKED 已撤销 · CANCELLED 已注销（账号不可登录，APP 无对应页面） */
export const CANCEL_STATUSES = ['NORMAL', 'COOLING', 'REVOKED', 'CANCELLED'] as const;

export type CancelStatus = (typeof CANCEL_STATUSES)[number];

/** 账户租户类型（演示用：是否含本人创建的企业 / 代理商租户） */
export type TenantType = 'individual' | 'enterprise';

export interface CancelRecord {
  status: CancelStatus;
  no: string;
  applyTime: string;
  coolingEnd: string;
  finishTime: string;
  reason: string;
  /** 兼容旧记录；当前注销页已合并为统一场景。 */
  tenantType?: TenantType;
  /** 脱敏后的验证手机 */
  tenantContact?: string;
  deliveryEmail?: string;
  /** 注销来源：APP 自助 / MANUAL 后管代客（与后管「注销来源」一致） */
  source?: 'APP' | 'MANUAL';
  revokeTime?: string;
  updatedTime?: string;
}

export const COOLING_DAYS = 15;

export function isCancelStatus(v: unknown): v is CancelStatus {
  return typeof v === 'string' && (CANCEL_STATUSES as readonly string[]).includes(v);
}

function dateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
}

export function createRecord(status: CancelStatus = 'NORMAL', allocateNumber = false): CancelRecord {
  const now = simulatedNow();
  const coolingEnd = new Date(now.getTime() + COOLING_DAYS * 24 * 60 * 60 * 1000);
  const day = dateKey(now);
  const sequence = readJSON<{ day: string; value: number }>(STORAGE_KEYS.cancellationSequence);
  const value = allocateNumber ? (sequence?.day === day ? sequence.value + 1 : 1) : 1;
  if (value > 99) throw new Error('当日申请编号已用完');
  if (allocateNumber) writeJSON(STORAGE_KEYS.cancellationSequence, { day, value });
  return {
    status,
    no: 'ZX-' + day + '-' + String(value).padStart(2, '0'),
    applyTime: now.toISOString(),
    coolingEnd: coolingEnd.toISOString(),
    finishTime: status === 'CANCELLED' ? now.toISOString() : '',
    reason: '不再使用 MySANY',
  };
}

/** 读取本机记录（可能不存在或已损坏） */
export function readStoredRecord(): CancelRecord | null {
  const v = readJSON<CancelRecord>(STORAGE_KEYS.cancellation);
  return v && isCancelStatus(v.status) ? v : null;
}

/** 读取记录，没有则视为未申请 */
export function readRecord(): CancelRecord {
  return readStoredRecord() ?? createRecord('NORMAL');
}

export function saveRecord(record: CancelRecord): void {
  writeJSON(STORAGE_KEYS.cancellation, record);
  Object.assign(record, sharedRead<CancelRecord>(STORAGE_KEYS.cancellation, record));
}

export function formatDateTime(value?: string | Date | null): string {
  const d = value ? new Date(value) : new Date();
  if (isNaN(d.getTime())) return String(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    d.getFullYear() +
    '-' +
    pad(d.getMonth() + 1) +
    '-' +
    pad(d.getDate()) +
    ' ' +
    pad(d.getHours()) +
    ':' +
    pad(d.getMinutes())
  );
}

/** "+86 138****1234" 形式的脱敏手机号 */
export function maskPhone(phone: string): string {
  return '+86 ' + phone.slice(0, 3) + '****' + phone.slice(-4);
}
