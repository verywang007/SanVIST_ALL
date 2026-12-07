import CancellationSms from '@/pages/CancellationSms';
import CancellationData from '@/pages/CancellationSms/DataClaim';
import DevicesPage from '@/pages/Devices';
import SystemPermissionPage from '@/pages/SystemPermissions';
import AuditPage from '@/pages/Audit';
import DeviceWarningsPage from '@/pages/DeviceWarnings';
import type { ReactElement } from 'react';
import AccountCancellationPage from '@/pages/AccountCancellation';
import AdsPage from '@/pages/Ads';
import DirectoryPage from '@/pages/Directory';
import HomePage from '@/pages/Home';
import LoginPage from '@/pages/Login';
import MinePage from '@/pages/Mine';
import PolicyConsentPage from '@/pages/PolicyConsent';
import PrivacyUpdatePage from '@/pages/PrivacyUpdate';
import type { RouteGroup } from './groups';
import { PATHS } from './paths';

/* =========================================================
   路由表
   ---------------------------------------------------------
   新增页面：在 pages/ 下建目录 → 在 PATHS 加路径 → 在这里登记。
   group / entry 会显示在场景目录里，说明页面在真实 APP 中的位置。
   ========================================================= */

export type { RouteGroup } from './groups';

export interface AppRoute {
  path: string;
  title: string;
  group: RouteGroup;
  /** 在真实 APP 中如何进入该页面 */
  entry: string;
  /** 浏览器地址栏颜色 */
  themeColor: string;
  element: ReactElement;
}

export const ROUTES: AppRoute[] = [
  {path:PATHS.cancellationSms,title:'注销完成短信',group:'账号注销',entry:'注销完成后发送的短信：点击领取链接，验证手机号与验证码',themeColor:'#f5f6f8',element:<CancellationSms/>},
  {path:PATHS.cancellationData,title:'注销后业务数据领取',group:'账号注销',entry:'短信链接 → 手机号及验证码核验 → 租户业务数据下载（需有效领取凭证）',themeColor:'#f5f6f8',element:<CancellationData/>},
  {path:PATHS.devices,title:'设备',group:'设备与审核',entry:'底部 Tab 设备：全站统一入口',themeColor:'#ffffff',element:<DevicesPage/>},
  { path: PATHS.wirelessPermission, title: '无线数据授权', group: '授权弹窗', entry: 'APP 首次使用无线数据时的系统授权弹窗', themeColor: '#C9CCD4', element: <SystemPermissionPage key="wireless" kind="wireless" /> },
  { path: PATHS.notificationPermission, title: '发送通知授权', group: '授权弹窗', entry: 'APP 首次申请通知权限', themeColor: '#C9CCD4', element: <SystemPermissionPage key="notifications" kind="notifications" /> },
  { path: PATHS.trackingPermission, title: '其他 App 活动追踪授权', group: '授权弹窗', entry: 'APP 首次申请跨 App 与网站活动追踪权限', themeColor: '#C9CCD4', element: <SystemPermissionPage key="tracking" kind="tracking" /> },
  { path: PATHS.audit, title: '审核', group: '设备与审核', entry: '底部 Tab 审核', themeColor: '#ffffff', element: <AuditPage /> },
  { path: PATHS.deviceWarnings, title: '设备预警', group: '设备与审核', entry: '我 → 设备预警；设备搜索、日期和类型筛选', themeColor: '#ffffff', element: <DeviceWarningsPage /> },
  {
    path: PATHS.login,
    title: '登录',
    group: '登录与首页',
    entry: 'APP 启动且未登录；无 Cookie 授权时先弹出 Cookie 授权，授权完成前账号 / 密码入口锁定',
    themeColor: '#ffffff',
    element: <LoginPage />,
  },
  {
    path: PATHS.home,
    title: '首页',
    group: '登录与首页',
    entry: '登录成功 / 底部 Tab「首页」',
    themeColor: '#4F89FF',
    element: <HomePage />,
  },
  {
    path: PATHS.mine,
    title: '我的',
    group: '我的与设置',
    entry: '底部 Tab「我」',
    themeColor: '#F1F2F4',
    element: <MinePage />,
  },
  {
    path: PATHS.cancellation,
    title: '注销申请',
    group: '账号注销',
    entry: '注销前工单全部处理完成 → 注销申请；冷静期内登录后直接进入冷静期详情',
    themeColor: '#FFFFFF',
    element: <AccountCancellationPage />,
  },
  {
    path: PATHS.privacyUpdate,
    title: '协议更新提示',
    group: '隐私与协议',
    entry: '无页面入口：APP 启动时检测到协议版本变更后强制弹出',
    themeColor: '#ffffff',
    element: <PrivacyUpdatePage />,
  },
  {
    path: PATHS.policyConsent,
    title: '协议同意（分场景）',
    group: '隐私与协议',
    entry: '无页面入口：老用户已登录 / 老用户登录失效（跳转登录页）时，按同意记录分别处理（?scenario=）',
    themeColor: '#ffffff',
    element: <PolicyConsentPage />,
  },
  {
    path: PATHS.ads,
    title: '个性化推荐授权',
    group: '授权弹窗',
    entry: '无页面入口：APP 首次启动时的系统授权弹窗',
    themeColor: '#C9CCD4',
    element: <AdsPage />,
  },
];

export const DIRECTORY_ROUTE: AppRoute = {
  path: PATHS.directory,
  title: '场景目录',
  group: '登录与首页',
  entry: '原型入口',
  themeColor: '#E9EAEE',
  element: <DirectoryPage />,
};
