import {getDemoCredentials} from '@/unified/shared';
/** 登录页中英文文案，原文取自原型 app.js 的 I18N。只有登录页需要切换语言，不引入 i18n 库。 */
export type LoginLang = 'en-US' | 'zh-CN';

export const LOGIN_LANGS: { key: LoginLang; label: string }[] = [
  { key: 'en-US', label: 'English' },
  { key: 'zh-CN', label: '简体中文' },
];

export const DEFAULT_LANG: LoginLang = 'zh-CN';

export const isLoginLang = (v: unknown): v is LoginLang => v === 'en-US' || v === 'zh-CN';

const en = {
  cancellationTitle: 'Account cancellation in progress',
  cancellationBody:
    'Your account is in the cancellation cooling-off period. You must withdraw the cancellation application before logging in.',
  cancellationDeadline:
    'Cooling-off period ends: 2026-12-12 09:15. Your account will no longer be able to log in once cancellation is complete.',
  cancellationWithdraw:
    'Withdraw the cancellation application here to restore access to your account.',
  withdrawCancellation: 'Withdraw cancellation',
  withdrawSuccess: 'Cancellation withdrawn. Your account is active again.',
  cancelLogin: 'Cancel login',
  label: 'English',
  htmlLang: 'en',
  scanTip: 'Scan qr code login more secure',
  tabPassword: 'Password Login',
  tabOtp: 'OTP Login',
  phEnter: 'Please enter',
  getCode: 'Get Code',
  agreePrivacy: 'I have read and acknowledged the ',
  agreeService: 'I have read and agree to the ',
  privacyPolicy: 'Privacy Policy',
  serviceAgreement: 'User Service Agreement',
  loginBtn: 'Login',
  noAccount: 'No account yet?',
  registerNow: 'Register now',
  needPhone: 'Please enter phone number',
  needAgree: 'Please agree to the Privacy Policy and the User Service Agreement.',
  openDoc: 'Open: ',
  badLogin: 'Incorrect account or password',
};

export type LoginText = typeof en;

const zh: LoginText = {
  cancellationTitle: '账号注销中',
  cancellationBody: '您的账号正处于注销冷静期，注销期间无法登录。',
  cancellationDeadline: '冷静期截止：2026-12-12 09:15。注销完成后，账号将停止登录。',
  cancellationWithdraw: '如需登录，请先撤销本次注销申请，恢复账号正常使用。',
  withdrawCancellation: '撤销注销',
  withdrawSuccess: '已撤销注销申请，账号已恢复正常使用',
  cancelLogin: '暂不登录',
  label: '简体中文',
  htmlLang: 'zh-CN',
  scanTip: '扫码登录更安全',
  tabPassword: '密码登录',
  tabOtp: '验证码登录',
  phEnter: '请输入',
  getCode: '获取验证码',
  agreePrivacy: '已阅读并知悉',
  agreeService: '已阅读并同意',
  privacyPolicy: '《隐私政策》',
  serviceAgreement: '《用户协议》',
  loginBtn: '登 录',
  noAccount: '还没有账号？',
  registerNow: '立即注册',
  needPhone: '请输入手机号',
  needAgree: '请先阅读并同意《隐私政策》和《用户协议》。',
  openDoc: '打开：',
  badLogin: '账号或密码不正确',
};

export const LOGIN_TEXT: Record<LoginLang, LoginText> = { 'en-US': en, 'zh-CN': zh };

/** 演示账号（原型写死） */
export const DEMO_ACCOUNT = { user:getDemoCredentials().account, pass:getDemoCredentials().password, code:getDemoCredentials().code };

/** 获取验证码倒计时秒数 */
export const OTP_COUNTDOWN = 60;
