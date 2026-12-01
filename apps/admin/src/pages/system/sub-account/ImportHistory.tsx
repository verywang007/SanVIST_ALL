import { useState } from 'react';
import dayjs from 'dayjs';
import { Button, Drawer, Space } from 'antd';
import SearchForm from '@/components/SearchForm';
import DataTable from '@/components/DataTable';
interface Batch {
  id: string;
  count: number;
  status: string;
  created: string;
}
export default function ImportHistory({ rows, onClose }: { rows: Batch[]; onClose: () => void }) {
  const [query, setQuery] = useState<Record<string, unknown>>({});
  return (
    <Drawer
      title="导入历史"
      open
      width={1000}
      onClose={onClose}
      footer={
        <Space style={{ float: 'right' }}>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" onClick={onClose}>
            确定
          </Button>
        </Space>
      }
    >
      <SearchForm
        columns={2}
        fields={[
          { type: 'date', name: 'start', label: '创建日期从' },
          { type: 'date', name: 'end', label: '创建日期至' },
        ]}
        onSearch={setQuery}
        onReset={() => setQuery({})}
      />
      <DataTable
        dataSource={rows.filter(
          (r) =>
            (!query.start ||
              r.created.slice(0, 10) >= dayjs(query.start as string).format('YYYY-MM-DD')) &&
            (!query.end ||
              r.created.slice(0, 10) <= dayjs(query.end as string).format('YYYY-MM-DD')),
        )}
        columns={[
          { title: '批次号', dataIndex: 'id' },
          { title: '数据数量', dataIndex: 'count' },
          { title: '状态', dataIndex: 'status' },
          { title: '创建日期', dataIndex: 'created' },
          { title: '操作', render: () => <a onClick={onClose}>查看</a> },
        ]}
      />
    </Drawer>
  );
}
