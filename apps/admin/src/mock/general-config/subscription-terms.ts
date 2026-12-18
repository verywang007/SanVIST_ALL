import dayjs from 'dayjs';
import type {
  AgreementDoc,
  AgreementLog,
  AgreementRelease,
} from '@/services/general-config/agreement';
import type { LangCode } from '@/services/general-config/agreement-langs';

export function createSubscriptionTermsSamples(publisher: string) {
  const today = dayjs().startOf('day');
  const date = (days: number) => today.add(days, 'day').format('YYYY-MM-DD 09:00');
  const samples = [
    { status: 'DRAFT', created: date(-1), effectiveTime: '', expireTime: '', revision: 4 },
    {
      status: 'SCHEDULED',
      created: date(-2),
      effectiveTime: date(30),
      expireTime: '',
      revision: 3,
    },
    {
      status: 'PUBLISHED',
      created: date(-15),
      effectiveTime: date(-14),
      expireTime: '',
      revision: 2,
    },
    {
      status: 'EXPIRED',
      created: date(-60),
      effectiveTime: date(-59),
      expireTime: date(-14),
      revision: 1,
    },
  ] as const;

  return samples.map(({ revision, ...sample }) => {
    const row: AgreementRelease = {
      ...sample,
      id: `subscription-terms-demo-${revision}`,
      version: `ST${dayjs(sample.created).format('YYYYMMDD')}90`,
      sites: ['新加坡（演示）'],
      langs: ['zh-CN', 'en-US'],
      has: ['T'],
      effType: 'SCHEDULED',
      totalUser: 0,
      agreeUser: 0,
      publisher,
    };
    const logs: AgreementLog[] = [];
    const log = (time: string, action: string, remark = '演示数据') =>
      logs.unshift({
        id: `${row.id}-${logs.length + 1}`,
        time,
        operator: publisher,
        action,
        remark,
      });
    log(row.created, '创建草稿');
    if (row.effectiveTime) log(row.created, '提交发布', `定时生效：${row.effectiveTime}`);
    if (row.status === 'PUBLISHED' || row.status === 'EXPIRED') log(row.effectiveTime, '版本生效');
    if (row.expireTime) log(row.expireTime, '版本失效', '被新版本取代');

    const doc = (title: string, body: string): AgreementDoc => ({
      title,
      body,
      version: `V1.${revision - 1}`,
      editedAt: row.created,
    });
    const documents: Partial<Record<LangCode, AgreementDoc>> = {
      'zh-CN': doc(
        '订阅使用条款（示例）',
        '<p>本示例介绍订阅服务的使用范围、订阅期限和续订管理。您可以在订阅设置中查看当前方案及到期时间。</p>',
      ),
      'en-US': doc(
        'Subscription Terms of Use (Sample)',
        '<p>This sample covers access, subscription duration, and renewal. View your plan and expiry date in subscription settings.</p>',
      ),
    };
    return { row, logs, documents };
  });
}
