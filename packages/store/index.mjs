/** SSE 失联后由浏览器自动重连；每次通知后获取服务端最新状态。 */
export function subscribe(
  client,
  onState,
  onError = () => {},
  base = "http://127.0.0.1:5180",
) {
  const events = new EventSource(base + "/api/events");
  let version = 0;
  events.onmessage = async () => {
    const current = ++version;
    try {
      const state = await client.state();
      if (current === version) onState(state);
    } catch (error) {
      onError(error);
    }
  };
  events.onerror = onError;
  return () => {
    version++;
    events.close();
  };
}
