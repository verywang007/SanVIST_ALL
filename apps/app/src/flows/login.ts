import { readStoredRecord } from '@/mock/cancellation';
import { PATHS } from '@/router/paths';

/* =========================================================
   登录相关的跳转分支
   ========================================================= */

/** 登录成功后：冷静期内只能看到冷静期详情；否则进入首页 */
export function nextAfterLogin(): string {
  return readStoredRecord()?.status === 'COOLING' ? PATHS.cancellation : PATHS.home;
}
