import { useState } from 'react';
import {
  App,
  Button,
  DatePicker,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Select,
  Space,
  Table,
  Tag,
} from 'antd';
import {
  ExclamationCircleFilled,
  FileTextFilled,
  ScheduleFilled,
  ToolFilled,
} from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import type { Device, MaintenanceRecord } from '@/services/device/devices';
import styles from './DeviceMaintenance.module.css';

type Filters = { range?: [Dayjs | null, Dayjs | null] | null; type?: string };
type RecordFields = Omit<MaintenanceRecord, 'id' | 'date'> & { date: Dayjs };
const missing = (
  <p className={styles.missing}>
    <ExclamationCircleFilled /> 暂无有效保养记录，请及时录入首次保养信息。
  </p>
);

export default function DeviceMaintenance({
  device,
  onChange,
}: {
  device: Device;
  onChange: (device: Device) => void;
}) {
  const { message, modal } = App.useApp();
  const [draft, setDraft] = useState<Filters>({});
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<MaintenanceRecord | 'new'>();
  const [strategy, setStrategy] = useState(false);
  const [form] = Form.useForm<RecordFields>();
  const [strategyForm] = Form.useForm<{ hours: number }>();
  const interval = device.maintenanceIntervalHours ?? 1000;
  const sorted = [...device.maintenance].sort(
    (a, b) => b.date.localeCompare(a.date) || b.hours - a.hours,
  );
  const latest = sorted[0];
  const rows =
    filters.type === '官方保养'
      ? []
      : sorted.filter(
          ({ date }) =>
            (!filters.range?.[0] || !dayjs(date).isBefore(filters.range[0], 'day')) &&
            (!filters.range?.[1] || !dayjs(date).isAfter(filters.range[1], 'day')),
        );
  const save = (next: Device, success: string) => {
    try {
      onChange(next);
      message.success(success);
      return true;
    } catch {
      message.error('保存失败，请重试');
      return false;
    }
  };
  const openEditor = (record: MaintenanceRecord | 'new') => {
    form.setFieldsValue(
      record === 'new'
        ? { date: dayjs(), hours: device.hours, person: '', project: '', fee: 0 }
        : { ...record, date: dayjs(record.date) },
    );
    setEditor(record);
  };

  return (
    <section className={styles.page} aria-label="保养管理">
      <div className={styles.summary}>
        <section className={styles.card}>
          <header>
            <span className={styles.blue}>
              <ToolFilled />
            </span>
            <h3>上次保养</h3>
          </header>
          <div className={styles.body}>
            {latest ? (
              <>
                {latest.date}
                <strong>
                  {latest.hours}
                  <small>h</small>
                </strong>
              </>
            ) : (
              missing
            )}
          </div>
        </section>
        <section className={styles.card}>
          <header>
            <span className={styles.purple}>
              <FileTextFilled />
            </span>
            <div>
              <h3>保养工况</h3>
              <Tag color="success">实时更新</Tag>
            </div>
          </header>
          <div className={styles.body}>
            <strong>
              {device.hours}
              <small>h</small>
            </strong>
            <span className={styles.caption}>工时</span>
          </div>
        </section>
        <section className={styles.card}>
          <header>
            <span className={styles.orange}>
              <ScheduleFilled />
            </span>
            <h3>下次保养</h3>
          </header>
          <div className={styles.body}>
            {latest ? (
              <>
                目标工时：{latest.hours + interval} h
                <Progress
                  size="small"
                  percent={Math.round(
                    Math.min(100, Math.max(0, ((device.hours - latest.hours) / interval) * 100)),
                  )}
                />
              </>
            ) : (
              missing
            )}
          </div>
        </section>
      </div>
      <div className={styles.tableCard}>
        <div className={styles.toolbar}>
          <DatePicker.RangePicker
            value={draft.range}
            onChange={(range) => setDraft({ ...draft, range })}
            placeholder={['开始日期', '结束日期']}
          />
          <Select
            aria-label="保养类型"
            value={draft.type}
            onChange={(type) => setDraft({ ...draft, type })}
            allowClear
            placeholder="保养类型"
            options={['自行保养', '官方保养'].map((value) => ({ value }))}
          />
          <Button
            onClick={() => {
              setFilters(draft);
              setPage(1);
            }}
          >
            查询
          </Button>
          <Space className={styles.actions}>
            <Button
              onClick={() => {
                strategyForm.setFieldsValue({ hours: interval });
                setStrategy(true);
              }}
            >
              配置策略
            </Button>
            <Button onClick={() => openEditor('new')}>自行保养</Button>
          </Space>
        </div>
        <Table<MaintenanceRecord>
          bordered
          rowKey="id"
          dataSource={rows}
          scroll={{ x: 960, y: 350 }}
          locale={{
            emptyText: (
              <div className={styles.empty}>
                <div className={styles.illustration} aria-hidden="true">
                  <i />
                  <b />
                </div>
                无结果
              </div>
            ),
          }}
          pagination={{
            current: page,
            onChange: setPage,
            showSizeChanger: true,
            showTotal: (n) => `${n} 条记录`,
          }}
          columns={[
            { title: '保养日期', dataIndex: 'date', width: '15%' },
            { title: '保养类型', render: () => '自行保养', width: '12%' },
            {
              title: '保养项目摘要',
              dataIndex: 'project',
              width: '17%',
              render: (value: string) => value || '-',
            },
            {
              title: '保养人',
              dataIndex: 'person',
              width: '14%',
              render: (value: string) => value || '-',
            },
            { title: '保养时工况', render: (_, r) => `总工时：${r.hours}h`, width: '19%' },
            { title: '总费用', dataIndex: 'fee', width: '9%' },
            {
              title: '操作',
              width: '14%',
              render: (_, r) => (
                <Space size={8} wrap>
                  <a
                    onClick={() =>
                      modal.info({
                        title: '保养记录详情',
                        width: 680,
                        content: (
                          <Descriptions
                            column={1}
                            items={[
                              { key: 'date', label: '保养日期', children: r.date },
                              { key: 'project', label: '保养项目摘要', children: r.project || '-' },
                              { key: 'person', label: '保养人', children: r.person || '-' },
                              {
                                key: 'hours',
                                label: '保养时工况',
                                children: `总工时：${r.hours}h`,
                              },
                              { key: 'parts', label: '配件清单', children: '无结果' },
                              { key: 'fee', label: '总费用', children: r.fee },
                              { key: 'attachments', label: '附件信息', children: '-' },
                            ]}
                          />
                        ),
                      })
                    }
                  >
                    详情
                  </a>
                  <a onClick={() => openEditor(r)}>编辑</a>
                  <a
                    onClick={() =>
                      modal.confirm({
                        title: '删除保养记录',
                        content: '确定删除该记录？',
                        onOk: () => {
                          if (
                            !save(
                              {
                                ...device,
                                maintenance: device.maintenance.filter((row) => row.id !== r.id),
                              },
                              '保养记录已删除',
                            )
                          )
                            throw new Error('保存失败');
                          setPage(1);
                        },
                      })
                    }
                  >
                    删除
                  </a>
                </Space>
              ),
            },
          ]}
        />
      </div>
      <Modal
        title={editor === 'new' ? '自行保养' : '编辑保养记录'}
        open={Boolean(editor)}
        onCancel={() => setEditor(undefined)}
        onOk={() => form.submit()}
        forceRender
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) => {
            if (!editor) return;
            const record = {
              ...values,
              date: values.date.format('YYYY-MM-DD'),
              id: editor === 'new' ? crypto.randomUUID() : editor.id,
            };
            const maintenance =
              editor === 'new'
                ? [record, ...device.maintenance]
                : device.maintenance.map((row) => (row.id === record.id ? record : row));
            if (save({ ...device, maintenance }, '保养记录已保存')) {
              setEditor(undefined);
              setPage(1);
            }
          }}
        >
          <Form.Item label="保养日期" name="date" rules={[{ required: true }]}>
            <DatePicker />
          </Form.Item>
          <Form.Item label="保养项目摘要" name="project">
            <Input />
          </Form.Item>
          <Form.Item label="保养人" name="person">
            <Input />
          </Form.Item>
          <Form.Item label="总工时" name="hours" rules={[{ required: true }]}>
            <InputNumber min={0} addonAfter="h" />
          </Form.Item>
          <Form.Item label="总费用" name="fee" rules={[{ required: true }]}>
            <InputNumber min={0} />
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title="配置策略"
        open={strategy}
        onCancel={() => setStrategy(false)}
        onOk={() => strategyForm.submit()}
        forceRender
      >
        <Form
          form={strategyForm}
          layout="vertical"
          onFinish={({ hours }) => {
            if (save({ ...device, maintenanceIntervalHours: hours }, '保养策略已保存'))
              setStrategy(false);
          }}
        >
          <Form.Item
            label="保养间隔"
            name="hours"
            rules={[{ required: true }, { type: 'number', min: 1 }]}
          >
            <InputNumber min={1} precision={0} addonAfter="h" />
          </Form.Item>
        </Form>
      </Modal>
    </section>
  );
}
