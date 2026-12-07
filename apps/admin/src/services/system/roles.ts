import { roleSamples } from '@/mock/system/roles';
export type Role = (typeof roleSamples)[number] & { settings?: Record<string, string[]> };
let rows: Role[] = structuredClone(roleSamples);
export const getRoles = () => structuredClone(rows);
export const newRole = (): Role => ({
  id: crypto.randomUUID(),
  name: '',
  code: '',
  inherit: '',
  tenant: '三一集团',
  enabled: true,
  description: '',
  tags: [],
  members: [],
  translations: {},
});
export function saveRole(role: Role) {
  if (rows.some((r) => r.id !== role.id && r.code === role.code)) throw new Error('角色编码已存在');
  rows = rows.some((r) => r.id === role.id)
    ? rows.map((r) => (r.id === role.id ? structuredClone(role) : r))
    : [...rows, structuredClone(role)];
}
