/** 当前原型会话中已撤销注销的账号；刷新后重置，便于重复评审独立场景。 */
const withdrawnAccounts = new Set<string>();

export function isAccountCancelling(account: string, initialStatus: 'active' | 'cancelling') {
  return initialStatus === 'cancelling' && !withdrawnAccounts.has(account);
}

/** 登录身份校验通过后才能调用；真实对接时替换为撤销注销接口。 */
export function withdrawAccountCancellation(account: string): void {
  withdrawnAccounts.add(account);
}
