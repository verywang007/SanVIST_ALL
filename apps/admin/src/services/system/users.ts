import { sharedStorage } from '@/unified/shared';
import { profileAt } from '@/mock/privacy-workflows/profiles';
import { accountSeed, groupSeed, roleSeed, countrySeed } from '@/mock/system/users';
export type Account = (typeof accountSeed)[number];
export type UserGroup = (typeof groupSeed)[number];
export interface PermissionRow {
  id: string;
  code: string;
  name: string;
}
const read = <T>(key: string, seed: T): T => {
  try {
    return (JSON.parse(sharedStorage.getItem(key) ?? 'null') as T) ?? structuredClone(seed);
  } catch {
    return structuredClone(seed);
  }
};
let accounts = read('system-accounts-v1', accountSeed).map((row) => {
  const seed = accountSeed.find((item) => item.id === row.id);
  if (!seed) return row;
  const result = { ...row };
  const previous = profileAt(Number(seed.id) - 1);
  const legacy = {
    account: previous.login,
    name: previous.name,
    email: previous.email,
    phone: previous.phone,
    employeeName: previous.name,
    employeeCode: previous.employeeCode,
    nickname: previous.nickname,
    gender: previous.gender,
    country: previous.country,
    region: previous.area,
    address: previous.address,
    birthday: previous.birthday,
    phonePrefix: previous.prefix,
  };
  // 纠正上一版将系统员工与普通客户合并的预置值；自定义账号不在此列。
  const legacyFields = Object.keys(legacy) as (keyof typeof legacy)[];
  for (const field of legacyFields) {
    if (row[field] === legacy[field]) result[field] = seed[field];
  }
  if (row.countries.length === 1 && row.countries[0] === previous.country)
    result.countries = [...seed.countries];
  const fields = [
    'email',
    'phone',
    'employeeName',
    'employeeCode',
    'nickname',
    'gender',
    'country',
    'region',
    'address',
    'birthday',
  ] as const;
  fields.forEach((field) => {
    if (!row[field] || row[field] === 'demo@example.com') result[field] = seed[field];
  });
  if (row.account === 'CNID' || /^demo\d+$/.test(row.account)) result.account = seed.account;
  if (/^(中国账号|测试用户|平台测试|演示用户\d*)$/.test(row.name)) result.name = seed.name;
  if (
    row.birthday ===
    `${1985 + Number(row.id) - 1}-0${1 + ((Number(row.id) - 1) % 9)}-${String(9 + Number(row.id)).padStart(2, '0')}`
  )
    result.birthday = seed.birthday;
  if (!row.phone) result.phonePrefix = seed.phonePrefix;
  return result;
});
let groups = read('system-groups-v1', groupSeed);
const persist = () => {
  sharedStorage.setItem('system-accounts-v1', JSON.stringify(accounts));
  sharedStorage.setItem('system-groups-v1', JSON.stringify(groups));
};
export const getAccounts = () => structuredClone(accounts);
export const getGroups = () => structuredClone(groups);
export const getRoles = () =>
  roleSeed.map((name, i) => ({ id: String(i), name, tenant: 'HZERO平台', tag: '' }));
export const getCountries = () => countrySeed.map((value) => ({ label: value, value }));
export function saveAccount(row: Account) {
  row = { ...row, account: row.account || `user${Date.now()}` };
  if (accounts.some((a) => a.account === row.account && a.id !== row.id))
    throw new Error('账号已存在');
  accounts = accounts.some((a) => a.id === row.id)
    ? accounts.map((a) => (a.id === row.id ? row : a))
    : [...accounts, row];
  persist();
}
export function saveGroup(row: UserGroup) {
  if (groups.some((g) => g.code === row.code && g.id !== row.id))
    throw new Error('用户组编码已存在');
  groups = groups.some((g) => g.id === row.id)
    ? groups.map((g) => (g.id === row.id ? row : g))
    : [...groups, row];
  accounts = accounts.map((a) => ({
    ...a,
    groups: row.members.includes(a.id)
      ? [...new Set([...a.groups, row.id])]
      : a.groups.filter((id) => id !== row.id),
  }));
  persist();
}
export function assignGroups(account: Account, ids: string[]) {
  saveAccount({ ...account, groups: ids });
  groups = groups.map((g) => ({
    ...g,
    members: ids.includes(g.id)
      ? [...new Set([...g.members, account.id])]
      : g.members.filter((id) => id !== account.id),
  }));
  persist();
}
export function removeGroup(id: string) {
  groups = groups.filter((g) => g.id !== id);
  accounts = accounts.map((a) => ({ ...a, groups: a.groups.filter((v) => v !== id) }));
  persist();
}
export const newAccount = (): Account => ({
  ...structuredClone(accountSeed[0]),
  id: crypto.randomUUID(),
  account: '',
  name: '',
  email: '',
  phone: '',
  employeeName: '',
  employeeCode: '',
  nickname: '',
  gender: '',
  country: '',
  region: '',
  address: '',
  birthday: '',
  phonePrefix: '中国大陆 +86',
  start: '',
  countries: [],
  roles: [],
});
export const newGroup = (): UserGroup => ({
  id: crypto.randomUUID(),
  code: '',
  name: '',
  remark: '',
  enabled: true,
  members: [],
  translations: {},
});
export function getPermissions(accountId: string, category: string): PermissionRow[] {
  return read(`system-permissions-${accountId}-${category}`, []);
}
export function savePermissions(accountId: string, category: string, rows: PermissionRow[]) {
  sharedStorage.setItem(`system-permissions-${accountId}-${category}`, JSON.stringify(rows));
}
export function downloadCsv(name: string, rows: object[]) {
  const keys = Object.keys(rows[0] ?? {});
  const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob(
    [
      '\ufeff' +
        [keys, ...rows.map((r) => keys.map((k) => (r as Record<string, unknown>)[k]))]
          .map((r) => r.map(escape).join(','))
          .join('\r\n'),
    ],
    { type: 'text/csv;charset=utf-8' },
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
