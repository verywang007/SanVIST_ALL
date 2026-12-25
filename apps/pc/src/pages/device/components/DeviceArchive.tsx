import { useState, type ReactNode } from 'react';
import { ClockCircleOutlined, EditFilled, QuestionCircleOutlined } from '@ant-design/icons';
import { App, Button, Form, Input, InputNumber, Modal, Select, Tag, Tooltip } from 'antd';
import dayjs from 'dayjs';
import { getOrganizations, orgOptions } from '@/services/enterprise/organization';
import type { Device } from '@/services/device/devices';
import styles from './DeviceArchive.module.css';

type Ledger = Pick<
  Device,
  | 'alias'
  | 'ownership'
  | 'supplier'
  | 'asset'
  | 'contact'
  | 'phone'
  | 'organization'
  | 'dailyHours'
  | 'tonnage'
>;

function Fields({ fields }: { fields: [ReactNode, ReactNode][] }) {
  return (
    <dl className={styles.fields}>
      {fields.map(([label, value], index) => (
        <div key={index}>
          <dt>{label}</dt>
          <dd>{value === '' || value == null ? '-' : value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function DeviceArchive({
  device,
  organizations,
  onChange,
}: {
  device: Device;
  organizations: string[];
  onChange: (device: Device) => void;
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm<Ledger>();
  const [editing, setEditing] = useState(false);
  const [organizationOptions, setOrganizationOptions] = useState(organizations);
  const d = device;
  const save = async () => {
    const values = await form.validateFields();
    try {
      onChange({
        ...d,
        ...values,
        alias: values.alias ?? '',
        asset: values.asset ?? '',
        tonnage: values.tonnage ?? undefined,
        archiveUpdated: dayjs().format('YYYY-MM-DD HH:mm:ss'),
        archiveUpdater: '5656',
      });
    } catch {
      message.error('台账信息保存失败，请重试');
      return;
    }
    setEditing(false);
    message.success('台账信息已保存');
  };
  const hoursLabel = (
    <>
      每日应作工时
      <Tooltip title="设备每天计划作业的小时数">
        <QuestionCircleOutlined tabIndex={0} />
      </Tooltip>
    </>
  );
  return (
    <section className={styles.archive} aria-label="设备档案">
      <div className={styles.updated}>
        <ClockCircleOutlined />
        <span>
          档案最后更新：{d.archiveUpdated || d.updated || '-'}，更新人：{d.archiveUpdater || '-'}
        </span>
      </div>
      <div className={styles.body}>
        <section>
          <h3>
            台账信息
            <Button
              type="text"
              size="small"
              aria-label="编辑台账信息"
              icon={<EditFilled />}
              onClick={() => {
                form.resetFields();
                form.setFieldsValue(d);
                setEditing(true);
                void getOrganizations()
                  .then((tree) => {
                    setOrganizationOptions([
                      ...new Set([...organizations, ...orgOptions(tree).map(({ name }) => name)]),
                    ]);
                  })
                  .catch(() => setOrganizationOptions(organizations));
              }}
            />
          </h3>
          <Fields
            fields={[
              ['项目自编号', d.alias],
              ['资产编号', d.asset],
              ['设备类型', d.type],
              ['吨位', d.tonnage == null ? '-' : `${d.tonnage} t`],
              ['关联项目', d.project],
              ['联系人', d.contact],
              ['联系电话', d.phone],
              ['所属组织', d.organization],
              ['设备归属类型', d.ownership],
              ['供应方', d.supplier],
              [hoursLabel, d.dailyHours == null ? '-' : `${d.dailyHours}h`],
            ]}
          />
        </section>
        <section>
          <h3>主机厂信息</h3>
          <Fields
            fields={[
              ['物联状态', <span className={styles.connected}>已物联</span>],
              ['设备品牌', d.brand],
              [
                '质保状态',
                <Tag color="error" className={styles.warranty}>
                  过保
                </Tag>,
              ],
            ]}
          />
        </section>
        <section>
          <h3>绑定信息</h3>
          <Fields
            fields={[
              ['绑定时间', d.boundAt],
              ['绑定状态', <span className={styles.bound}>绑定</span>],
            ]}
          />
        </section>
      </div>
      <Modal
        title="台账信息"
        width={640}
        open={editing}
        onCancel={() => setEditing(false)}
        onOk={() => form.submit()}
        okText="确定"
        cancelText="取消"
        className={styles.dialog}
      >
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.Item name="alias" label="项目自编号">
            <Input allowClear />
          </Form.Item>
          <Form.Item name="tonnage" label="吨位" rules={[{ type: 'number', min: 0 }]}>
            <InputNumber min={0} addonAfter="t" />
          </Form.Item>
          <Form.Item name="ownership" label="设备归属类型">
            <Select options={['自有', '租赁', '分包'].map((value) => ({ value }))} />
          </Form.Item>
          <Form.Item
            name="supplier"
            label="供应方"
            rules={[{ required: true, whitespace: true, message: '请输入供应方' }]}
          >
            <Input allowClear />
          </Form.Item>
          <Form.Item name="asset" label="资产编号">
            <Input allowClear />
          </Form.Item>
          <Form.Item name="contact" label="联系人">
            <Input allowClear />
          </Form.Item>
          <Form.Item name="phone" label="联系电话">
            <Input allowClear />
          </Form.Item>
          <Form.Item name="organization" label="所属组织">
            <Select showSearch options={organizationOptions.map((value) => ({ value }))} />
          </Form.Item>
          <Form.Item label="每日应作工时" required htmlFor="dailyHours">
            <div className={styles.hours}>
              <Form.Item
                name="dailyHours"
                noStyle
                rules={[
                  { required: true, message: '请输入每日应作工时' },
                  { type: 'number', min: 0, max: 24, message: '请输入 0 至 24 小时' },
                ]}
              >
                <InputNumber id="dailyHours" min={0} max={24} precision={2} />
              </Form.Item>
              <span>小时</span>
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </section>
  );
}
