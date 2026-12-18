import { persistentMap, persistentRows, sharedStorage } from '@/unified/shared';
import { CURRENT_USER as CURRENT_PROFILE } from '@/config/app';
import dayjs from 'dayjs';
import { isBlankHtml } from '@/utils/html';
import { delay, exact, fuzzy, inRange, paginate } from '@/mock/utils';
import {
  agreementLogSeed,
  agreementSeed,
  POPUP_EN_TEXT,
  POPUP_ZH_TEXT,
  PRIVACY_EN_HTML,
  PRIVACY_ZH_HTML,
  SERVICE_EN_HTML,
  SERVICE_ZH_HTML,
} from '@/mock/general-config/agreement';
import { createSubscriptionTermsSamples } from '@/mock/general-config/subscription-terms';
import { LANGS, LEGACY_LANG, type LangCode } from './agreement-langs';
import type { ListFetcher } from '@/types/common';

/** 发布记录状态（值集 MYSANY.AGREEMENT_RELEASE_STATUS） */
export type AgreementStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'EXPIRED';
export type EffType = 'IMMEDIATE' | 'SCHEDULED';
/** 内容构成：P=隐私政策，S=用户服务协议，C=变更内容弹窗 */
export type ContentPart = 'P' | 'S' | 'C' | 'T';
export type DocKind = 'privacy' | 'service';

/** 协议发布记录（列表行） */
export interface AgreementRelease {
  id: string;
  /** 发布编号 */
  version: string;
  sites: string[];
  /** 已填写的语言 */
  langs: LangCode[];
  has: ContentPart[];
  status: AgreementStatus;
  effType: EffType;
  effectiveTime: string;
  expireTime: string;
  /** 触达人数 */
  totalUser: number;
  /** 同意人数 */
  agreeUser: number;
  publisher: string;
  created: string;
}

/** 隐私政策 / 用户服务协议某一语言的内容 */
export interface AgreementDoc {
  title: string;
  version: string;
  /** 富文本 HTML */
  body: string;
  /** 最后编辑时间，空表示未编辑 */
  editedAt: string;
}

export function missingDocumentLanguages(docs: Record<LangCode, AgreementDoc>) {
  return LANGS.filter(({ code }) => !docs[code].title.trim() || isBlankHtml(docs[code].body));
}

export interface PopupLang {
  title: string;
  /** 纯文本，可用 {{客服电话}} 占位 */
  body: string;
}

export interface AgreementContent {
  privacy: Record<LangCode, AgreementDoc>;
  service: Record<LangCode, AgreementDoc>;
  popup: { phone: string; langs: Record<LangCode, PopupLang> };
}

export interface AgreementLog {
  id: string;
  time: string;
  operator: string;
  action: string;
  remark: string;
}

/** 编辑视图表单 */
export interface AgreementForm {
  version: string;
  site: string;
  effType: EffType;
  /** YYYY-MM-DD HH:mm */
  effectiveTime: string;
  content: AgreementContent;
}

export interface AgreementDetail {
  release: AgreementRelease;
  form: AgreementForm;
  logs: AgreementLog[];
}

export interface AgreementQuery {
  version?: string;
  site?: string;
  status?: AgreementStatus;
  effectiveTime?: unknown;
  publisher?: string;
  [key: string]: unknown;
}

const CURRENT_USER = CURRENT_PROFILE.name;
/** 原型中「发布」未填生效时间时使用的默认生效时间 */
export const DEFAULT_EFFECTIVE_TIME = '2026-10-15 00:00';
const now = () => dayjs().format('YYYY-MM-DD HH:mm');

const DOC_TITLES: Record<DocKind, Partial<Record<LangCode, string>>> = {
  privacy: {
    'zh-CN': '隐私政策',
    'en-US': 'MG Live Privacy Policy',
    'id-ID': 'Kebijakan Privasi MG Live',
    'zh-TW': 'MG Live 隱私權政策',
  },
  service: {
    'zh-CN': '用户服务协议',
    'en-US': 'MG Live User Service Agreement',
    'id-ID': 'Perjanjian Layanan Pengguna MG Live',
    'zh-TW': 'MG Live 用戶服務協議',
  },
};
const DOC_BODIES: Record<DocKind, Partial<Record<LangCode, string>>> = {
  privacy: { 'zh-CN': PRIVACY_ZH_HTML, 'en-US': PRIVACY_EN_HTML },
  service: { 'zh-CN': SERVICE_ZH_HTML, 'en-US': SERVICE_EN_HTML },
};
const POPUP_TITLES: Partial<Record<LangCode, string>> = {
  'zh-CN': '更新提示',
  'en-US': 'Update Notice',
  'id-ID': 'Pemberitahuan Pembaruan',
  'zh-TW': '更新提示',
};
const POPUP_BODIES: Partial<Record<LangCode, string>> = {
  'zh-CN': POPUP_ZH_TEXT,
  'en-US': POPUP_EN_TEXT,
};

const byLang = <T>(fn: (code: LangCode) => T) =>
  Object.fromEntries([...LANGS, LEGACY_LANG].map((l) => [l.code, fn(l.code)])) as Record<
    LangCode,
    T
  >;

/** 隐私政策 / 用户服务协议的文档版本号（固定值，不随发布编号变化） */
const DOC_VERSIONS: Record<DocKind, string> = {
  privacy: 'V1.01',
  service: 'V.100',
};

/** 原型附录 A 的默认内容；原型中所有记录共用这一份，这里按记录各存一份 */
function defaultContent(saved?: AgreementContent): AgreementContent {
  const doc = (kind: DocKind) =>
    byLang<AgreementDoc>(
      (code) =>
        saved?.[kind][code] ?? {
          title: DOC_TITLES[kind][code] ?? '',
          version: DOC_VERSIONS[kind],
          body: DOC_BODIES[kind][code] ?? '',
          editedAt: code === 'zh-CN' ? '2026-09-29 18:02' : '',
        },
    );
  return {
    privacy: doc('privacy'),
    service: doc('service'),
    popup: {
      phone: saved?.popup.phone ?? '400-828-1088',
      langs: byLang(
        (code) =>
          saved?.popup.langs[code] ?? {
            title: POPUP_TITLES[code] ?? '',
            body: POPUP_BODIES[code] ?? '',
          },
      ),
    },
  };
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const filledLangs = (c: AgreementContent) =>
  LANGS.map((l) => l.code).filter(
    (code) =>
      c.privacy[code].title.trim() ||
      c.privacy[code].body.trim() ||
      c.service[code].title.trim() ||
      c.service[code].body.trim(),
  );

export function createAgreementService(
  storage: { rows: string; contents: string; logs: string },
  subscriptionTerms = false,
) {
  // 订阅使用条款复用单文档编辑字段，初始表单使用空白正文。
  const makeContent = (
    saved?: AgreementContent,
    sampleDocs?: Partial<Record<LangCode, AgreementDoc>>,
  ): AgreementContent => {
    if (!subscriptionTerms) return defaultContent(saved);
    const emptyDoc = () => ({ title: '', version: '', body: '', editedAt: '' });
    return {
      privacy: byLang(emptyDoc),
      service: byLang(
        (code) =>
          saved?.service[code] ??
          sampleDocs?.[code] ?? {
            ...emptyDoc(),
            title:
              code === 'zh-CN'
                ? '使用条款'
                : code === 'en-US'
                  ? 'Subscription Terms of Use'
                  : '',
            version: 'V1.0',
          },
      ),
      popup: { phone: '', langs: byLang(() => ({ title: '', body: '' })) },
    };
  };
  const contentParts: ContentPart[] = subscriptionTerms ? ['T'] : ['P', 'S', 'C'];
  const rowsCollection = persistentRows(
    storage.rows,
    subscriptionTerms ? [] : clone(agreementSeed),
  );
  const rows: AgreementRelease[] = rowsCollection.rows;
  const contents = persistentMap(
    storage.contents,
    new Map<string, AgreementContent>(rows.map((r) => [r.id, defaultContent()])),
  );
  const logs = persistentMap(
    storage.logs,
    new Map<string, AgreementLog[]>(
      subscriptionTerms ? [] : Object.entries(clone(agreementLogSeed)),
    ),
  );
  let seq = Date.now();

  let samplesInitialized = false;
  function initializeSubscriptionSamples() {
    const key = `${storage.rows}.samples-v1`;
    if (!subscriptionTerms || samplesInitialized || sharedStorage.getItem(key)) return;
    const samples = createSubscriptionTermsSamples(CURRENT_USER);
    for (const sample of samples) {
      if (rows.some(({ id }) => id === sample.row.id)) continue;
      contents.set(sample.row.id, makeContent(undefined, sample.documents));
      logs.set(sample.row.id, sample.logs);
      rows.push(sample.row);
    }
    sharedStorage.setItem(key, JSON.stringify(true));
    samplesInitialized = true;
  }

  function activateDueTerms() {
    if (!subscriptionTerms) return;
    const due = rows
      .filter((row) => row.status === 'SCHEDULED' && row.effectiveTime <= now())
      .sort(
        (a, b) => a.effectiveTime.localeCompare(b.effectiveTime) || Number(a.id) - Number(b.id),
      );
    for (const row of due) {
      for (const current of rows) {
        if (current.status === 'PUBLISHED' && current.sites[0] === row.sites[0]) {
          current.status = 'EXPIRED';
          current.expireTime = row.effectiveTime;
          addLog(current.id, '版本失效', `由 ${row.version} 取代`);
        }
      }
      row.status = 'PUBLISHED';
      addLog(row.id, '版本生效');
    }
  }

  const find = (id: string) => {
    const row = rows.find((r) => r.id === id);
    if (!row) throw new Error('记录不存在');
    return row;
  };
  const addLog = (id: string, action: string, remark = '—') => {
    const list = logs.get(id) ?? [];
    list.push({
      id: `${id}-${Date.now()}-${list.length}`,
      time: now(),
      operator: CURRENT_USER,
      action,
      remark,
    });
    logs.set(id, list);
  };

  /** 发布编号规则：SV + 年 + 月 + 日 + 当日 2 位自然数序号，如 SV2026101201 */
  const VERSION_PREFIX = subscriptionTerms ? 'ST' : 'SV';
  const VERSION_RE = new RegExp(`^${VERSION_PREFIX}(\\d{8})(\\d{2,})$`);
  /** 本次会话已发放但尚未落库的编号，避免未保存就再次新建时编号重复 */
  const issuedVersions = new Set<string>();

  /**
   * 生成下一个发布编号：`SV{YYYYMMDD}{NN}`。
   * 序号取「同一天」已有编号的最大值 +1（01、02…），跨天重新从 01 开始。
   */
  function nextVersion() {
    const day = dayjs().format('YYYYMMDD');
    const max = [...rows.map((r) => r.version), ...issuedVersions].reduce((m, v) => {
      const hit = VERSION_RE.exec(v);
      if (!hit || hit[1] !== day) return m;
      const n = Number(hit[2]);
      return n > m ? n : m;
    }, 0);
    const version = `${VERSION_PREFIX}${day}${String(max + 1).padStart(2, '0')}`;
    issuedVersions.add(version);
    return version;
  }

  const fetchAgreementList: ListFetcher<AgreementRelease, AgreementQuery> = async (q) => {
    await delay();
    initializeSubscriptionSamples();
    activateDueTerms();
    // 原型缺陷：查询不按条件过滤。这里按全部条件过滤
    const list = rows.filter(
      (r) =>
        fuzzy(r.version, q.version) &&
        (!q.site || r.sites.includes(q.site)) &&
        exact(r.status, q.status) &&
        inRange(r.effectiveTime || undefined, q.effectiveTime) &&
        fuzzy(r.publisher, q.publisher),
    );
    return paginate(list, q);
  };

  async function getAgreementDetail(id: string): Promise<AgreementDetail> {
    await delay(100);
    activateDueTerms();
    const release = find(id);
    return {
      release: { ...release },
      form: {
        version: release.version,
        site: release.sites[0] ?? '新加坡',
        effType: release.effType,
        effectiveTime: release.effectiveTime || DEFAULT_EFFECTIVE_TIME,
        content: clone(makeContent(contents.get(id))),
      },
      logs: [...(logs.get(id) ?? [])],
    };
  }

  /** 新建版本的初始表单：保留简体中文内容作为模板，其余语言正文清空（同原型） */
  async function getNewAgreementForm(): Promise<AgreementForm> {
    await delay(100);
    const version = nextVersion();
    const content = makeContent();
    [...LANGS, LEGACY_LANG].forEach(({ code }) => {
      if (code === 'zh-CN') return;
      content.privacy[code].body = '';
      content.service[code].body = '';
      content.popup.langs[code].body = '';
    });
    return {
      version,
      site: '新加坡',
      effType: 'SCHEDULED',
      effectiveTime: subscriptionTerms ? now() : DEFAULT_EFFECTIVE_TIME,
      content,
    };
  }

  /** 基于此版本新建：复制源记录全部内容，仅发布编号取新编号（文档版本号为固定值） */
  async function getCopyAgreementForm(sourceId: string): Promise<AgreementForm> {
    const { form } = await getAgreementDetail(sourceId);
    return {
      ...form,
      version: nextVersion(),
      effType: 'SCHEDULED',
      effectiveTime: subscriptionTerms ? now() : DEFAULT_EFFECTIVE_TIME,
    };
  }

  /** 写入表单；id 为空时新建草稿记录（新建 / 基于此版本新建只在保存时才落库） */
  function upsert(id: string | undefined, form: AgreementForm, remark: string) {
    let row: AgreementRelease;
    if (id) {
      row = find(id);
    } else {
      row = {
        id: String(++seq),
        version: form.version,
        sites: [form.site],
        langs: [],
        has: [...contentParts],
        status: 'DRAFT',
        effType: form.effType,
        effectiveTime: '',
        expireTime: '',
        totalUser: 0,
        agreeUser: 0,
        publisher: CURRENT_USER,
        created: now(),
      };
      rows.unshift(row);
      addLog(row.id, '创建草稿', remark);
    }
    Object.assign(row, {
      effType: form.effType,
      effectiveTime: form.effType === 'SCHEDULED' ? form.effectiveTime : row.effectiveTime,
      langs: filledLangs(form.content),
    });
    contents.set(row.id, clone(form.content));
    return row;
  }

  async function saveAgreementDraft(id: string | undefined, form: AgreementForm, remark = '新建') {
    await delay();
    if (subscriptionTerms && id && find(id).status !== 'DRAFT') throw new Error('仅草稿可编辑');
    return { ...upsert(id, form, remark) };
  }

  /** 提交发布（已通过页面校验）。原型中立即生效同样进入「待生效」，生效时间取提交时刻 */
  async function submitAgreement(id: string | undefined, form: AgreementForm, remark = '新建') {
    await delay();
    if (subscriptionTerms) {
      if (id && find(id).status !== 'DRAFT') throw new Error('仅草稿可提交发布');
      if (
        !form.content.service['zh-CN'].version.trim() ||
        missingDocumentLanguages(form.content.service).length
      ) {
        throw new Error('请填写订阅使用条款的版本号及各语言标题与正文');
      }
      if (form.effType === 'SCHEDULED' && !dayjs(form.effectiveTime).isAfter(dayjs())) {
        throw new Error('定时生效时间须晚于当前时间');
      }
    }
    const row = upsert(id, form, remark);
    row.status = 'SCHEDULED';
    row.langs = LANGS.map((l) => l.code);
    row.has = [...contentParts];
    row.effectiveTime = form.effType === 'IMMEDIATE' ? now() : form.effectiveTime;
    addLog(row.id, '提交发布', form.effType === 'IMMEDIATE' ? '立即生效' : '定时生效');
    activateDueTerms();
    return { ...row };
  }

  /** 列表「发布」：同原型，不校验直接进入待生效 */
  async function publishAgreement(id: string) {
    await delay();
    const row = find(id);
    row.status = 'SCHEDULED';
    row.effectiveTime = row.effectiveTime || DEFAULT_EFFECTIVE_TIME;
    addLog(id, '提交发布', '定时生效');
    return { ...row };
  }

  async function cancelAgreement(id: string, reason: string) {
    await delay();
    activateDueTerms();
    const row = find(id);
    if (subscriptionTerms && row.status !== 'SCHEDULED') throw new Error('此版本已生效');
    row.status = 'DRAFT';
    addLog(id, '取消发布', reason);
  }

  async function deleteAgreement(id: string) {
    await delay();
    if (subscriptionTerms && find(id).status !== 'DRAFT') throw new Error('仅草稿可删除');
    const idx = rows.findIndex((r) => r.id === id && r.status === 'DRAFT');
    if (idx >= 0) rows.splice(idx, 1);
    contents.delete(id);
  }

  return {
    fetchAgreementList,
    getAgreementDetail,
    getNewAgreementForm,
    getCopyAgreementForm,
    saveAgreementDraft,
    submitAgreement,
    publishAgreement,
    cancelAgreement,
    deleteAgreement,
  };
}

export type AgreementService = ReturnType<typeof createAgreementService>;

export const agreementService = createAgreementService({
  rows: 'admin.general-config.agreement.rows',
  contents: 'admin.agreement.contents',
  logs: 'admin.agreement.logs',
});
