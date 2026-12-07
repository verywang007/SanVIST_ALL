import { useMemo, useState } from 'react';
import { App, Button, Descriptions, Drawer, Form, Space, Tag } from 'antd';
import dayjs from 'dayjs';
import PageContainer from '@/components/PageContainer';
import SearchForm, { type SearchField, type SearchValues } from '@/components/SearchForm';
import DataTable from '@/components/DataTable';
import { fetchOperationLogs, type OperationLog } from '@/services/audit/operationLog';

const fields: SearchField[] = [
  { type: 'dateRange', name: 'time', label: '操作时间', showTime: true },
  { type: 'input', name: 'operator', label: '操作者', placeholder: '请输入姓名或账号' },
  { type: 'select', name: 'menu', label: '菜单', options: [...new Set(fetchOperationLogs().map((r) => r.menu))].map((value) => ({ label: value, value })) },
  { type: 'select', name: 'action', label: '动作', options: ['新增', '删除', '修改', '导出'].map((value) => ({ label: value, value })) },
];

export default function OperationLogPage() {
  const { message } = App.useApp();
  const [query, setQuery] = useState<SearchValues>({});
  const [detail, setDetail] = useState<OperationLog>();
  const [form] = Form.useForm();
  const rows = useMemo(() => fetchOperationLogs().filter((row) => {
    const range = query.time as [dayjs.Dayjs, dayjs.Dayjs] | undefined;
    if (range?.[0] && dayjs(row.time).isBefore(range[0])) return false;
    if (range?.[1] && dayjs(row.time).isAfter(range[1])) return false;
    if (query.operator && !`${row.operator} ${row.operatorAccount}`.includes(String(query.operator))) return false;
    if (query.menu && row.menu !== query.menu) return false;
    if (query.action && row.action !== query.action) return false;
    return true;
  }), [query]);
  const exportRows = () => {
    const headers = ['日志编号', '操作时间', '操作者', '操作账号', '菜单', '动作', '操作对象', '操作摘要', '操作详情', '结果', 'IP地址'];
    const values = rows.map((row) => [row.id, row.time, row.operator, row.operatorAccount, row.menu, row.action, row.target, row.summary, row.detail, row.result, row.ip]);
    const csv = '\ufeff' + [headers, ...values].map((line) => line.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `操作日志_${dayjs().format('YYYYMMDD_HHmmss')}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    message.success(`已导出 ${rows.length} 条操作日志`);
  };

  return (
    <PageContainer title="操作日志" extra={<Space><Button onClick={() => { form.resetFields(); setQuery({}); }}>重置筛选</Button><Button type="primary" onClick={exportRows}>导出当前结果</Button></Space>}>
      <SearchForm form={form} columns={2} fields={fields} onSearch={setQuery} onReset={() => setQuery({})} />
      <DataTable
        dataSource={rows}
        rowKey="id"
        showIndex
        pagination={{ defaultPageSize: 10, showTotal: (total) => `共 ${total} 条记录` }}
        scroll={{ x: 1400 }}
        columns={[
          { title: '操作时间', dataIndex: 'time', width: 170 },
          { title: '操作者', dataIndex: 'operator', width: 100 },
          { title: '操作账号', dataIndex: 'operatorAccount', width: 180 },
          { title: '菜单', dataIndex: 'menu', width: 220 },
          { title: '动作', dataIndex: 'action', width: 90 },
          { title: '操作对象', dataIndex: 'target', width: 170 },
          { title: '操作摘要', dataIndex: 'summary', ellipsis: true },
          { title: '结果', dataIndex: 'result', width: 90, render: (value: string) => <Tag color={value === '成功' ? 'success' : 'error'}>{value}</Tag> },
          { title: 'IP地址', dataIndex: 'ip', width: 140 },
          { title: '操作', key: 'action', fixed: 'right', width: 90, render: (_, row) => <a onClick={() => setDetail(row)}>详情</a> },
        ]}
      />
      <Drawer title="操作日志详情" width={680} open={!!detail} onClose={() => setDetail(undefined)}>
        {detail && <>
          <Descriptions bordered size="small" column={2}>
            <Descriptions.Item label="日志编号">{detail.id}</Descriptions.Item>
            <Descriptions.Item label="操作时间">{detail.time}</Descriptions.Item>
            <Descriptions.Item label="操作者">{detail.operator}</Descriptions.Item>
            <Descriptions.Item label="操作账号">{detail.operatorAccount}</Descriptions.Item>
            <Descriptions.Item label="菜单">{detail.menu}</Descriptions.Item>
            <Descriptions.Item label="动作">{detail.action}</Descriptions.Item>
            <Descriptions.Item label="操作对象">{detail.target}</Descriptions.Item>
            <Descriptions.Item label="结果"><Tag color={detail.result === '成功' ? 'success' : 'error'}>{detail.result}</Tag></Descriptions.Item>
            <Descriptions.Item label="IP地址">{detail.ip}</Descriptions.Item>
            <Descriptions.Item label="操作摘要" span={2}>{detail.summary}</Descriptions.Item>
            <Descriptions.Item label="操作详情" span={2}>{detail.detail}</Descriptions.Item>
            <Descriptions.Item label="变更前" span={2}>{detail.before}</Descriptions.Item>
            <Descriptions.Item label="变更后" span={2}>{detail.after}</Descriptions.Item>
          </Descriptions>
          <div style={{ marginTop: 16, color: '#8c8c8c' }}>此处为本地虚拟示例数据。</div>
        </>}
      </Drawer>
    </PageContainer>
  );
}
