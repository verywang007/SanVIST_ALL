export type UserDataViewMode = 'masked' | 'plaintext';

export interface RoleUserDataPermission {
  roleId: string;
  roleName: string;
  roleCode: string;
  tenant: string;
  viewMode: UserDataViewMode;
  exportEnabled: boolean;
  updatedAt: string;
  updatedBy: string;
}

const roles = [
  ['0', '三一集团租户管理员', 'administrator', '三一集团', 'plaintext', true],
  ['1', '服务部长', 'gcp.aftersale.minister', '三一集团', 'masked', false],
  ['2', 'MySANY管理员', 'mysany.admin', '三一集团', 'plaintext', true],
  ['3', '业务管理员', 'mysany.bus.admin', '三一集团', 'masked', false],
  ['4', '开发管理', 'mysany.developer', '三一集团', 'masked', false],
  ['5', '测试角色1', 'test1', '三一集团', 'masked', false],
  ['6', 'yyh测试', 'yyh_test', '三一集团', 'masked', false],
] as const;

export const roleUserDataPermissionSamples: RoleUserDataPermission[] = roles.map(
  ([roleId, roleName, roleCode, tenant, viewMode, exportEnabled], index) => ({
    roleId,
    roleName,
    roleCode,
    tenant,
    viewMode,
    exportEnabled,
    updatedAt: index < 2 ? '2026-12-06 14:32:18' : '—',
    updatedBy: index < 2 ? '系统管理员' : '—',
  }),
);
