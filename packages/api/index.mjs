/** 新模块使用的异步客户端。旧同步 service 兼容层位于各端 src/unified/shared.ts。 */
export function createClient({
  base = "http://127.0.0.1:5180",
  client = "app",
  context = () => ({}),
} = {}) {
  const session = crypto.randomUUID();
  async function post(path, body = {}) {
    const response = await fetch(base + "/api/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...context(), ...body, client, session }),
    });
    const result = await response.json();
    if (!response.ok)
      throw Object.assign(new Error(result.error), { status: response.status });
    return result;
  }
  return {
    post,
    action: (action, body = {}) => post("action", { action, ...body }),
    async state() {
      const response = await fetch(base + "/api/state");
      if (!response.ok) throw Error("读取共享数据失败");
      return response.json();
    },
  };
}
