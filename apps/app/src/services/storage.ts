import { sharedRead, sharedWrite } from '@/unified/shared';
/* =========================================================
   本地存储
   ---------------------------------------------------------
   所有 localStorage 键名集中在这里，页面不要直接读写 localStorage。
   读写失败（隐私模式、配额满）时静默降级，原型照常可用。
   ========================================================= */

export const STORAGE_KEYS = {
  pendingOrders: 'mysany.pendingOrders.v1',
  avatarUse: 'mysany.avatarUse.v1',
  avatarDisplay: 'mysany.avatarDisplay.v1',
  directoryLayout: 'mysany.directoryLayout.v1',
  warningRiskLevels: 'mysany.warningRiskLevels.v1',
  notificationPermission: 'mysany.notificationPermission.v1',
  warningSettings: 'mysany.warningSettings.v1',
  warningParameters: 'mysany.warningParameters.v1',
  /** Cookie 授权记录（Cookie 授权页、我的 - Cookie 设置共用） */
  cookieConsent: 'mysany.cookieConsent.v1',
  /** 注销申请记录（注销申请页、首页重新登录提示、设置页状态摘要共用） */
  cancellationSequence: 'mysany.cancelSequence.v1',
  cancellation: 'mysany.cancelPrototype.v1',
  /** 本机已同意的协议版本（协议更新提示页） */
  policyAgreedVersion: 'mysany.policy.agreedVersion',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

const LOCAL_KEYS = new Set<string>(['mysany.avatarUse.v1','mysany.avatarDisplay.v1','mysany.directoryLayout.v1','mysany.notificationPermission.v1','ms_cookie_consent','mysany_lang','ms_collapsed','ms_open','ms_route','mysany.policy.agreedVersion']);
export function readText(key: StorageKey): string | null {
 if (LOCAL_KEYS.has(key)) return localStorage.getItem(key);
 const value = sharedRead<unknown>(key, null);
 return value == null ? null : typeof value === 'string' ? value : JSON.stringify(value);
}
export function writeText(key: StorageKey, value: string): void {
 if (LOCAL_KEYS.has(key)) { localStorage.setItem(key,value);return; }
 let data: unknown = value;try { data=JSON.parse(value); } catch { /* text data */ }
 sharedWrite(key,data);
}
export function writeJSON(key: StorageKey, value: unknown): void { if (LOCAL_KEYS.has(key))localStorage.setItem(key,JSON.stringify(value));else sharedWrite(key,value); }
export function removeItem(key: StorageKey): void {if (LOCAL_KEYS.has(key))localStorage.removeItem(key);else sharedWrite(key,null);}
export function readJSON<T>(key: StorageKey): T | null { const raw=readText(key);if(!raw)return null;try{return JSON.parse(raw) as T;}catch{return null;} }
