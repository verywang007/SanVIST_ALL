import { useState } from 'react';
import {
  App,
  Button,
  Drawer,
  Empty,
  Input,
  Select,
  Space,
  Steps,
  Table,
  Tooltip,
  Modal,
  Form,
} from 'antd';
import {
  FilterFilled,
  SearchOutlined,
  QuestionCircleOutlined,
  ApartmentOutlined,
} from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { exportCsv, listDevices, saveDevices, type Device } from '@/services/device/devices';
import BindModal from './components/BindModal';
import DeviceDetail from './components/DeviceDetail';
import excavator from '@/assets/monitor-excavator.png';
import grader from '@/assets/monitor-grader.png';
import truck from '@/assets/monitor-dump-truck.png';
import fallback from '@/assets/monitor-device-default.png';
import styles from './index.module.css';
export default function DevicesPage() {
  const { modal, message } = App.useApp();
  const [params, setParams] = useSearchParams();
  const [devices, setDevices] = useState(listDevices);
  const [keyword, setKeyword] = useState('');
  const [type, setType] = useState<string>();
  const [running, setRunning] = useState<string>();
  const [online, setOnline] = useState<string>();
  const [ownership, setOwnership] = useState<string>();
  const [filters, setFilters] = useState(false);
  const [bind, setBind] = useState(false);
  const [sync, setSync] = useState(false);
  const [groups, setGroups] = useState(false);
  const [groupForm] = Form.useForm<{ group: string; devices: string[] }>();
  const [page, setPage] = useState(1);
  const selected = devices.find((d) => d.id === params.get('device'));
  const commit = (next: Device[]) => {
    saveDevices(next);
    setDevices(next);
  };
  const rows = devices.filter(
    (d) =>
      [d.id, d.asset, d.alias, d.plate || ''].some((v) =>
        v.toLowerCase().includes(keyword.toLowerCase()),
      ) &&
      (!type || d.type === type) &&
      (!running || d.running === running) &&
      (!online || (d.online ? '在线' : '离线') === online) &&
      (!ownership || d.ownership === ownership),
  );
  const columns = [
    {
      title: '设备编号',
      dataIndex: 'id',
      width: 228,
      render: (id: string, d: Device) => (
        <div className={styles.deviceCell}>
          <img
            src={
              d.image ||
              (d.type === '挖掘机'
                ? excavator
                : d.type === '平地机'
                  ? grader
                  : d.type.includes('车')
                    ? truck
                    : fallback)
            }
            alt={d.type}
          />
          <div>
            {d.alias && <span>{d.alias}</span>}
            <Button type="link" onClick={() => setParams({ device: id })}>
              {id}
            </Button>
          </div>
          {d.stops.some((record) => !record.end) && <span className={styles.stopBadge}>停</span>}
        </div>
      ),
    },
    { title: '设备类型', dataIndex: 'type', width: 120 },
    { title: '设备分组', dataIndex: 'group', width: 160, render: (value: string) => value || '-' },
    {
      title: '在线状态',
      key: 'online',
      width: 120,
      render: (_: unknown, d: Device) => (
        <span className={d.online ? styles.statusOnline : styles.statusOffline}>
          {d.connectionStatus || (d.online ? '在线' : '离线')}
        </span>
      ),
    },
    {
      title: '运行状态',
      dataIndex: 'running',
      width: 100,
      render: (value: string) => (
        <span
          className={
            value === '工作' || value === '行驶'
              ? styles.statusOnline
              : value === '怠速'
                ? styles.statusIdle
                : styles.statusOffline
          }
        >
          {value || '-'}
        </span>
      ),
    },
    {
      title: (
        <span>
          数据更新时间{' '}
          <Tooltip title="设备最近一次上报数据的时间">
            <QuestionCircleOutlined />
          </Tooltip>
        </span>
      ),
      dataIndex: 'updated',
      width: 170,
    },
    { title: '资产编号', dataIndex: 'asset', width: 120, render: (v: string) => v || '-' },
    { title: '设备归属类型', dataIndex: 'ownership', width: 120, render: (v: string) => v || '-' },
    { title: '关联项目', dataIndex: 'project', width: 150, render: (v: string) => v || '-' },
    {
      title: '所属组织',
      dataIndex: 'organization',
      width: 180,
      render: (value: string) => (
        <span>
          {value || '-'}{' '}
          {value && (
            <Tooltip title={value}>
              <ApartmentOutlined className={styles.organizationIcon} />
            </Tooltip>
          )}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 140,
      render: (_: unknown, d: Device) => (
        <Space>
          <Button type="link" onClick={() => setParams({ device: d.id })}>
            详情
          </Button>
          <Button
            type="link"
            onClick={() =>
              modal.confirm({
                title: '解绑设备',
                content: `确定解绑设备 ${d.id}？`,
                onOk: () => commit(devices.filter((item) => item.id !== d.id)),
              })
            }
          >
            解绑
          </Button>
        </Space>
      ),
    },
  ];
  if (selected)
    return (
      <DeviceDetail
        device={selected}
        devices={devices}
        onBack={() => setParams({})}
        onSelect={(id) => setParams({ device: id })}
        onChange={(d) => commit(devices.map((item) => (item.id === d.id ? d : item)))}
        initialTab={params.get('tab') || undefined}
      />
    );
  return (
    <div className={styles.listPage}>
      <div className={styles.listToolbar}>
        <Input
          className={styles.search}
          placeholder="设备序列号、项目自编号、资产编号、车牌号"
          suffix={<SearchOutlined />}
          allowClear
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <Select
          className={styles.select}
          placeholder="设备类型"
          allowClear
          value={type}
          onChange={(value) => {
            setType(value);
            setPage(1);
          }}
          options={[...new Set(devices.map((d) => d.type))].map((value) => ({ value }))}
        />
        <Select
          className={styles.select}
          placeholder="运行状态"
          allowClear
          value={running}
          onChange={(value) => {
            setRunning(value);
            setPage(1);
          }}
          options={['工作', '行驶', '离线', '停机'].map((value) => ({ value }))}
        />
        <Button
          aria-label="更多筛选"
          icon={<FilterFilled />}
          onClick={() => setFilters(!filters)}
        />
        <div className={styles.actions}>
          <Button
            onClick={() => {
              groupForm.resetFields();
              setGroups(true);
            }}
          >
            分组管理
          </Button>
          <Button
            onClick={() =>
              exportCsv(
                '设备清单',
                ['设备编号', '设备类型', '在线状态', '运行状态', '资产编号'],
                rows.map((d) => [d.id, d.type, d.online ? '在线' : '离线', d.running, d.asset]),
              )
            }
          >
            导出
          </Button>
          <Button
            onClick={() =>
              modal.info({
                title: '批量导入设备',
                content: '线上支持 .xlsx、10MB 以内、最多 50 条。当前本地原型尚未接入 Excel 导入。',
              })
            }
          >
            批量导入
          </Button>
          <Button onClick={() => setSync(true)}>同步设备</Button>
          <Button type="primary" onClick={() => setBind(true)}>
            绑定设备
          </Button>
        </div>
      </div>
      {filters && (
        <div className={styles.toolbar}>
          <Select
            className={styles.select}
            placeholder="在线状态"
            allowClear
            value={online}
            onChange={(value) => {
              setOnline(value);
              setPage(1);
            }}
            options={['在线', '离线'].map((value) => ({ value }))}
          />
          <Select
            className={styles.select}
            placeholder="设备归属类型"
            allowClear
            value={ownership}
            onChange={(value) => {
              setOwnership(value);
              setPage(1);
            }}
            options={['自有', '租赁', '分包'].map((value) => ({ value }))}
          />
          <Button
            onClick={() => {
              setKeyword('');
              setType(undefined);
              setRunning(undefined);
              setOnline(undefined);
              setOwnership(undefined);
            }}
          >
            重置
          </Button>
        </div>
      )}
      <Table
        className={styles.deviceTable}
        bordered
        rowKey="id"
        columns={columns}
        dataSource={rows}
        scroll={{ x: 1608, y: 'calc(100vh - 235px)' }}
        pagination={{
          current: page,
          onChange: setPage,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (n) => `${n} 条记录`,
        }}
        locale={{ emptyText: '无结果' }}
      />
      <Modal
        title="分组管理"
        open={groups}
        onCancel={() => setGroups(false)}
        onOk={() => groupForm.submit()}
        okText="保存"
        cancelText="取消"
        forceRender
      >
        <Form
          form={groupForm}
          layout="vertical"
          onFinish={({ group, devices: ids }) => {
            try {
              commit(
                devices.map((device) =>
                  ids.includes(device.id) ? { ...device, group: group.trim() } : device,
                ),
              );
              setGroups(false);
              message.success('设备分组已保存');
            } catch {
              message.error('保存失败，请重试');
            }
          }}
        >
          <Form.Item
            name="group"
            label="分组名称"
            rules={[{ required: true, whitespace: true, message: '请输入分组名称' }]}
          >
            <Input maxLength={40} />
          </Form.Item>
          <Form.Item
            name="devices"
            label="设备"
            rules={[{ required: true, message: '请选择设备' }]}
          >
            <Select
              mode="multiple"
              options={devices.map((device) => ({ value: device.id, label: device.id }))}
            />
          </Form.Item>
        </Form>
      </Modal>
      <BindModal
        open={bind}
        devices={devices}
        onClose={() => setBind(false)}
        onBind={(d) => {
          commit([...devices, d]);
          message.success('绑定成功（本地演示）');
        }}
      />
      <Drawer
        title="同步设备"
        open={sync}
        onClose={() => setSync(false)}
        width={720}
        footer={
          <Space>
            <Button onClick={() => setSync(false)}>取消</Button>
            <Button disabled>下一步</Button>
          </Space>
        }
      >
        <Steps current={0} items={[{ title: '选择设备' }, { title: '维护信息' }]} />
        <p>系统将显示所有客户认证记录关联的、已交付且未绑定到当前租户的设备</p>
        <Empty description="无结果" />
        <p>已选择 0 台设备</p>
      </Drawer>
    </div>
  );
}
