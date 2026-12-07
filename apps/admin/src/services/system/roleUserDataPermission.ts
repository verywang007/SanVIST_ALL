import { roleUserDataPermissionSamples } from '@/mock/system/roleUserDataPermission';
import type { RoleUserDataPermission, UserDataViewMode } from '@/mock/system/roleUserDataPermission';

let rows = structuredClone(roleUserDataPermissionSamples);

export const getRoleUserDataPermissions = () => structuredClone(rows);

export function saveRoleUserDataPermission(
  roleId: string,
  changes: Partial<Pick<RoleUserDataPermission, 'viewMode' | 'exportEnabled'>>,
) {
  rows = rows.map((row) => {
    if (row.roleId !== roleId) return row;
    const viewMode: UserDataViewMode = changes.viewMode ?? row.viewMode;
    const exportEnabled =
      viewMode === 'masked' && changes.viewMode === 'masked'
        ? false
        : (changes.exportEnabled ?? row.exportEnabled);
    return {
      ...row,
      viewMode,
      exportEnabled,
      updatedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      updatedBy: '当前管理员',
    };
  });
  return getRoleUserDataPermissions().find((row) => row.roleId === roleId)!;
}
