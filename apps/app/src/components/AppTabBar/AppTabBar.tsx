import { Link, useLocation } from 'react-router-dom';
import { APP_TABS, activeAppTab } from '@/router/tabs';
import styles from './AppTabBar.module.css';

function TabIcon({name}:{name:typeof APP_TABS[number]['key']}) {
 return <svg viewBox="0 0 24 24" aria-hidden="true" fill={name==='home'?'currentColor':'none'} stroke={name==='home'?'none':'currentColor'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
  {name==='home'&&<path d="M12 3.1l8.4 7.1c.3.3.1.8-.3.8H19v8.4c0 .8-.6 1.4-1.4 1.4h-3.1v-5.2h-5V20.8H6.4c-.8 0-1.4-.6-1.4-1.4V11H3.9c-.4 0-.6-.5-.3-.8L12 3.1z"/>}
  {name==='devices'&&<><path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><path d="M8.4 8.6L12 11.6l3.6-3M12 11.6v4.6"/></>}
  {name==='audit'&&<><circle cx="12" cy="6.8" r="3.2"/><path d="M6.6 20.2v-2.6c0-2 2.4-3.6 5.4-3.6s5.4 1.6 5.4 3.6v2.6z"/></>}
  {name==='mine'&&<><circle cx="12" cy="7.4" r="3.6"/><path d="M4.6 20.4c0-3.6 3.3-6 7.4-6s7.4 2.4 7.4 6"/></>}
 </svg>;
}
/** APP 主导航只在 DeviceFrame 挂载一次，页面不再各自维护跳转。 */
export function AppTabBar() {
 const {pathname}=useLocation();const active=activeAppTab(pathname);
 if(!active)return null;
 return <nav className={styles.bar} aria-label="主导航">{APP_TABS.map(tab=><Link key={tab.key} to={tab.path} className={styles.item+(active===tab.key?' '+styles.active:'')} aria-current={active===tab.key?'page':undefined}><TabIcon name={tab.key}/><span>{tab.label}</span></Link>)}</nav>;
}
