import { useState } from 'react';
import { App, Button, DatePicker, Form, Input, Modal, Select, Space, Tabs } from 'antd';
import {
  ArrowLeftOutlined,
  LeftOutlined,
  MinusCircleFilled,
  RightOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Device } from '@/services/device/devices';
import excavator from '@/assets/monitor-excavator.png';
import defaultDevice from '@/assets/monitor-device-default.png';
import DeviceArchive from './DeviceArchive';
import DeviceRealtime from './DeviceRealtime';
import DeviceMaintenance from './DeviceMaintenance';
import { DeviceHistory, DeviceReports } from './DeviceReports';
import { DeviceAudit, DeviceProjects, DeviceStops, DeviceWarnings } from './DeviceRecords';
import styles from '../index.module.css';
interface Props {
  device: Device;
  devices: Device[];
  onBack: () => void;
  onSelect: (id: string) => void;
  onChange: (d: Device) => void;
  initialTab?: string;
}
const tabNames = [
  '实时状态',
  '设备档案',
  '历史轨迹',
  '统计报表',
  '保养管理',
  '预警记录',
  '审核事件',
  '报停记录',
  '参与项目',
];
export default function DeviceDetail({
  device: d,
  devices,
  onBack,
  onSelect,
  onChange,
  initialTab,
}: Props) {
  const { modal, message } = App.useApp();
  const [tab, setTab] = useState(initialTab || '实时状态');
  const [stop, setStop] = useState(false);
  const [stopForm] = Form.useForm();
  const index = devices.findIndex((item) => item.id === d.id);
  const activeStop = d.stops.find((r) => !r.end);
  const stopDevice = async () => {
    const values = await stopForm.validateFields();
    onChange({
      ...d,
      stops: [
        ...d.stops,
        {
          id: String(Date.now()),
          start: values.start.format('YYYY-MM-DD HH:mm:ss'),
          reason: values.reason,
          operator: '5656',
        },
      ],
    });
    setStop(false);
    stopForm.resetFields();
    message.success('报停成功');
  };
  const recover = () =>
    modal.confirm({
      title: '恢复设备',
      content: '确定结束当前报停并恢复设备？',
      onOk: () =>
        onChange({
          ...d,
          stops: d.stops.map((r) =>
            r.end ? r : { ...r, end: dayjs().format('YYYY-MM-DD HH:mm:ss'), recovery: '恢复设备' },
          ),
        }),
    });
  const archive = (
    <DeviceArchive
      key={d.id}
      device={d}
      organizations={[...new Set(devices.map((device) => device.organization).filter(Boolean))]}
      onChange={onChange}
    />
  );
  const panels = [
    <DeviceRealtime
      key={d.id}
      device={d}
      active={tab === '实时状态'}
      onWarnings={() => setTab('预警记录')}
    />,
    archive,
    <DeviceHistory key={d.id} device={d} />,
    <DeviceReports key={d.id} device={d} onWarnings={() => setTab('预警记录')} />,
    <DeviceMaintenance key={d.id} device={d} onChange={onChange} />,
    <DeviceWarnings key={d.id} deviceId={d.id} />,
    <DeviceAudit key={d.id} deviceId={d.id} />,
    <DeviceStops key={d.id} device={d} onAdd={() => setStop(true)} />,
    <DeviceProjects key={d.id} device={d} />,
  ];
  return (
    <div className={styles.detailPage}>
      <div className={styles.detailToolbar}>
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={onBack}>
          返回设备列表
        </Button>
        <Space style={{ marginLeft: 'auto' }}>
          <Button
            size="small"
            icon={<LeftOutlined />}
            disabled={index <= 0}
            onClick={() => onSelect(devices[index - 1].id)}
          >
            上一台
          </Button>
          <Select
            value={d.id}
            style={{ width: 170 }}
            showSearch
            options={devices.map((item) => ({ value: item.id }))}
            onChange={onSelect}
          />
          <Button
            size="small"
            icon={<RightOutlined />}
            iconPosition="end"
            disabled={index >= devices.length - 1}
            onClick={() => onSelect(devices[index + 1].id)}
          >
            下一台
          </Button>
          <span className={styles.deviceCount}>
            {index + 1} / {devices.length}
          </span>
        </Space>
      </div>
      <div
        className={`${styles.detailCard} ${['实时状态', '保养管理'].includes(tab) ? styles.telemetryCard : ''}`}
      >
        <div className={styles.summary}>
          <img src={d.type === '挖掘机' ? excavator : defaultDevice} alt="设备图片" />
          <div>
            设备编号/自编号
            <h3>
              {d.id}/{d.alias || '-'}
            </h3>
          </div>
          <div>
            设备类型<h3>{d.type}</h3>
          </div>
          <div>
            关联项目<h3>{d.project || '-'}</h3>
          </div>
          <div>
            设备状态
            <h3>
              <span className={d.online && !activeStop ? styles.online : styles.offline}>
                {activeStop ? '报停' : d.online ? '在线' : '离线'}
              </span>
              {!activeStop && d.online && <span className={styles.online}>{d.running}</span>}
            </h3>
          </div>
          <Button
            style={{ marginLeft: 'auto' }}
            icon={<MinusCircleFilled />}
            className={styles.stopAction}
            onClick={() => (activeStop ? recover() : setStop(true))}
          >
            {activeStop ? '恢复' : '报停'}
          </Button>
        </div>
        <Tabs
          activeKey={tab}
          onChange={setTab}
          items={tabNames.map((label, i) => ({ key: label, label, children: panels[i] }))}
        />
      </div>
      <Modal
        title="设备报停"
        open={stop}
        onCancel={() => setStop(false)}
        onOk={stopDevice}
        okText="报停"
        cancelText="取消"
      >
        <Form form={stopForm} layout="vertical">
          <Form.Item
            name="start"
            label="报停开始时间"
            rules={[{ required: true, message: '请选择报停开始时间' }]}
          >
            <DatePicker showTime />
          </Form.Item>
          <Form.Item
            name="reason"
            label="报停原因"
            rules={[{ required: true, whitespace: true, message: '请输入报停原因' }]}
          >
            <Input.TextArea />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
