import { useState } from 'react';
import {
  App,
  Button,
  DatePicker,
  Descriptions,
  Empty,
  Input,
  Select,
  Space,
  Table,
  Tag,
} from 'antd';
import { DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { loadEvents, type AuditEvent } from '@/services/audit/events';
import { listAlarms } from '@/services/monitor/alarms';
import { listProjects, projectStatus } from '@/services/project/projects';
import { exportCsv, type Device } from '@/services/device/devices';
import styles from '../index.module.css';

type DateRange = [Dayjs | null, Dayjs | null] | null;
interface Row {
  id: string;
  time: string;
  type?: string;
  status?: string;
  cells: string[];
  event?: AuditEvent;
}
type Column = { label: string; width: number };

function RecordTable({
  title,
  columns,
  rows,
  typeLabel,
  statuses,
  keyword,
  actions,
  batch,
}: {
  title: string;
  columns: Column[];
  rows: Row[];
  typeLabel?: string;
  statuses?: string[];
  keyword?: string;
  actions?: (row: Row) => React.ReactNode;
  batch?: boolean;
}) {
  const [draft, setDraft] = useState<{
    type?: string;
    status?: string;
    text?: string;
    range?: DateRange;
  }>({});
  const [filters, setFilters] = useState(draft);
  const visible = rows.filter((row) => {
    const date = dayjs(row.time);
    return (
      (!filters.range?.[0] || !date.isBefore(filters.range[0], 'day')) &&
      (!filters.range?.[1] || !date.isAfter(filters.range[1], 'day')) &&
      (!filters.type || row.type === filters.type) &&
      (!filters.status || row.status === filters.status) &&
      (!filters.text || row.cells[0].includes(filters.text.trim()))
    );
  });
  return (
    <section className={styles.recordPane} aria-label={title}>
      <div className={styles.recordFilters}>
        {keyword && (
          <Input
            allowClear
            placeholder={keyword}
            value={draft.text}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })}
          />
        )}
        <DatePicker.RangePicker
          value={draft.range}
          onChange={(range) => setDraft({ ...draft, range })}
        />
        {typeLabel && (
          <Select
            aria-label={typeLabel}
            placeholder={typeLabel}
            allowClear
            value={draft.type}
            options={[...new Set(rows.flatMap((row) => (row.type ? [row.type] : [])))].map(
              (value) => ({ value }),
            )}
            onChange={(type) => setDraft({ ...draft, type })}
          />
        )}
        {statuses && (
          <Select
            aria-label="状态"
            placeholder="状态"
            allowClear
            value={draft.status}
            options={statuses.map((value) => ({ value }))}
            onChange={(status) => setDraft({ ...draft, status })}
          />
        )}
        <Button type="primary" icon={<SearchOutlined />} onClick={() => setFilters(draft)}>
          查询
        </Button>
        <Button
          onClick={() => {
            setDraft({});
            setFilters({});
          }}
        >
          重置
        </Button>
      </div>
      <div className={styles.recordActions}>
        {batch && <Button disabled>批量处理</Button>}
        <Button
          icon={<DownloadOutlined />}
          onClick={() =>
            exportCsv(
              title,
              columns.map(({ label }) => label),
              visible.map((row) => row.cells),
            )
          }
        >
          导出
        </Button>
      </div>
      <Table
        rowKey="id"
        dataSource={visible}
        scroll={{ x: columns.reduce((width, column) => width + column.width, actions ? 100 : 0) }}
        columns={[
          ...columns.map(({ label, width }, index) => ({
            title: label,
            key: label,
            width,
            ellipsis: true,
            render: (_: unknown, row: Row) =>
              row.cells[index] && row.cells[index] === row.status ? (
                <Tag
                  color={row.status === '待处理' || row.status === '未处理' ? 'orange' : 'default'}
                >
                  {row.status}
                </Tag>
              ) : (
                row.cells[index] || '-'
              ),
          })),
          ...(actions
            ? [
                {
                  title: '操作',
                  key: 'action',
                  width: 100,
                  render: (_: unknown, row: Row) => actions(row),
                },
              ]
            : []),
        ]}
        locale={{ emptyText: <Empty description="无结果" /> }}
        pagination={{ showSizeChanger: true, showTotal: (count) => `共 ${count} 条记录` }}
      />
    </section>
  );
}
const columns = (fields: string[]): Column[] =>
  fields.map((label) => ({ label, width: label.includes('时间') ? 168 : 122 }));

export function DeviceWarnings({ deviceId }: { deviceId: string }) {
  const { modal } = App.useApp();
  const rows = listAlarms()
    .filter((row) => row.device === deviceId)
    .map((row) => ({
      ...row,
      cells: [
        row.time,
        row.type,
        row.content,
        row.status,
        row.description,
        row.operator,
        row.processedAt,
      ],
    }));
  return (
    <RecordTable
      title="预警记录"
      typeLabel="预警类型"
      statuses={['未处理', '已处理', '已忽略']}
      batch
      columns={columns([
        '预警时间',
        '预警类型',
        '预警内容',
        '处理状态',
        '备注',
        '操作人',
        '处理时间',
      ])}
      rows={rows}
      actions={(row) => (
        <Button
          type="link"
          onClick={() => modal.info({ title: '预警详情', content: row.cells[2] })}
        >
          详情
        </Button>
      )}
    />
  );
}

export function DeviceAudit({ deviceId }: { deviceId: string }) {
  const { modal } = App.useApp();
  const rows = useState(() =>
    loadEvents()
      .filter((row) => row.device === deviceId)
      .map((event) => ({
        id: event.id,
        time: event.time,
        type: event.title,
        status: event.status,
        event,
        cells: [
          event.time,
          event.title,
          event.summary,
          event.status,
          event.operator,
          event.handledAt,
        ],
      })),
  )[0];
  return (
    <RecordTable
      title="审核事件"
      typeLabel="事件类型"
      statuses={['待处理', '已处理', '已忽略']}
      columns={columns(['事件时间', '事件类型', '事件内容', '处理状态', '操作人', '处理时间'])}
      rows={rows}
      actions={({ event }) =>
        event && (
          <Button
            type="link"
            onClick={() =>
              modal.info({
                title: event.title,
                width: 600,
                content: (
                  <Descriptions
                    column={1}
                    items={[
                      { key: 'device', label: '设备编号', children: event.device },
                      { key: 'time', label: '事件时间', children: event.time },
                      { key: 'status', label: '处理状态', children: event.status },
                      { key: 'content', label: '事件内容', children: event.summary },
                    ]}
                  />
                ),
              })
            }
          >
            详情
          </Button>
        )
      }
    />
  );
}

export function DeviceProjects({ device }: { device: Device }) {
  const rows = listProjects()
    .filter((project) => project.name === device.project)
    .map((project) => ({
      id: project.id,
      time: project.start,
      status: projectStatus(project),
      cells: [project.name, project.start, '', '', projectStatus(project)],
    }));
  return (
    <RecordTable
      title="参与项目"
      keyword="请输入项目名称"
      statuses={['进行中', '已完成']}
      columns={columns(['项目名称', '进场时间', '退场时间', '在场天数', '项目状态'])}
      rows={rows}
    />
  );
}

export function DeviceStops({ device, onAdd }: { device: Device; onAdd: () => void }) {
  const [reason, setReason] = useState('');
  const [recovery, setRecovery] = useState('');
  const [range, setRange] = useState<DateRange>(null);
  const rows = device.stops.filter(
    (row) =>
      row.reason.includes(reason.trim()) &&
      (row.recovery || '').includes(recovery.trim()) &&
      (!range?.[0] || !dayjs(row.start).isBefore(range[0], 'day')) &&
      (!range?.[1] || !dayjs(row.start).isAfter(range[1], 'day')),
  );
  const headings = ['报停开始时间', '报停结束时间', '报停时长', '报停原因', '恢复说明', '记录人'];
  const cells = rows.map((row) => ({
    id: row.id,
    values: [
      row.start,
      row.end || '-',
      row.end ? `${dayjs(row.end).diff(dayjs(row.start), 'hour', true).toFixed(1)}h` : '-',
      row.reason,
      row.recovery || '-',
      row.operator,
    ],
  }));
  return (
    <section className={styles.recordPane}>
      <div className={styles.recordFilters}>
        <DatePicker.RangePicker value={range} onChange={setRange} />
        <Input
          value={reason}
          allowClear
          placeholder="请输入报停原因"
          onChange={(e) => setReason(e.target.value)}
        />
        <Input
          value={recovery}
          allowClear
          placeholder="请输入恢复说明"
          onChange={(e) => setRecovery(e.target.value)}
        />
        <Button
          onClick={() => {
            setRange(null);
            setReason('');
            setRecovery('');
          }}
        >
          重置
        </Button>
      </div>
      <Space className={styles.recordActions}>
        <Button
          icon={<DownloadOutlined />}
          onClick={() =>
            exportCsv(
              '报停记录',
              headings,
              cells.map((row) => row.values),
            )
          }
        >
          导出
        </Button>
        <Button type="primary" onClick={onAdd}>
          新增报停记录
        </Button>
      </Space>
      <Table<(typeof cells)[number]>
        rowKey="id"
        dataSource={cells}
        scroll={{ x: 900 }}
        columns={headings.map((title, index) => ({
          title,
          key: title,
          render: (_, row) => row.values[index],
        }))}
        locale={{ emptyText: <Empty description="无结果" /> }}
        pagination={{ showSizeChanger: true, showTotal: (count) => `共 ${count} 条记录` }}
      />
    </section>
  );
}
