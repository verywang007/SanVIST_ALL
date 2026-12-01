/** 虚构人物用于原型展示；邮箱使用保留示例域，电话为模拟格式，不代表真实联系人。 */
export const profiles = [
  [
    '张明远',
    '山河机友',
    'zhang.my',
    '中国',
    '中国大陆 +86',
    '13800001001',
    '湖南省长沙市岳麓区示例路18号',
    '长沙远程机械租赁有限公司（模拟）',
    '男',
  ],
  [
    '李佳宁',
    '设备管家',
    'li.jn',
    '中国',
    '中国大陆 +86',
    '13900001002',
    '江苏省南京市江宁区示例大道66号',
    '南京宁和建设工程有限公司（模拟）',
    '女',
  ],
  [
    '王志成',
    '筑路先锋',
    'wang.zc',
    '中国',
    '中国大陆 +86',
    '13600001003',
    '广东省广州市番禺区示例路28号',
    '广州成达工程设备有限公司（模拟）',
    '男',
  ],
  [
    '陈晓晴',
    '晴天吊装',
    'chen.xq',
    '中国',
    '中国大陆 +86',
    '13700001004',
    '四川省成都市龙泉驿区示例街12号',
    '成都锦川吊装有限公司（模拟）',
    '女',
  ],
  [
    '赵文博',
    '矿山老赵',
    'zhao.wb',
    '中国',
    '中国大陆 +86',
    '13500001005',
    '陕西省西安市未央区示例大道88号',
    '西安博远矿山服务有限公司（模拟）',
    '男',
  ],
  [
    '刘思雨',
    '机群小刘',
    'liu.sy',
    '中国',
    '中国大陆 +86',
    '15800001006',
    '浙江省杭州市萧山区示例路36号',
    '杭州启航设备管理有限公司（模拟）',
    '女',
  ],
  [
    'Arif Pratama',
    'Arif Fleet',
    'arif.p',
    '印度尼西亚',
    '印度尼西亚 +62',
    '81200001007',
    'Jl. Contoh No. 18, Jakarta（模拟地址）',
    'PT Contoh Konstruksi（模拟）',
    '男',
  ],
  [
    'Somchai Suriya',
    'Suriya Crane',
    'somchai.s',
    '泰国',
    '泰国 +66',
    '810001008',
    '18 Example Road, Bangkok（模拟地址）',
    'Suriya Example Construction（模拟）',
    '男',
  ],
  [
    'Daniel Tan',
    'Daniel Equipment',
    'daniel.t',
    '新加坡',
    '新加坡 +65',
    '80001009',
    '18 Example Avenue, Singapore（模拟地址）',
    'Example Fleet Pte. Ltd.（模拟）',
    '男',
  ],
  [
    'Emily Carter',
    'Emily Fleet',
    'emily.c',
    '美国',
    '美国 +1',
    '2025550110',
    '120 Example Street, Austin, TX（模拟地址）',
    'Example Equipment LLC（模拟）',
    '女',
  ],
  [
    'Lucas Weber',
    'Lucas Machines',
    'lucas.w',
    '德国',
    '德国 +49',
    '15100001011',
    'Beispielstraße 18, Berlin（模拟地址）',
    'Beispiel Maschinen GmbH（模拟）',
    '男',
  ],
  [
    'Ana Silva',
    'Ana Obras',
    'ana.s',
    '巴西',
    '巴西 +55',
    '11900001012',
    'Rua Exemplo 28, São Paulo（模拟地址）',
    'Exemplo Obras Ltda.（模拟）',
    '女',
  ],
].map(([name, nickname, login, country, prefix, phone, address, company, gender], i) => ({
  id: String(i + 1),
  name,
  nickname,
  login,
  country,
  prefix,
  phone,
  address,
  company,
  gender,
  email: `${login}@example.com`,
}));

const countryInfo: Record<
  string,
  { code: string; region: string; nationalRegion: string; area: string }
> = {
  中国: { code: 'CN', region: '亚太大区', nationalRegion: '中国国区', area: '中国' },
  印度尼西亚: { code: 'ID', region: '亚太大区', nationalRegion: '印尼国区', area: 'Jakarta' },
  泰国: { code: 'TH', region: '亚太大区', nationalRegion: '东南亚国区', area: 'Bangkok' },
  新加坡: { code: 'SG', region: '亚太大区', nationalRegion: '东南亚国区', area: 'Singapore' },
  美国: { code: 'US', region: '美洲大区', nationalRegion: '北美国区', area: 'Texas/Austin' },
  德国: { code: 'DE', region: '欧亚大区', nationalRegion: '欧洲国区', area: 'Berlin' },
  巴西: { code: 'BR', region: '美洲大区', nationalRegion: '拉美国区', area: 'São Paulo' },
};
/** 普通用户的统一模拟身份来源（系统管理员使用独立员工档案）。索引超过基础档案时生成不同联系方式，避免分页复制出同号不同人。 */
export function profileAt(index: number) {
  const base = profiles[index % profiles.length];
  const batch = Math.floor(index / profiles.length);
  const suffix = batch ? `.${batch + 1}` : '';
  const info = countryInfo[base.country];
  const login = base.login + suffix;
  const phone = batch
    ? base.phone.slice(0, -6) + String(Number(base.phone.slice(-6)) + batch).padStart(6, '0')
    : base.phone;
  return {
    ...base,
    id: String(index + 1),
    userId: String(260001 + index),
    login,
    name: base.name + (batch ? `（模拟${batch + 1}）` : ''),
    nickname: base.nickname + (batch ? ` ${batch + 1}` : ''),
    email: `${login}@example.com`,
    phone,
    callCode: base.prefix.split(' ').at(-1)!,
    countryCode: info.code,
    region: info.region,
    nationalRegion: info.nationalRegion,
    area:
      index < 6
        ? [
            '湖南省/长沙市',
            '江苏省/南京市',
            '广东省/广州市',
            '四川省/成都市',
            '陕西省/西安市',
            '浙江省/杭州市',
          ][index]
        : info.area,
    birthday: `${1985 + (index % 20)}-0${1 + (index % 9)}-${String(10 + (index % 18)).padStart(2, '0')}`,
    employeeCode: `EMP${String(26001 + index)}`,
    customerCode: String(200000001 + index).padStart(10, '0'),
  };
}
export const fullPhone = (p: ReturnType<typeof profileAt>) => `${p.callCode} ${p.phone}`;
export function metricIdentity(index: number) {
  const p = profileAt(index);
  return {
    userId: p.userId,
    alias: p.nickname,
    loginName: p.login,
    contactPhone: fullPhone(p),
    email: p.email,
    country: p.country,
    regionName: p.region,
  };
}
export function accountIdentity(index: number) {
  const p = profileAt(index);
  return {
    ...metricIdentity(index),
    contactPhone: p.phone,
    internationalCallPrefix: p.callCode,
    countryCode: p.countryCode,
    nationalRegionName: p.nationalRegion,
    serveRecruitmentPhone: fullPhone(p),
  };
}

export const profileCountries = [...new Set(profiles.map((p) => p.country))].map((country) => {
  const p = profileAt(profiles.findIndex((item) => item.country === country));
  return {
    name: country,
    code: p.countryCode,
    callCode: p.callCode,
    region: p.region,
    nationalRegion: p.nationalRegion,
  };
});
