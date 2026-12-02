import { PATHS } from './paths';
export const APP_TABS = [
 {key:'home',label:'首页',path:PATHS.home},
 {key:'devices',label:'设备',path:PATHS.devices},
 {key:'audit',label:'审核',path:PATHS.audit},
 {key:'mine',label:'我',path:PATHS.mine},
] as const;
export function activeAppTab(pathname:string) {
 return APP_TABS.find(tab=>tab.path===pathname)?.key;
}
