import { adminProfileAt } from './profiles';
// 云桌面页面结构的演示数据；联系方式使用示例值。
export const accountSeed = Array.from({ length: 12 }, (_, i) => ({
  id: String(i + 1),
  account: adminProfileAt(i).login,
  name: adminProfileAt(i).name,
  email: adminProfileAt(i).email,
  phone: adminProfileAt(i).phone,
  start: i === 0 ? '2024-10-15' : '2026-04-02',
  end: i === 0 ? '' : '2031-04-20',
  userType: '平台用户',
  employeeName: adminProfileAt(i).name,
  employeeCode: adminProfileAt(i).employeeCode,
  frozen: false,
  countries: [adminProfileAt(i).country],
  roles: i === 0 ? ['0'] : ([] as string[]),
  groups: [] as string[],
  roleDates: {} as Record<string, { start: string; end: string }>,
  excludedPermissions: {} as Record<string, string[]>,
  phonePrefix: adminProfileAt(i).prefix,
  nickname: adminProfileAt(i).nickname,
  gender: adminProfileAt(i).gender,
  country: adminProfileAt(i).country,
  region: adminProfileAt(i).area,
  address: adminProfileAt(i).address,
  birthday: adminProfileAt(i).birthday,
}));
export const groupSeed = Array.from({ length: 15 }, (_, i) => ({
  id: String(i + 1),
  code: ['123456789', 'T003', 'T002', '11', 'ALL', 'TEST0813', 'T001'][i] ?? `GROUP${i + 1}`,
  name:
    ['演示用户组', '智能测试组', '验收测试组', '11', '所有', 'TEST0813', '中国测试'][i] ??
    `测试组${i + 1}`,
  remark: i === 2 ? 'test' : '',
  enabled: true,
  members: [] as string[],
  translations: {} as Record<string, string>,
}));
export const roleSeed = [
  '平台管理员',
  '租户管理员',
  '游客(平台层)',
  '游客(租户层)',
  '接口专用角色',
  '客户端角色',
  'RCS接口调用',
  '开发',
  '接口管理角色模板',
  '接口运维角色模板',
];
export const countrySeed = [
  '中国',
  '印度',
  '美国',
  '德国',
  '新加坡',
  '印度尼西亚',
  '泰国',
  '巴西',
  '日本',
  '法国',
];
