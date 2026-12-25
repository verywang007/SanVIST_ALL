import { useEffect, useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import { Alert, App, Button, DatePicker, Form, Input, Modal, Radio, Select } from 'antd';
import {
  AimOutlined,
  CheckCircleFilled,
  EnvironmentFilled,
  InfoCircleFilled,
  MinusOutlined,
  PlusOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { lookupSanyBindingDevice, type Device } from '@/services/device/devices';
import { getOrganizations, orgOptions, type OrgOption } from '@/services/enterprise/organization';
import { listProjects } from '@/services/project/projects';
import fallback from '@/assets/monitor-device-default.png';
import styles from './BindModal.module.css';

interface Props {
  open: boolean;
  devices: Device[];
  onClose: () => void;
  onBind: (device: Device) => void;
}
type Coordinates = { latitude: number; longitude: number };
type Values = Pick<
  Device,
  | 'id'
  | 'brand'
  | 'type'
  | 'ownership'
  | 'asset'
  | 'alias'
  | 'project'
  | 'contact'
  | 'phone'
  | 'organization'
> & { sn?: string; joined?: Dayjs };
const options = (values: string[]) => values.map((value) => ({ value, label: value }));
const TEST_DEVICE_ID = 'TH1256CF1348';
const ownership = options(['自有', '租赁', '分包']);

function LocationPicker({
  value,
  onChange,
}: {
  value?: Coordinates;
  onChange: (value?: Coordinates) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ latitude: 28.23, longitude: 113.08 });
  const [query, setQuery] = useState('');
  const [error, setError] = useState(false);
  const span = 0.004 / zoom;
  const pick = (event: React.PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    onChange({
      latitude: +(
        center.latitude -
        ((event.clientY - bounds.top) / bounds.height - 0.5) * span
      ).toFixed(6),
      longitude: +(
        center.longitude +
        ((event.clientX - bounds.left) / bounds.width - 0.5) * span
      ).toFixed(6),
    });
  };
  return (
    <>
      <Form.Item label="位置">
        <Input
          disabled
          placeholder="请输入"
          value={value ? `${value.latitude}, ${value.longitude}` : ''}
        />
      </Form.Item>
      <Form.Item label="位置坐标">
        <div
          className={styles.map}
          aria-label="本地位置示意图"
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest('button,input,.mapControls')) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pick(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event);
          }}
        >
          <div className={styles.mapArt} style={{ transform: `scale(${zoom})` }} />
          {value && (
            <EnvironmentFilled
              className={styles.pin}
              style={{
                left: `${50 + ((value.longitude - center.longitude) / span) * 100}%`,
                top: `${50 - ((value.latitude - center.latitude) / span) * 100}%`,
              }}
            />
          )}
          <div className={styles.mapControls} onPointerDown={(event) => event.stopPropagation()}>
            <Input.Search
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setError(false);
              }}
              placeholder="搜索地址或坐标"
              onSearch={() => {
                const match = query.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,，]\s*(-?\d+(?:\.\d+)?)$/);
                if (!match || Math.abs(+match[1]) > 90 || Math.abs(+match[2]) > 180) {
                  setError(true);
                  return;
                }
                const point = { latitude: +match[1], longitude: +match[2] };
                setCenter(point);
                onChange(point);
              }}
            />
            <div>
              <Button
                aria-label="地图中心选点"
                icon={<AimOutlined />}
                onClick={() => onChange(center)}
              />
              <Button
                aria-label="放大"
                icon={<PlusOutlined />}
                onClick={() => setZoom(Math.min(4, zoom * 1.4))}
              />
              <Button
                aria-label="缩小"
                icon={<MinusOutlined />}
                onClick={() => setZoom(Math.max(1, zoom / 1.4))}
              />
            </div>
          </div>
          <small>本地地图示意</small>
        </div>
        <div className={styles.hint}>
          <InfoCircleFilled /> 点击地图选择位置，或拖动图标调整位置
        </div>
        {error && (
          <div role="status" className={styles.hint}>
            本地演示支持输入纬度、经度搜索，例如 28.23, 113.08
          </div>
        )}
      </Form.Item>
    </>
  );
}

export default function BindModal({ open, devices, onClose, onBind }: Props) {
  const { message } = App.useApp();
  const [thirdParty, setThirdParty] = useState(false);
  const [verified, setVerified] = useState<ReturnType<typeof lookupSanyBindingDevice>>();
  const [verificationError, setVerificationError] = useState<string>();
  const [image, setImage] = useState<string>();
  const [coordinates, setCoordinates] = useState<Coordinates>();
  const [organizations, setOrganizations] = useState<OrgOption[]>([]);
  const [form] = Form.useForm<Values>();
  const number = Form.useWatch('id', form);
  const project = Form.useWatch('project', form);
  useEffect(() => {
    if (!open) return;
    let current = true;
    void getOrganizations()
      .then((tree) => {
        if (current) setOrganizations(orgOptions(tree));
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [open]);
  const reset = () => {
    form.resetFields();
    setVerified(undefined);
    setVerificationError(undefined);
    setImage(undefined);
    setCoordinates(undefined);
  };
  const submit = (values: Values) => {
    const id = thirdParty ? values.id.trim() : values.id.trim().toUpperCase();
    if (!thirdParty && verified?.id !== id) return;
    try {
      onBind({
        id,
        type: thirdParty ? values.type : verified!.type,
        brand: thirdParty ? values.brand : 'Sany',
        tonnage: thirdParty ? undefined : verified?.tonnage,
        ownership: values.ownership || '',
        online: false,
        running: '-',
        updated: '-',
        boundAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
        asset: values.asset || '',
        alias: values.project ? values.alias || '' : '',
        organization:
          values.organization || organizations.find((item) => item.root)?.name || '5656',
        project: values.project || '',
        projectJoinedAt: values.project ? values.joined?.format('YYYY-MM-DD') : undefined,
        contact: values.contact || '',
        phone: values.phone || '',
        supplier: '',
        terminalSn: thirdParty ? values.sn : undefined,
        image: thirdParty ? image : undefined,
        coordinates: thirdParty ? coordinates : undefined,
        dailyHours: 0,
        hours: 0,
        stops: [],
        maintenance: [],
      });
      onClose();
    } catch (error) {
      message.error(error instanceof Error ? error.message : '设备绑定失败，请重试');
    }
  };
  const verify = async () => {
    try {
      const values = await form.validateFields(['id']);
      const record = lookupSanyBindingDevice(values.id);
      setVerified(record);
      setVerificationError(record ? undefined : '未查询到该设备，请核对设备编号');
      if (record) form.setFieldValue('id', record.id);
    } catch {
      setVerified(undefined);
    }
  };
  const ownershipField = (
    <Form.Item name="ownership" label="设备归属类型">
      <Select allowClear placeholder="请选择" options={ownership} />
    </Form.Item>
  );
  return (
    <Modal
      title="绑定设备"
      open={open}
      onCancel={onClose}
      afterClose={() => {
        reset();
        setThirdParty(false);
      }}
      onOk={() => form.submit()}
      okText="确定"
      cancelText="取消"
      width={680}
      forceRender
      style={{ top: 44 }}
      className={styles.dialog}
      okButtonProps={{ disabled: !thirdParty && !verified }}
    >
      <div className={styles.body}>
        <Alert
          className={styles.warning}
          type="warning"
          showIcon
          message="设备绑定需要系统人工审核，请尽快联系负责与您对接的业务人员进行审核。逾期未审核，则无法访问设备数据。"
        />
        <Form
          form={form}
          layout="vertical"
          initialValues={{ id: TEST_DEVICE_ID }}
          onFinish={submit}
        >
          <Form.Item label="绑定设备类型" required className={styles.kind}>
            <Radio.Group
              value={thirdParty}
              optionType="button"
              onChange={(event) => {
                reset();
                if (event.target.value) form.setFieldValue('id', undefined);
                setThirdParty(event.target.value);
              }}
              options={[
                { label: '三一设备', value: false },
                { label: '第三方设备', value: true },
              ]}
            />
          </Form.Item>
          {thirdParty && (
            <Form.Item label="设备图标">
              <label className={styles.upload}>
                <img src={image || fallback} alt="设备图标" />
                <UploadOutlined />
                <input
                  aria-label="上传设备图标"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (!file) return;
                    if (
                      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
                      file.size > 2 * 1024 * 1024
                    ) {
                      message.error('请选择 2 MB 以内的 PNG、JPEG 或 WebP 图片');
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => setImage(String(reader.result));
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
            </Form.Item>
          )}
          <Form.Item
            label={thirdParty ? '设备编码' : '设备编号'}
            htmlFor="bind-device-id"
            required={thirdParty}
            className={styles.number}
          >
            <div className={styles.numberRow}>
              <div className={styles.numberInput}>
                <Form.Item
                  name="id"
                  noStyle
                  rules={[
                    { required: true, whitespace: true, message: '请输入设备编号' },
                    {
                      validator: (_, value) =>
                        devices.some(
                          (device) => device.id.toUpperCase() === value?.trim().toUpperCase(),
                        )
                          ? Promise.reject(new Error('该设备已绑定'))
                          : Promise.resolve(),
                    },
                  ]}
                >
                  <Input
                    id="bind-device-id"
                    allowClear
                    placeholder="请输入"
                    onChange={() => {
                      setVerified(undefined);
                      setVerificationError(undefined);
                      if (!thirdParty)
                        form.resetFields([
                          'asset',
                          'alias',
                          'ownership',
                          'project',
                          'joined',
                          'contact',
                          'phone',
                          'organization',
                        ]);
                    }}
                  />
                </Form.Item>
                {!thirdParty && number?.toUpperCase() === TEST_DEVICE_ID && (
                  <span className={styles.testNumber}>
                    <span aria-hidden="true">{number}</span>（测试编号）
                  </span>
                )}
              </div>
              {!thirdParty && (
                <Button type="primary" disabled={!number?.trim()} onClick={() => void verify()}>
                  验证
                </Button>
              )}
            </div>
          </Form.Item>
          {verificationError && (
            <div className={styles.verifyError} role="alert">
              {verificationError}
            </div>
          )}
          {thirdParty ? (
            <>
              <Form.Item
                name="brand"
                label="设备品牌"
                rules={[{ required: true, message: '请选择设备品牌' }]}
              >
                <Select
                  placeholder="请选择"
                  options={options(['Caterpillar', 'Komatsu', '徐工', '中联重科', '其他'])}
                />
              </Form.Item>
              <Form.Item
                name="type"
                label="设备类型"
                rules={[{ required: true, message: '请选择设备类型' }]}
              >
                <Select
                  placeholder="请选择"
                  options={options([
                    ...new Set([
                      ...devices.map((device) => device.type).filter((value) => value !== '-'),
                      '起重机',
                      '其他',
                    ]),
                  ])}
                />
              </Form.Item>
              <Form.Item name="sn" label="终端SN码">
                <Input placeholder="请输入" />
              </Form.Item>
              {ownershipField}
              <LocationPicker value={coordinates} onChange={setCoordinates} />
            </>
          ) : (
            verified && (
              <>
                <div className={styles.success} role="status">
                  <CheckCircleFilled /> 验证成功
                </div>
                <section className={styles.panel}>
                  <h3>设备信息</h3>
                  <div className={`${styles.grid} ${styles.readonlyGrid}`}>
                    {[
                      ['设备编号', verified.id],
                      ['设备类型', verified.type],
                      ['吨位', verified.tonnage == null ? '-' : `${verified.tonnage} t`],
                      ['物联状态', verified.connectivity],
                      ['质保状态', verified.warranty],
                      ['归属客户', verified.customer],
                    ].map(([label, value]) => (
                      <Form.Item key={label} label={label}>
                        <Input disabled value={value} />
                      </Form.Item>
                    ))}
                  </div>
                  <h3>
                    台账信息 <small>选填</small>
                  </h3>
                  <div className={styles.grid}>
                    <Form.Item name="asset" label="资产编号">
                      <Input placeholder="请输入" />
                    </Form.Item>
                    <Form.Item name="alias" label="项目自编号">
                      <Input disabled={!project} placeholder="请输入" />
                    </Form.Item>
                    {ownershipField}
                    <Form.Item name="project" label="关联项目">
                      <Select
                        allowClear
                        placeholder="请选择"
                        showSearch
                        options={options([...new Set(listProjects().map(({ name }) => name))])}
                        onChange={() => form.resetFields(['alias', 'joined'])}
                      />
                    </Form.Item>
                    <Form.Item name="joined" label="项目加入日期">
                      <DatePicker disabled={!project} placeholder="请选择" />
                    </Form.Item>
                    <Form.Item name="contact" label="联系人">
                      <Input placeholder="请输入" />
                    </Form.Item>
                    <Form.Item name="phone" label="联系电话">
                      <Input placeholder="请输入" />
                    </Form.Item>
                  </div>
                  <h3 className={styles.organizationTitle}>
                    组织分配 <small>选填</small>
                  </h3>
                  <Form.Item name="organization" label="分配组织" extra="不选择则归属租户根组织">
                    <Select
                      allowClear
                      placeholder="请选择"
                      showSearch
                      suffixIcon={null}
                      options={options([...new Set(organizations.map(({ name }) => name))])}
                    />
                  </Form.Item>
                </section>
              </>
            )
          )}
        </Form>
      </div>
    </Modal>
  );
}
