/** 本地原型兼容层：保留旧 service 的同步签名，写入成功后才返回；无静默离线成功。 */
const api = 'http://127.0.0.1:5180';
const client = 'pc';
const session = crypto.randomUUID();
let context: { tenant: string; role: string; offset: number; user?: string } = {
  tenant: 'personal',
  role: 'auto',
  offset: 0,
};
const cache = new Map<string, { value: unknown; revision: number }>();
let enabled = location.protocol !== 'file:';
let epoch = 0;
type DemoCredentials = {userId:string;account:string;password:string;code:string};
let credentials:DemoCredentials={userId:'demo-user',account:'',password:'',code:''};
export const getDemoCredentials=()=>credentials;
export function authenticate(mode:'password'|'otp',account:string,secret:string):void{
 const result=call('auth/login',{mode,account,...(mode==='password'?{password:secret}:{code:secret})}) as {context:typeof context;epoch:number};
 context=result.context;epoch=result.epoch;cache.clear();window.dispatchEvent(new Event('sanvist:authenticated'));
}
export const sharedContext = () => context;
export function switchTenant(tenant: string): void {
  context = call('context', { tenant }) as typeof context;
  cache.clear();
}

export const simulatedNow = () => new Date(Date.now() + context.offset);
function problem(message: string): never {
  window.dispatchEvent(new CustomEvent('sanvist:error', { detail: message }));
  throw new Error(message);
}
function call(path: string, body: Record<string, unknown>): unknown {
  if (!enabled) {
    // 静态预览离线：读已在 sharedRead 返回种子；写/动作不持久化，返回空结构避免交互崩溃。
    return path === 'action' ? {} : { value: null, revision: 0 };
  }
  const request = new XMLHttpRequest();
  try {
    request.open('POST', api + '/api/' + path, false);
    request.setRequestHeader('Content-Type', 'application/json');
    request.send(
      JSON.stringify({ tenant: context.tenant, role: context.role, client, session, epoch, ...body }),
    );
  } catch {
    return problem('无法连接本地数据服务，变更未保存');
  }
  const data = JSON.parse(request.responseText) as { error?: string };
  if (request.status >= 400) { if(request.status===409)remoteRefresh();return problem(data.error || '保存失败'); }
  return data;
}
export function sharedRead<T>(key: string, fallback: T): T {
  if (!enabled) return structuredClone(fallback);
  try {
    let record = cache.get(key);
    if (!record) {
      record = call('storage', { op: 'read', key }) as { value: unknown; revision: number };
      cache.set(key, record);
    }
    if (!record.revision) {
      record = call('storage', { op: 'init', key, value: fallback }) as {
        value: unknown;
        revision: number;
      };
      cache.set(key, record);
    }
    return structuredClone((record.value ?? fallback) as T);
  } catch {
    // 静态预览/服务暂不可达：读失败回退内置种子，不中断页面渲染。
    return structuredClone(fallback);
  }
}
export function sharedWrite(key: string, value: unknown): void {
  const previous =
    cache.get(key) ??
    (call('storage', { op: 'read', key }) as { value: unknown; revision: number });
  const record = call('storage', { op: 'write', key, value, revision: previous.revision }) as {
    value: unknown;
    revision: number;
  };
  cache.set(key, record);
}
export function sharedAction(action: string, body: Record<string, unknown> = {}): unknown {
  const result = call('action', { action, ...body });
  cache.clear();
  return result;
}
export const sharedStorage = {
  getItem(key: string): string | null {
    const value = sharedRead<unknown>(key, null);
    return value === null ? null : JSON.stringify(value);
  },
  setItem(key: string, value: string) {
    sharedWrite(key, JSON.parse(value));
  },
  removeItem(key: string) {
    sharedWrite(key, null);
  },
};
export function persistentRows<T extends object>(key: string, seed: T[]) {
  let rows = sharedRead(key, seed);
  const save = () => sharedWrite(key, rows);
  const proxies = new WeakMap<object, object>();
  const wrap = <V extends object>(value: V): V => {
    if (proxies.has(value)) return proxies.get(value) as V;
    const proxy = new Proxy(value, {
      get(target, property, receiver) {
        if (
          Array.isArray(target) &&
          ['push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse'].includes(
            String(property),
          )
        )
          return (...args: unknown[]) => {
            const before = structuredClone(rows);
            const method = Reflect.get(target, property) as (...a: unknown[]) => unknown;
            const result = method.apply(target, args);
            try {
              save();
            } catch (error) {
              rows = before;
              throw error;
            }
            return result;
          };
        const v = Reflect.get(target, property, receiver);
        return v && typeof v === 'object' ? wrap(v as object) : v;
      },
      set(target, property, value) {
        const before = Reflect.get(target, property);
        Reflect.set(target, property, value);
        try {
          save();
        } catch (error) {
          Reflect.set(target, property, before);
          throw error;
        }
        return true;
      },
    });
    proxies.set(value, proxy);
    return proxy;
  };
  return {
    rows: wrap(rows),
    replace(value: T[]) {
      sharedWrite(key, value);
      rows = JSON.parse(JSON.stringify(value)) as T[];
      return wrap(rows);
    },
  };
}
export function persistentMap<K extends string, V>(key: string, seed: Map<K, V>): Map<K, V> {
  const entries = sharedRead<[K, V][]>(key, [...seed]);
  const map = new Map<K, V>(entries);
  const original = map.set.bind(map);
  map.set = (k, v) => {
    const next = new Map(map);
    next.set(k, v);
    sharedWrite(key, [...next]);
    original(k, v);
    return map;
  };
  map.delete = (k) => {
    const next = new Map(map);
    const done = next.delete(k);
    sharedWrite(key, [...next]);
    Map.prototype.delete.call(map, k);
    return done;
  };
  return map;
}
type CancellationState = {user:string;revision:number;status:string};
let cancellationVersion = '';
function syncCancellation(next: CancellationState | undefined, user = context.user || 'demo-user') {
  if (!next || next.user !== user) return false;
  const version = `${user}:${next.revision}:${next.status}`;
  if (next.status !== 'COOLING') { cancellationVersion = version; return false; }
  cache.clear();
  if (version !== cancellationVersion) {
    cancellationVersion = version;
    const target = '#/login?cancellation=1';
    if (location.hash !== target && !/^#\/cancellation-(email|download)(?:[?]|$)/.test(location.hash)) location.replace(target);
    window.dispatchEvent(new Event('sanvist:cancellation'));
  }
  return true;
}
let scheduled = false;
function remoteRefresh() {
  if (scheduled) return;
  scheduled = true;
  // 保留路由；输入期间稍后同步，避免清空正在编辑的表单。
  const refresh = () => {
    if (document.activeElement?.matches('input,textarea,select,[contenteditable=true]')) {
      setTimeout(refresh, 500);
      return;
    }
    location.reload();
  };
  setTimeout(refresh, 200);
}
export async function initializeShared(): Promise<void> {
  // 将实际路由同步给工作台；iframe 的 src 不会随内部导航更新。
  if (window.top && window.top !== window) {
    const reportLocation = () => window.top?.postMessage({type:'sanvist:location',url:window.location.href}, '*');
    window.addEventListener('hashchange', reportLocation);
    window.addEventListener('popstate', reportLocation);
    for (const method of ['pushState', 'replaceState'] as const) {
      const original = window.history[method];
      window.history[method] = function (...args: Parameters<History['pushState']>) {
        original.apply(this, args);
        reportLocation();
      };
    }
    window.addEventListener('message', (event: MessageEvent) => {
      if (event.source === window.top && /^http:\/\/(127\.0\.0\.1|localhost):5180$/.test(event.origin) && event.data?.type === 'sanvist:location-request') reportLocation();
    });
    reportLocation();
  }

  if (!enabled) return;
  try {
    const response = await fetch(api + '/api/context');
    if (!response.ok) throw Error('连接失败');
    const state = (await response.json()) as { context: typeof context; epoch: number; credentials?:DemoCredentials; cancellation?:CancellationState };
    if(state.credentials)credentials=state.credentials;
    context = state.context;
    epoch = state.epoch;
    syncCancellation(state.cancellation);
  } catch {
    // 静态预览降级：本地数据中心不可达时不阻断页面挂载，使用内置示例种子数据渲染；写入与跨端联动不可用。
    enabled = false;
    const note = document.createElement('div');
    note.id = 'sanvist-offline-note';
    note.style.cssText =
      'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:99998;background:#fff7e6;color:#874d00;border:1px solid #ffd591;padding:8px 16px;border-radius:8px;font:13px/1.5 system-ui;max-width:92vw;box-shadow:0 2px 8px rgba(0,0,0,.08)';
    note.textContent = '静态预览模式：展示内置示例数据，保存与跨端联动不可用。';
    note.onclick = () => note.remove();
    document.body.append(note);
  }
  window.addEventListener('sanvist:error', (event) => {
    let el = document.getElementById('sanvist-error');
    if (!el) {
      el = document.createElement('div');
      el.id = 'sanvist-error';
      el.setAttribute('role', 'alert');
      el.style.cssText =
        'position:fixed;bottom:16px;left:16px;z-index:99999;background:#a12525;color:white;padding:16px;max-width:90vw;border-radius:8px;cursor:pointer';
      el.onclick = () => el?.remove();
      document.body.append(el);
    }
    el.textContent = (event as CustomEvent<string>).detail;
  });
  type Update = { source: string; context: typeof context; epoch: number; credentials?:DemoCredentials; cancellation?:CancellationState };
  const consume = (next: Update) => {
    // 独立领取页自行轮询任务，业务通知不得刷新并丢失已验证凭证。
    if(/^#\/cancellation-download(?:[?]|$)/.test(location.hash))return;
    if (syncCancellation(next.cancellation, next.context.user || 'demo-user')) return;
    if (next.source === 'initial') return;
    if (
      next.source !== session ||
      next.epoch !== epoch ||
      next.context.tenant !== context.tenant ||
      next.context.role !== context.role ||
      next.context.offset !== context.offset
    )
      remoteRefresh();
  };
  const trustedOrigin=(origin:string)=>/^http:\/\/(127\.0\.0\.1|localhost):518[0-3]$/.test(origin);
  if(window.top && window.top!==window){
    window.addEventListener('message',(event:MessageEvent)=>{
      if(event.source===window.top && trustedOrigin(event.origin) && event.data?.type==='sanvist:event')consume(event.data.payload as Update);
    });
    // 仅发送订阅请求；由顶层窗口按请求者的确切 origin 转发业务通知。
    window.top.postMessage({type:'sanvist:subscribe'},'*');
  }else{
    const subscribers=new Map<Window,{origin:string}>();
    window.addEventListener('message',(event:MessageEvent)=>{
      if(event.data?.type==='sanvist:subscribe' && trustedOrigin(event.origin) && event.source && event.source!==window)subscribers.set(event.source as Window,{origin:event.origin});
    });
    const events=new EventSource(api+'/api/events');
    events.onmessage=event=>{
      const update=JSON.parse(event.data) as Update;
      for(const[target,{origin}]of subscribers){try{target.postMessage({type:'sanvist:event',payload:update},origin);}catch{subscribers.delete(target);}}
      consume(update);
    };
    window.addEventListener('pagehide',()=>events.close(),{once:true});
  }
}
