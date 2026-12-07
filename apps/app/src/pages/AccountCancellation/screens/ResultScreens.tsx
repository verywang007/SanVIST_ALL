import DataExport from '@/components/DataExport';
import { buildTimeline } from '@/flows/cancellation';
import { formatDateTime, type CancelRecord } from '@/mock/cancellation';

function Timeline({ record }: { record: CancelRecord }) {
  return (
    <div className="timeline-card">
      <div className="timeline-title">申请进度</div>
      {buildTimeline(record).map((item, i) => (
        <div
          className={'timeline-item' + (item.done ? ' done' : '') + (item.current ? ' current' : '')}
          key={i}
        >
          <span className="timeline-dot" />
          <div className="timeline-copy">
            <strong>{item.title}</strong>
            <p>{item.note}</p>
          </div>
          <span className="timeline-time">{item.time}</span>
        </div>
      ))}
    </div>
  );
}

/** 冷静期详情：状态卡 + 时间线 + 申请信息 */
export function DetailScreen({
  record,
  countdown,
  onExit,
  onWithdraw,
}: {
  record: CancelRecord;
  countdown: string;
  onExit: () => void;
  onWithdraw: () => void;
}) {
  return (
    <>
      <div className="cancel-scroll fade-in">
        <div className="status-card cooling cooling-summary">
          <div className="cooling-summary-head">
            <div className="cooling-summary-title">
              <h2>注销中</h2>
              <span className="status-pill"><i />冷静期</span>
            </div>
            <div className="countdown">{countdown}<small>后生效</small></div>
          </div>
          <p>
            {record.source === 'MANUAL' ? '客服代为申请。' : ''}
            冷静期内可下载数据或撤销注销，正常业务访问暂停。
            冷静期内可下载数据，<strong className="cooling-deadline-inline">结束后数据将匿名化处理且不可恢复</strong>。
          </p>
        </div>
        <DataExport />
        <Timeline record={record} />
        <div className="detail-card">
          <div className="detail-head">申请详情</div>
          <div className="detail-row">
            <span>申请单号</span>
            <strong>{record.no}</strong>
          </div>
          <div className="detail-row">
            <span>申请时间</span>
            <strong>{formatDateTime(record.applyTime)}</strong>
          </div>
          <div className="detail-row">
            <span>申请方式</span>
            <strong>{record.source === 'MANUAL' ? '客服代为申请' : '本人申请'}</strong>
          </div>
          {record.tenantContact && (
            <div className="detail-row">
              <span>验证手机</span>
              <strong>{record.tenantContact}</strong>
            </div>
          )}
          <div className="detail-row">
            <span>注销原因</span>
            <strong>{record.reason}</strong>
          </div>
          <div className="detail-row">
            <span>冷静期截止</span>
            <strong>{formatDateTime(record.coolingEnd)}</strong>
          </div>
        </div>
      </div>
      <div className="cancel-foot equal-actions">
        <button className="cancel-btn outline" onClick={onExit}>
          退出应用
        </button>
        <button className="cancel-btn outline" onClick={onWithdraw}>
          撤销申请
        </button>
      </div>
    </>
  );
}
