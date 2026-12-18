import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { App, Button, DatePicker, Radio, Spin, Tabs, Typography } from 'antd';
import LangTabs from '@/components/LangTabs';
import { LANGS, LEGACY_LANG, type LangCode } from '@/services/general-config/agreement-langs';
import StatusTag from '@/components/StatusTag';
import DataTable from '@/components/DataTable';
import {
  missingDocumentLanguages,
  type AgreementForm,
  type AgreementLog,
  type AgreementRelease,
  type AgreementService,
} from '@/services/general-config/agreement';
import { AGREEMENT_STATUS, MAIN_TABS, type EditMode, type MainTab } from '../constants';
import { validateForSubmit } from '../validate';
import { Card, Field } from '@/components/EditForm';
import DocPanel from './DocPanel';
import PopupPanel from './PopupPanel';
import styles from '@/components/EditForm/index.module.css';

const TIME_FORMAT = 'YYYY-MM-DD HH:mm';
const LANG_HINT = '每个语言都必须填写标题与正文，缺失则不可发布';

export interface EditTarget {
  mode: EditMode;
  /** edit / view：当前记录；copy：源记录；new：无 */
  id?: string;
}

interface Props {
  target: EditTarget;
  service: AgreementService;
  subscriptionTerms: boolean;
  onBack: () => void;
  /** 数据有变化（保存 / 发布）时通知列表刷新 */
  onSaved: () => void;
  /** 保存后切换为编辑该记录 */
  onSwitch: (target: EditTarget) => void;
}

const logColumns = [
  { title: '时间', dataIndex: 'time', width: 160 },
  { title: '操作人', dataIndex: 'operator', width: 100 },
  { title: '动作', dataIndex: 'action', width: 120 },
  {
    title: '备注',
    dataIndex: 'remark',
    render: (remark: string, log: AgreementLog) => {
      if (log.action === '取消发布') return remark;
      return remark
        .replace(/^由 (?:SV\d+|V[\d.]+) 复制而来$/, '基于已有版本新建')
        .replace(/^取代 V[\d.]+$/, '取代旧版本')
        .replace(/^被 V[\d.]+ 取代$/, '被新版本取代');
    },
  },
];

export default function EditView({
  target,
  service,
  subscriptionTerms,
  onBack,
  onSaved,
  onSwitch,
}: Props) {
  const {
    getAgreementDetail,
    getCopyAgreementForm,
    getNewAgreementForm,
    saveAgreementDraft,
    submitAgreement,
  } = service;
  const { message, modal } = App.useApp();
  const { mode, id } = target;
  const readOnly = mode === 'view';
  const [form, setForm] = useState<AgreementForm>();
  const [source, setSource] = useState<AgreementRelease>();
  const [logs, setLogs] = useState<AgreementLog[]>([]);
  const [tab, setTab] = useState<MainTab>('privacy');
  const [langs, setLangs] = useState<Record<MainTab, LangCode>>({
    privacy: 'zh-CN',
    service: 'zh-CN',
    popup: 'zh-CN',
  });
  const [saving, setSaving] = useState<'draft' | 'submit'>();

  useEffect(() => {
    let alive = true;
    (async () => {
      if (mode === 'new') {
        const f = await getNewAgreementForm();
        if (alive) setForm(f);
        return;
      }
      const detail = await getAgreementDetail(id!);
      const f = mode === 'copy' ? await getCopyAgreementForm(id!) : detail.form;
      if (!alive) return;
      setForm(f);
      setSource(detail.release);
      setLogs(detail.logs);
      const first =
        detail.release.langs.find((code) => LANGS.some((lang) => lang.code === code)) ?? 'zh-CN';
      setLangs({ privacy: first, service: first, popup: first });
    })();
    return () => {
      alive = false;
    };
  }, [mode, id, getAgreementDetail, getCopyAgreementForm, getNewAgreementForm]);

  if (!form) return <Spin style={{ display: 'block', margin: '80px auto' }} />;

  const set = (p: Partial<AgreementForm>) => setForm({ ...form, ...p });
  const setContent = (p: Partial<AgreementForm['content']>) =>
    set({ content: { ...form.content, ...p } });
  const setLang = (t: MainTab, l: LangCode) => setLangs((s) => ({ ...s, [t]: l }));

  const documentName = subscriptionTerms ? '订阅使用条款' : '协议';
  const titleText = {
    new: `新建${documentName}版本`,
    edit: `编辑${documentName}版本`,
    view: `${documentName}版本详情`,
    copy: '基于此版本新建',
  }[mode];
  const recordId = mode === 'edit' ? id : undefined;
  const remark = mode === 'copy' ? '基于已有版本新建' : '新建';

  const saveDraft = async () => {
    setSaving('draft');
    try {
      const row = await saveAgreementDraft(recordId, form, remark);
      message.success('已保存草稿');
      onSaved();
      // 新建 / 基于此版本新建：首次保存后转为编辑该草稿，后续保存不再重复建行
      if (!recordId) onSwitch({ mode: 'edit', id: row.id });
    } finally {
      setSaving(undefined);
    }
  };

  const submit = () => {
    if (subscriptionTerms) {
      const docs = form.content.service;
      if (!docs[langs.service].version.trim()) {
        message.error('订阅使用条款版本号不能为空');
        return;
      }
      const missing = missingDocumentLanguages(docs);
      if (missing.length) {
        setLang('service', missing[0].code);
        message.error(
          `订阅使用条款还有未填全的语言：${missing.map(({ label }) => label).join('、')}`,
        );
        return;
      }
      if (form.effType === 'SCHEDULED' && !dayjs(form.effectiveTime).isAfter(dayjs())) {
        message.error('定时生效时间须晚于当前时间');
        return;
      }
    }
    const err = subscriptionTerms ? null : validateForSubmit(form, langs);
    if (err) {
      setTab(err.tab);
      if (err.lang) setLang(err.tab, err.lang);
      message.error(err.message);
      return;
    }
    modal.confirm({
      title: '发布确认',
      width: 460,
      content: (
        <>
          <div>
            {subscriptionTerms && form.effType === 'IMMEDIATE'
              ? '确定立即发布此订阅使用条款版本？'
              : '确定提交发布此版本？提交后将进入「待生效」状态，不再可编辑。'}
          </div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {form.effType === 'IMMEDIATE'
              ? '本次为立即生效，提交后即刻向用户展示。'
              : `本次为定时生效，将于 ${form.effectiveTime} 自动向用户展示。`}
          </Typography.Text>
        </>
      ),
      okText: '确定发布',
      onOk: async () => {
        // 原型缺陷：copy 模式提交会把源（已发布 / 已失效）记录改为待生效。这里始终新建记录
        const row = await submitAgreement(recordId, form, remark);
        message.success(
          row.status === 'PUBLISHED'
            ? '已发布订阅使用条款'
            : `已提交发布，${row.effectiveTime} 生效`,
        );
        onSaved();
        onBack();
      },
    });
  };

  const languageOptions =
    readOnly && source?.langs.includes(LEGACY_LANG.code) ? [...LANGS, LEGACY_LANG] : LANGS;

  const tabItems = MAIN_TABS.map((t) => ({
    key: t.key,
    label: (
      <>
        {t.label}
        <span className={styles.tabStar}>*</span>
      </>
    ),
    children:
      t.key === 'popup' ? (
        <PopupPanel
          lang={langs.popup}
          languageOptions={languageOptions}
          onLangChange={(l) => setLang('popup', l)}
          popup={form.content.popup}
          readOnly={readOnly}
          onChange={(popup) => setContent({ popup })}
        />
      ) : (
        <>
          <LangTabs
            langs={languageOptions}
            value={langs[t.key]}
            onChange={(l) => setLang(t.key, l)}
            hint={LANG_HINT}
          />
          <DocPanel
            kind={t.key}
            lang={langs[t.key]}
            docs={form.content[t.key]}
            readOnly={readOnly}
            onChange={(docs) => setContent({ [t.key]: docs })}
          />
        </>
      ),
  }));

  return (
    <>
      <div className={styles.head}>
        <Typography.Link className={styles.back} onClick={onBack}>
          ← 返回列表
        </Typography.Link>
        <span className={styles.title}>{titleText}</span>
        <StatusTag
          variant="dot"
          lookup={AGREEMENT_STATUS}
          value={mode === 'new' ? 'DRAFT' : source?.status}
        />
        {!readOnly && (
          <div className={styles.actions}>
            <Button size="small" loading={saving === 'draft'} onClick={saveDraft}>
              保存草稿
            </Button>
            <Button size="small" type="primary" loading={saving === 'submit'} onClick={submit}>
              提交发布
            </Button>
          </div>
        )}
      </div>

      <Card title="基础信息">
        <div className={styles.grid}>
          <Field label="生效方式" required>
            <Radio.Group
              disabled={readOnly}
              value={form.effType}
              onChange={(e) => set({ effType: e.target.value })}
              options={[
                { label: '立即生效', value: 'IMMEDIATE' },
                { label: '定时生效', value: 'SCHEDULED' },
              ]}
            />
            {/* 原型为不可交互的展示框，重写为日期时间选择器 */}
            <span title={form.effType === 'IMMEDIATE' ? '「立即生效」无需选择生效时间' : undefined}>
              <DatePicker
                showTime={{ format: 'HH:mm' }}
                format={TIME_FORMAT}
                allowClear={false}
                style={{ minWidth: 150 }}
                disabled={readOnly || form.effType === 'IMMEDIATE'}
                value={form.effectiveTime ? dayjs(form.effectiveTime) : null}
                onChange={(d) => d && set({ effectiveTime: d.format(TIME_FORMAT) })}
              />
            </span>
          </Field>
        </div>
      </Card>

      {subscriptionTerms ? (
        <Card title="订阅使用条款">
          <LangTabs
            langs={languageOptions}
            value={langs.service}
            onChange={(lang) => setLang('service', lang)}
            hint={LANG_HINT}
          />
          <DocPanel
            kind="service"
            placeholder="请输入当前语言的订阅使用条款正文"
            lang={langs.service}
            docs={form.content.service}
            readOnly={readOnly}
            onChange={(service) => setContent({ service })}
          />
        </Card>
      ) : (
        <Card title="协议内容">
          <Tabs
            className={styles.tabs}
            activeKey={tab}
            onChange={(k) => setTab(k as MainTab)}
            items={tabItems}
          />
        </Card>
      )}

      {mode !== 'new' && (
        <Card title="操作日志">
          <DataTable<AgreementLog> columns={logColumns} dataSource={logs} pagination={false} />
        </Card>
      )}
    </>
  );
}
