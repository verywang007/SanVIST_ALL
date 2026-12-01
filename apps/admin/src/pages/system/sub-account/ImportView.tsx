import { useState } from 'react';
import { App, Button, Select, Space, Upload } from 'antd';
import ImportHistory from './ImportHistory';
import PageContainer from '@/components/PageContainer';
import DataTable from '@/components/DataTable';
import { downloadCsv } from '@/services/system/users';
interface ImportRow {
  id: string;
  status: string;
  info: string;
}
export default function ImportView({ title, onBack }: { title: string; onBack: () => void }) {
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [history, setHistory] = useState(false);
  const [status, setStatus] = useState<string>();
  const { message } = App.useApp();
  // 云桌面未提交真实导入。本地原型演示上传、校验与导入状态，避免将文件接收误报为账户创建成功。
  return (
    <PageContainer
      title={
        <Space>
          <Button onClick={onBack}>←</Button>
          {title}
        </Space>
      }
      extra={
        <Space wrap>
          <Button onClick={() => setHistory(true)}>历史记录</Button>
          <Button disabled={!rows.length} onClick={() => message.info('已刷新')}>
            自动刷新
          </Button>
          <Button disabled={!rows.length} onClick={() => setRows([...rows])}>
            刷新
          </Button>
          <Button
            disabled={!rows.length || rows.some((r) => r.status !== '校验通过')}
            onClick={() => {
              setRows(
                rows.map((r) => ({
                  ...r,
                  status: '演示完成',
                  info: '导入流程演示完成，未创建真实账户或权限',
                })),
              );
            }}
          >
            数据导入
          </Button>
          <Button
            disabled={!rows.length}
            onClick={() =>
              setRows(
                rows.map((r) => ({
                  ...r,
                  status: '校验通过',
                  info: '文件格式检查通过；内容业务校验需真实服务支持',
                })),
              )
            }
          >
            数据验证
          </Button>
          <Upload
            accept=".xls,.xlsx"
            showUploadList={false}
            beforeUpload={(file) => {
              if (!/\.xlsx?$/i.test(file.name)) {
                message.error('请选择Excel文件');
                return false;
              }
              setRows([{ id: crypto.randomUUID(), status: '待校验', info: file.name }]);
              return false;
            }}
          >
            <Button>数据上传</Button>
          </Upload>
          <Button
            type="primary"
            onClick={() =>
              downloadCsv(`${title}示例字段`, [{ 账号: '', 名称: '', 邮箱: '', 手机号码: '' }])
            }
          >
            下载模板⌄
          </Button>
        </Space>
      }
    >
      <Space style={{ marginBottom: 24 }}>
        数据分组：
        <Select
          style={{ width: 120 }}
          disabled={!rows.length}
          options={[{ value: 'all', label: '全部' }]}
        />
        导入状态：
        <Select
          allowClear
          style={{ width: 150 }}
          value={status}
          onChange={setStatus}
          options={['待校验', '校验通过', '演示完成'].map((value) => ({ label: value, value }))}
        />
        <Button disabled={!rows.length} onClick={() => downloadCsv(title, rows)}>
          数据导出
        </Button>
      </Space>
      <DataTable
        pagination={false}
        dataSource={rows.filter((r) => !status || r.status === status)}
        columns={[
          { title: '数据状态', dataIndex: 'status', width: 120 },
          { title: '信息', dataIndex: 'info' },
          {
            title: '操作',
            width: 100,
            render: (_, r) => (
              <a onClick={() => setRows(rows.filter((v) => v.id !== r.id))}>删除</a>
            ),
          },
        ]}
      />
      {history && (
        <ImportHistory
          rows={rows.map((r) => ({
            id: r.id,
            count: 1,
            status: r.status,
            created: new Date().toLocaleString('sv-SE'),
          }))}
          onClose={() => setHistory(false)}
        />
      )}
    </PageContainer>
  );
}
