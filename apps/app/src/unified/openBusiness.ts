/** 公共业务统一交给顶层工作台展示，独立 APP 则打开工作台。 */
export function openSharedBusiness(tab: 'bindings' | 'orders') {
  if (window.top && window.top !== window) {
    window.top.postMessage({type:'sanvist:open-business',tab}, 'http://127.0.0.1:5180');
  } else {
    window.open(`http://127.0.0.1:5180/?view=shared&tab=${tab}`, '_blank', 'noopener');
  }
}
