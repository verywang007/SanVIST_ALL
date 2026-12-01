import { Form, Input, Modal } from 'antd';
const languages = [
  '简体中文',
  'English',
  '印尼语',
  '西班牙语',
  '葡萄牙语',
  '法语',
  '泰语',
  '俄语',
  '阿拉伯语',
  '德语',
  '意大利语',
  '柬埔寨语',
  '韩语',
  '马来语',
  '越南语',
];
export default function NamesModal({
  value,
  onCancel,
  onOk,
}: {
  value: Record<string, string>;
  onCancel: () => void;
  onOk: (v: Record<string, string>) => void;
}) {
  const [form] = Form.useForm();
  return (
    <Modal
      title="用户组名称"
      open
      width={520}
      onCancel={onCancel}
      onOk={async () => onOk(await form.validateFields())}
      styles={{ body: { maxHeight: '65vh', overflowY: 'auto', paddingTop: 20 } }}
    >
      <Form form={form} initialValues={value} labelCol={{ span: 7 }}>
        {languages.map((label) => (
          <Form.Item key={label} label={label} name={label}>
            <Input />
          </Form.Item>
        ))}
      </Form>
    </Modal>
  );
}
