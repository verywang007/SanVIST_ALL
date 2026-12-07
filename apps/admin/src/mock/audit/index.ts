export const operationConfigs = [
  {
    id: 'op-1',
    审计类型: 'Api',
    审计内容: '企业认证',
    业务主键: '#arg1',
    操作内容: '',
    记录请求参数: false,
    记录响应参数: false,
    记录操作数据: false,
    服务: 'gcp-customer',
  },
];
export const dataConfigs = [
  'hiam_field',
  'hpfm_profile',
  'hiam_tenant_permission',
  'hiam_permission_check',
  'hiam_doc_type_sqlid',
  'hpfm_unit',
  'hiam_role_unit',
  'iam_menu',
  'hiam_sec_grp_dcl',
  'hpfm_group',
].map((表名, i) => ({ id: `cfg-${i}`, 服务名: 'hzero-iam', 表名, 展示名称: '', 启用: false }));
export const documentConfigs = ['SITE', 'TENANT'].map((level, i) => ({
  id: `doc-${i}`,
  单据编码: `HMNT.DOCUMENT.${level}`,
  单据名称: `${i ? '租户' : '平台'}级单据审计`,
  单据描述: `记录${i ? '租户' : '平台'}级单据审计的变更记录`,
  来源: '预定义',
  是否启用: true,
}));
export const dataLogs = Array.from({ length: 40 }, (_, i) => ({
  id: `data-${i}`,
  服务名: 'gcp-customer',
  审计实体: 'class com.sany.gcp.domain.entity.Info',
  审计表: 'customer_info',
  主键ID: `8884375823072748${String(i).padStart(2, '0')}`,
  操作类型: '更新',
  菜单名称: '',
  版本: String(285 - i),
  操作用户: '演示用户',
  操作时间: '2026-12-07 00:34:00',
}));
