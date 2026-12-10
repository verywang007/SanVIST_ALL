/** 打开 APP 自己的本地业务演示，不连接其他端。 */
export function openSharedBusiness(tab: 'bindings' | 'orders') {
  window.open(`http://127.0.0.1:5191/center.html?client=app&tab=${tab}`, '_blank', 'noopener');
}
