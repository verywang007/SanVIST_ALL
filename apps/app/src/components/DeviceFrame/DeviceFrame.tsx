import { AppTabBar } from '@/components/AppTabBar/AppTabBar';
import { activeAppTab } from '@/router/tabs';
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ToastProvider } from '@/components/Toast/Toast';
import styles from './DeviceFrame.module.css';

interface DeviceFrameProps {
  /** 页面作用域类名，如 "pg-login"；使用 kit.css 组件库的页面再加 "kit" */
  className: string;
  /** 页面右上角直接展示的原型演示操作 */
  demo?: ReactNode;
  /** 本页 Toast 默认停留时长 */
  toastDuration?: number;
  children: ReactNode;
}

/** 舞台 + 414×896 设备外框。每个页面最外层都用它包裹。 */
export function DeviceFrame({ className, demo, toastDuration, children }: DeviceFrameProps) {
  const showTabs=Boolean(activeAppTab(useLocation().pathname));
  // 嵌入时先隐藏辅助 UI，待工作台告知单端/同屏模式，避免首屏闪现工具栏。
  const [hidePrototypeTools,setHidePrototypeTools]=useState(()=>typeof window!=='undefined'&&window.top!==window);
  useEffect(()=>{
    if(window.top===window||!window.top)return;
    const receive=(event:MessageEvent)=>{
      if(event.source===window.top && /^http:\/\/(127\.0\.0\.1|localhost):5180$/.test(event.origin) && event.data?.type==='sanvist:prototype-ui' && typeof event.data.hidden==='boolean')setHidePrototypeTools(event.data.hidden);
    };
    window.addEventListener('message',receive);
    window.top.postMessage({type:'sanvist:prototype-ui-request'},'*');
    return()=>window.removeEventListener('message',receive);
  },[]);
  const tools=useRef<HTMLElement>(null);
  const [toolsHeight,setToolsHeight]=useState(34);
  useEffect(()=>{
    const element=tools.current;if(!element)return;
    const measure=()=>setToolsHeight(Math.ceil(element.getBoundingClientRect().height));
    measure();const observer=new ResizeObserver(measure);observer.observe(element);
    return()=>observer.disconnect();
  },[demo,hidePrototypeTools]);
  return (
    <div className={'stage ' + className + ' '+(hidePrototypeTools?styles.embedded:styles.withTools+(demo?' '+styles.withActions:''))} style={{'--tools-height':toolsHeight+'px'} as CSSProperties}>
      {!hidePrototypeTools&&<Link to="/" className={styles.dirLink}>场景目录</Link>}
      {!hidePrototypeTools&&demo&&<aside ref={tools} className={styles.tools} aria-label="原型辅助操作">{demo}</aside>}
      <div className={"device"+(showTabs?" "+styles.withTabs:"")}>
        <ToastProvider duration={toastDuration}>{children}<AppTabBar /></ToastProvider>
      </div>
    </div>
  );
}
