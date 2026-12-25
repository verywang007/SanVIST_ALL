import React from 'react';
import { auditNames } from '@/services/audit';
import { PRIVACY_WORKFLOWS } from '@/config/privacyWorkflows';
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/**
 * 路由 → 页面组件 的注册表。key 必须与 config/menu.ts 中叶子节点的 path 一致。
 * 页面按需加载，打开过的页签会保持状态（见 BasicLayout）。
 */
export const PAGES: Record<string, LazyExoticComponent<ComponentType>> = {
  '/audit/operation-log': lazy(() => import('@/pages/audit/operation-log')),
  '/building/%E8%A7%92%E8%89%B2%E7%AE%A1%E7%90%86': lazy(() => import('@/pages/system/role')),
  '/building/角色管理': lazy(() => import('@/pages/system/role')),
  '/system/account-country': lazy(() => import('@/pages/system/account-country')),
  '/system/user-group': lazy(() => import('@/pages/system/user-group')),
  '/system/sub-account': lazy(() => import('@/pages/system/sub-account')),
  '/system/role-user-data-permission': lazy(
    () => import('@/pages/system/role-user-data-permission'),
  ),
  '/customer/tenant-audit': lazy(() => import('@/pages/customer/tenant-audit')),
  '/customer/account': lazy(() => import('@/pages/customer/account')),
  '/customer/cancel-apply': lazy(() => import('@/pages/customer/cancel-apply')),
  '/customer-analysis/mau': lazy(() => import('@/pages/customer-analysis/mau')),
  '/customer-analysis/retention': lazy(() => import('@/pages/customer-analysis/retention')),
  '/customer/appeal': lazy(() => import('@/pages/customer/appeal')),
  '/customer/certification': lazy(() => import('@/pages/customer/certification')),
  '/customer/organization': lazy(() => import('@/pages/customer/organization')),
  '/customer/tenant-create': lazy(() => import('@/pages/customer/tenant-create')),
  '/customer/device-admin': lazy(() => import('@/pages/customer/device-admin')),
  '/customer/analysis': lazy(() => import('@/pages/customer/analysis')),
  '/customer/privacy-auth': lazy(() => import('@/pages/customer/privacy-auth')),
  '/general-config/agreement': lazy(() => import('@/pages/general-config/agreement')),
  '/general-config/subscription-terms': lazy(() => import('@/pages/general-config/subscription-terms')),
  '/general-config/division-mapping': lazy(() => import('@/pages/general-config/division-mapping')),
  '/general-config/announcement': lazy(() => import('@/pages/general-config/announcement')),
};

for (const config of PRIVACY_WORKFLOWS)
  PAGES[config.path] = lazy(() => import('@/pages/privacy-workflows'));

for (const name of auditNames) {
  const page = lazy(async () => {
    const { default: AuditPage } = await import('@/pages/audit');
    return { default: () => React.createElement(AuditPage, { name }) };
  });
  PAGES[`/building/${encodeURIComponent(name)}`] = page;
  PAGES[`/building/${name}`] = page;
}
