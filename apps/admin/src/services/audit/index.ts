import { operationConfigs, dataConfigs, documentConfigs, dataLogs } from '@/mock/audit';
export interface AuditRow {
  id: string;
  [key: string]: string | boolean;
}
const state: Record<string, AuditRow[]> = {
  操作审计配置: operationConfigs,
  数据审计配置: dataConfigs,
  单据审计配置: documentConfigs,
  数据审计查询: dataLogs,
  操作审计查询: [],
  单据审计查询: [],
  单据审计日志: [],
};
export const readAudit = (name: string): AuditRow[] => structuredClone(state[name] ?? []);
export function writeAudit(name: string, rows: AuditRow[]) {
  state[name] = structuredClone(rows);
}
export const auditNames = Object.keys(state);
export const auditColumns: Record<string, string[]> = {
  操作审计配置: [
    '审计类型',
    '审计内容',
    '业务主键',
    '操作内容',
    '记录请求参数',
    '记录响应参数',
    '记录操作数据',
  ],
  操作审计查询: [
    '用户',
    '操作内容',
    '业务主键',
    '操作时间',
    '操作耗时',
    '操作结果',
    '菜单名称',
    '客户端',
  ],
  数据审计配置: ['服务名', '表名', '展示名称'],
  数据审计查询: [
    '服务名',
    '审计实体',
    '审计表',
    '主键ID',
    '操作类型',
    '菜单名称',
    '版本',
    '操作用户',
    '操作时间',
  ],
  单据审计配置: ['单据编码', '单据名称', '单据描述', '来源', '是否启用'],
  单据审计查询: [
    '单据编码',
    '单据名称',
    '菜单',
    '业务主键',
    '最后操作时间',
    '最后操作人',
    '操作结果',
  ],
  单据审计日志: [
    '服务',
    '用户',
    '业务主键',
    '操作时间',
    '操作结果',
    '操作表',
    '操作类型',
    '数据主键',
    '操作字段',
  ],
};
export const auditSearch: Record<string, string[]> = {
  操作审计配置: ['服务', '操作内容'],
  操作审计查询: [
    '服务名称',
    '用户',
    '操作内容',
    '业务主键',
    '菜单名称',
    '客户端',
    '操作结果',
    '操作时间',
  ],
  数据审计配置: ['服务名', '表名'],
  数据审计查询: ['服务名', '审计实体', '审计表', '主键ID', '操作类型', '操作用户', '操作时间'],
  单据审计配置: ['单据编码', '单据名称'],
  单据审计查询: ['单据编码', '单据名称', '业务主键', '最后操作人', '操作结果', '最后操作时间'],
  单据审计日志: ['服务', '用户', '业务主键', '操作表', '操作类型', '操作时间'],
};
export function exportAudit(name: string, rows: AuditRow[]) {
  const cols = auditColumns[name];
  const text =
    '\ufeff' +
    [cols, ...rows.map((r) => cols.map((c) => String(r[c] ?? '')))]
      .map((row) => row.map((v) => '"' + v.replace(/"/g, '""') + '"').join(','))
      .join('\r\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
