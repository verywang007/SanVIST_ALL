import type { TenantType } from '@/mock/cancellation';

/* 注销申请页静态数据 */

/** 账号关联的租户（原型演示数据，正式产品由接口返回） */
export type TenantKind = 'personal' | 'enterprise' | 'agent';
/** own：个体租户 / 本人申请创建；joined：受邀加入 */
export type TenantRelation = 'own' | 'joined';

export interface AccountTenant {
  name: string;
  kind: TenantKind;
  relation: TenantRelation;
  /** 本人在该租户中的角色 */
  role: string;
  /** 补充信息，如成员数、设备数 */
  meta?: string;
}

export const TENANT_KIND_LABEL: Record<TenantKind, string> = {
  personal: '个体',
  enterprise: '企业',
  agent: '代理商',
};

const JOINED_TENANTS: AccountTenant[] = [
  { name: '三一重工长沙泵送事业部', kind: 'enterprise', relation: 'joined', role: '成员', meta: '受邀加入' },
  { name: '湘江工程机械代理有限公司', kind: 'agent', relation: 'joined', role: '服务工程师', meta: '受邀加入' },
];

export const ACCOUNT_TENANTS: Record<TenantType, AccountTenant[]> = {
  individual: [
    { name: '旺是旺旺的旺', kind: 'personal', relation: 'own', role: '所有者', meta: '默认租户' },
    ...JOINED_TENANTS,
  ],
  enterprise: [
    { name: '旺是旺旺的旺', kind: 'personal', relation: 'own', role: '所有者', meta: '默认租户' },
    { name: '长沙旺旺建设机械有限公司', kind: 'enterprise', relation: 'own', role: '创建者', meta: '8 名成员 · 12 台设备' },
    { name: '旺旺机械湖南代理', kind: 'agent', relation: 'own', role: '创建者', meta: '3 名成员' },
    ...JOINED_TENANTS,
  ],
};

/** 租户分组：注销后的处理方式 */
export function groupTenants(list: AccountTenant[]) {
  return {
    personal: list.filter(t => t.kind === 'personal'),
    created: list.filter(t => t.kind !== 'personal' && t.relation === 'own'),
    joined: list.filter(t => t.relation === 'joined'),
  };
}

/** 原型验证码 */
export const TENANT_DEMO_CODE = '123456';

export interface ApplyForm {
  /** 验证手机 */
  phone: string;
  tenantCode: string;
  /** 注销原因（选填） */
  desc: string;
}

export const EMPTY_FORM: ApplyForm = {
  phone: '',
  tenantCode: '',
  desc: '',
};
