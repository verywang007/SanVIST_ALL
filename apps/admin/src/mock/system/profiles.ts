/** 后管员工档案独立于普通客户账号；仅供系统账号、审核与运营操作记录使用。 */
const staff = [
  ['周启航', 'zhou.qh', '男'],
  ['许安宁', 'xu.an', '女'],
  ['林子辰', 'lin.zc', '男'],
  ['沈佳怡', 'shen.jy', '女'],
  ['高远航', 'gao.yh', '男'],
  ['陆清禾', 'lu.qh', '女'],
  ['顾承宇', 'gu.cy', '男'],
  ['苏曼宁', 'su.mn', '女'],
  ['何景川', 'he.jc', '男'],
  ['唐书瑶', 'tang.sy', '女'],
  ['程亦凡', 'cheng.yf', '男'],
  ['宋知夏', 'song.zx', '女'],
];
export function adminProfileAt(index: number) {
  const [name, login, gender] = staff[index % staff.length];
  const account = `admin.${login}`;
  return {
    id: String(index + 1),
    userId: `ADM${String(90001 + index)}`,
    name,
    login: account,
    nickname: `${name}（平台运营）`,
    email: `${account}@example.com`,
    phone: `1860000${String(9001 + index)}`,
    prefix: '中国大陆 +86',
    country: '中国',
    area: '湖南省/长沙市',
    address: `湖南省长沙市示例产业园办公楼${index + 1}层（模拟地址）`,
    birthday: `${1983 + index}-0${1 + (index % 9)}-${String(11 + index).padStart(2, '0')}`,
    employeeCode: `EMP-ADMIN-${String(9001 + index)}`,
    gender,
  };
}
