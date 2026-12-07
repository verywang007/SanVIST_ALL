import {sharedContext} from '@/unified/shared';
/**
 * 全局常量：顶栏展示信息与当前登录用户（原型环境写死）。
 * 按 2026-10-10 确认，全站统一使用企业租户账号（原型企业服务各页的 u0「5656」/「2603181012测试客户」），
 * 不再使用原型工作台的个人租户「旺是旺旺的旺」。企业服务各页 mock 中的当前用户 id 均为 u0。
 */
export const APP_TITLE = 'MySANY';

export const LANGUAGE_OPTIONS = ['简体中文', 'English'];

/** 当前用户 id 与头像；姓名等个人信息见 services/common/account（可在个人中心修改） */
export const CURRENT_USER = {
  get id(){return sharedContext().user||'demo-user';},
  avatar: '🧑',
};

export interface TenantOption {
  id: string;
  name: string;
  type: string;
  current?: boolean;
}

export const TENANT_LIST: TenantOption[] = [
  { id: 'enterprise', name: '2603181012测试客户', type: '企业租户' },
  { id: 'personal', name: '个体租户', type: '个体租户' },
  { id: 'agent', name: '代理商租户', type: '代理商租户' },
];

// 菜单与业务中心使用相同的服务端租户上下文。
export const CURRENT_TENANT = TENANT_LIST.find((t) => t.id === sharedContext().tenant) ?? TENANT_LIST[0];

/** 浏览器标签页标题：「页面名 - MySANY」 */
export const pageTitle = (name: string) => `${name} - ${APP_TITLE}`;
