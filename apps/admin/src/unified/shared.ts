/** 本地原型兼容层：保留旧 service 的同步签名，写入成功后才返回；无静默离线成功。 */
const api = 'http://127.0.0.1:5180';
const client = 'admin';
const session = crypto.randomUUID();
let context: { tenant: string; role: string; offset: number; user?: string } = {
  tenant: 'personal',
  role: 'auto',
  offset: 0,
};
const cache = new Map<string, { value: unknown; revision: number }>();
let enabled = location.protocol !== 'file:';
let epoch = 0;
export const sharedContext = () => context;
export const simulatedNow = () => new Date(Date.now() + context.offset);
function problem(message: string): never {
  window.dispatchEvent(new CustomEvent('sanvist:error', { detail: message }));
  throw new Error(message);
}
function call(path: string, body: Record<string, unknown>): unknown {
  if (!enabled) return problem('统一数据服务不可用，请通过 npm run dev 启动 SanVIST');
  const request = new XMLHttpRequest();
  try {
    request.open('POST', api + '/api/' + path, false);
    request.setRequestHeader('Content-Type', 'application/json');
    request.send(
      JSON.stringify({ ...body, tenant: context.tenant, role: context.role, client, session, epoch }),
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
  if (!enabled) return;
  try {
    const response = await fetch(api + '/api/state');
    if (!response.ok) throw Error('连接失败');
    const state = (await response.json()) as { context: typeof context; epoch: number };
    context = state.context;
    epoch = state.epoch;
  } catch {
    enabled = false;
    document.body.innerHTML =
      '<p style="padding:32px;font:16px system-ui">本地数据中心未启动。请在 SanVIST 目录运行 npm run dev，然后刷新。</p>';
    throw Error('数据中心未启动');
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
  const events = new EventSource(api + '/api/events');
  events.onmessage = (event) => {
    const next = JSON.parse(event.data) as {
      source: string;
      context: typeof context;
      epoch: number;
    };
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
}
