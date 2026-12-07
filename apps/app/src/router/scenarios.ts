import { PATHS, withQuery } from './paths';
import type { RouteGroup } from './groups';

/* =========================================================
   场景目录：同一页面因角色 / 状态不同而出现的分支，逐条列出直达链接。
   新增分支时在这里补一条，并指定所属功能分组；评审时打开目录即可逐个查看。
   ========================================================= */

export interface Scenario {
  title: string;
  to: string;
  note?: string;
  group: RouteGroup;
}

export const SCENARIOS: Scenario[] = [
  { group: '账号注销', title: '注销前工单处理', to: withQuery(PATHS.mine, { view: 'cancellationOrders' }), note: '注销前置条件检查：五类工单待处理数量、取消工单及继续申请；右上角可重放待处理流程' },
  { group: '我的与设置', title: '设置', to: withQuery(PATHS.mine, { view: 'setting' }), note: '我 → 右上角设置' },
  { group: '我的与设置', title: '个人信息', to: withQuery(PATHS.mine, { view: 'profile' }), note: '我 → 头像 / 昵称' },
  { group: '隐私与协议', title: '隐私设置', to: withQuery(PATHS.mine, { view: 'privacySettings' }), note: '我 → 设置 → 隐私设置' },
  { group: '隐私与协议', title: '隐私政策', to: withQuery(PATHS.mine, { view: 'privacy' }), note: '我 → 设置 → 隐私设置 → 隐私政策' },
  { group: '隐私与协议', title: '第三方SDK列表', to: withQuery(PATHS.mine, { view: 'sdkList' }), note: '隐私政策 → 第三方SDK列表' },
  {
    group: '授权弹窗',
    title: '用户头像授权',
    to: withQuery(PATHS.home, { avatarConsent: '1' }),
    note: '首次评论或发布帖子时申请头像展示授权；页面下方可清除授权并重新演示',
  },
  { group: '账号注销', title: '冷静期 · App自助', to: withQuery(PATHS.cancellation, { state: 'COOLING' }), note: '用户在 APP 提交后的冷静期详情' },
  {
    group: '账号注销',
    title: '冷静期 · 后管代客',
    to: withQuery(PATHS.cancellation, { state: 'COOLING', source: 'manual' }),
    note: '后管代客户申请后，客户登录看到的冷静期详情',
  },
  { group: '设备与审核', title: '审核设置', to: withQuery(PATHS.audit, { page: 'settings' }), note: '审核页的设置分支' },
  { group: '设备与审核', title: '设备事件列表', to: withQuery(PATHS.audit, { page: 'events', code: 'SY0245CA53708' }), note: '审核页的设备事件分支' },
  { group: '设备与审核', title: '预警设置', to: withQuery(PATHS.deviceWarnings, { page: 'settings' }), note: '设备预警 → 右上角设置' },
];
