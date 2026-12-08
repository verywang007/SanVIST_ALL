import '../AccountCancellation/AccountCancellation.css';
import './views/CancellationOrders.css';
import { CancellationOrdersView } from './views/CancellationOrdersView';
import type { ReactNode } from 'react';
import { ChevronLeft } from '@/components/icons';
import type { SubView } from './data';
import { Empty } from './parts';
import { CookieDetailView, CookieSettingsView } from './views/CookieViews';
import { ProfileView } from './views/ProfileView';
import {
  AddrView,
  BindView,
  DocView,
  FeedbackView,
  HelpView,
  MallView,
  ReportView,
  SelfServiceView,
  WarnView,
} from './views/ServiceViews';
import { PrivacySettingsView } from './views/PrivacySettingsView';
import { SettingsView } from './views/SettingsView';
import { TenantImpact } from '../AccountCancellation/parts';
import { ACCOUNT_TENANTS } from '../AccountCancellation/data';

function renderBody(view: SubView): ReactNode {
  switch (view.k) {
    case 'cancellation-orders': return <CancellationOrdersView />;
    case 'tenant-management': return <TenantImpact tenants={ACCOUNT_TENANTS} showMetadata={false} />;
    case 'orders': return <CancellationOrdersView type={view.orderType} />;
    case 'privacy-settings':
      return <PrivacySettingsView />;
    case 'setting':
      return <SettingsView />;
    case 'cookies':
      return <CookieSettingsView />;
    case 'cookie-detail':
      return <CookieDetailView category={view.category ?? 'necessary'} />;
    case 'profile':
      return <ProfileView />;
    case 'help':
      return <HelpView />;
    case 'sdk-list':
    case 'privacy':
    case 'terms':
      return <DocView kind={view.k} />;
    case 'bind':
      return <BindView />;
    case 'warn':
      return <WarnView />;
    case 'report':
      return <ReportView />;
    case 'mall':
      return <MallView />;
    case 'addr':
      return <AddrView />;
    case 'feedback':
      return <FeedbackView />;
    case 'self':
      return <SelfServiceView />;
    case 'empty':
      return <Empty txt={view.empty || '暂无数据'} sub={view.sub} />;
  }
}

/** 二级页：覆盖底部 Tab 的全屏页，右侧推入 */
export function SubPage({ view, onBack }: { view: SubView; onBack: () => void }) {
  return (
      <div className={'subpage' + (view.white ? ' is-white' : '') + (view.k === 'cancellation-orders' || view.k === 'tenant-management' ? ' pg-cancel cancel-app cancellation-precheck' : '')}>
      <div className={'sub-hd' + (view.left ? ' is-left' : '')}>
        <button className="sub-back" onClick={onBack} aria-label="返回">
          <ChevronLeft />
        </button>
        <span className="sub-title">{view.t}</span>
        {!view.left && <span className="sub-right">{view.right || ''}</span>}
      </div>
      <div
        className={view.k === 'cancellation-orders' || view.k === 'tenant-management' ? 'cancel-main' : 'scroll' + (view.k === 'cookies' ? ' cookie-settings-scroll' : '')}
        style={{ display: 'flex', flexDirection: 'column' }}
      >
        {view.k === 'tenant-management' ? <div className="cancel-scroll fade-in"><TenantImpact tenants={ACCOUNT_TENANTS} showMetadata={false} /></div> : renderBody(view)}
      </div>
    </div>
  );
}
