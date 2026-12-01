import { useState } from 'react';
import { Modal } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import SearchForm, { type SearchField, type SearchValues } from '@/components/SearchForm';
import DataTable from '@/components/DataTable';
interface Row {
  id: string;
  [key: string]: unknown;
}
interface Props<T extends Row> {
  title: string;
  rows: T[];
  columns: ColumnsType<T>;
  fields: SearchField[];
  initial?: string[];
  onCancel: () => void;
  onOk: (ids: string[]) => void;
  multiple?: boolean;
}
export default function SelectionModal<T extends Row>({
  title,
  rows,
  columns,
  fields,
  initial = [],
  onCancel,
  onOk,
  multiple = true,
}: Props<T>) {
  const [selected, setSelected] = useState<React.Key[]>(initial);
  const [query, setQuery] = useState<SearchValues>({});
  const filtered = rows.filter((r) =>
    Object.entries(query).every(([k, v]) => !v || String(r[k] ?? '').includes(String(v))),
  );
  return (
    <Modal
      title={title}
      open
      width={720}
      onCancel={onCancel}
      onOk={() => onOk(selected.map(String))}
      okText="确定"
    >
      <SearchForm columns={2} fields={fields} onSearch={setQuery} onReset={() => setQuery({})} />
      <DataTable
        columns={columns}
        dataSource={filtered}
        rowSelection={{
          type: multiple ? 'checkbox' : 'radio',
          selectedRowKeys: selected,
          preserveSelectedRowKeys: true,
          onChange: setSelected,
        }}
        pagination={{ defaultPageSize: 10 }}
      />
    </Modal>
  );
}
