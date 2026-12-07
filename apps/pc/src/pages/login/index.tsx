import CancellationContent from './components/CancellationContent';
import { authenticate } from '@/unified/shared';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { App, Button, Checkbox, Dropdown, Input, Modal } from 'antd';
import { CaretDownFilled, EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons';
import logo from '@/assets/sanvist-logo.png';
import qrCorner from '@/assets/login-qr-corner.png';
import DocModal from '@/components/DocModal';
import {
  getSettingsDoc,
  getThirdPartySdkDoc,
  type SettingsDocKey,
} from '@/services/common/agreements';
import {
  isAccountCancelling,
  withdrawAccountCancellation,
} from '@/services/common/login-cancellation';
import { pageTitle } from '@/config/app';
import { HOME_PATH } from '@/router/resolve';
import { STORAGE_KEYS, readText, writeText } from '@/utils/storage';
import { GlobeIcon, KeyIcon, UserIcon } from './components/icons';
import {
  DEFAULT_LANG,
  DEMO_ACCOUNT,
  LOGIN_LANGS,
  LOGIN_TEXT,
  OTP_COUNTDOWN,
  isLoginLang,
  type LoginLang,
} from './i18n';
import styles from './index.module.css';

type LoginTab = 'password' | 'otp';

const readLang = (): LoginLang => {
  const v = readText(STORAGE_KEYS.lang);
  return isLoginLang(v) ? v : DEFAULT_LANG;
};

/**
 * 登录页：语言切换、密码 / 验证码两种登录方式、两行独立协议勾选。
 * 首次进入时由路由级守卫（RequireConsent）重定向到独立的 Cookies 同意页（#/cookies-consent），
 * 选择完成后回到本页；之后只能在登录后的「设置」里修改。
 * 规格见 docs/page-specs/登录.md。
 */
// 独立场景模拟接口返回的账号状态，共用登录页以保持两种登录方式一致。
export default function Login({
  accountStatus = 'active',
}: {
  accountStatus?: 'active' | 'cancelling';
}) {
  const [cancellationOpen, setCancellationOpen] = useState(() => new URLSearchParams(window.location.hash.split('?')[1]).get('cancellation') === '1' && isAccountCancelling('', 'active'));
  useEffect(() => {
    const openCancellation = () => setCancellationOpen(true);
    window.addEventListener('sanvist:cancellation', openCancellation);
    return () => window.removeEventListener('sanvist:cancellation', openCancellation);
  }, []);
  const navigate = useNavigate();
  const { message, modal } = App.useApp();

  const [lang, setLang] = useState<LoginLang>(readLang);
  const t = LOGIN_TEXT[lang];

  const [tab, setTab] = useState<LoginTab>('password');
  const [username, setUsername] = useState(DEMO_ACCOUNT.user);
  const [password, setPassword] = useState(DEMO_ACCOUNT.pass);
  const [phone, setPhone] = useState(DEMO_ACCOUNT.user);
  const [code, setCode] = useState(DEMO_ACCOUNT.code);
  const [agreePrivacy, setAgreePrivacy] = useState(true);
  const [agreeService, setAgreeService] = useState(true);

  const [countdown, setCountdown] = useState(0);
  const timer = useRef<number>();

  useEffect(() => {
    document.title = pageTitle(accountStatus === 'cancelling' ? '登录-注销中' : '登录');
  }, [accountStatus]);

  // 与原型一致：语言写入 mysany_lang（含首次进入），并同步 <html lang>
  useEffect(() => {
    writeText(STORAGE_KEYS.lang, lang);
    document.documentElement.lang = LOGIN_TEXT[lang].htmlLang;
    return () => {
      document.documentElement.lang = 'zh-CN';
    };
  }, [lang]);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const fieldsFilled =
    tab === 'password'
      ? username.trim() !== '' && password.trim() !== ''
      : phone.trim() !== '' && code.trim() !== '';
  const canSubmit = fieldsFilled && agreePrivacy && agreeService;

  // 原型用 alert() 提示错误，这里统一改为全局提示（与站内其他提示一致）
  const getCode = () => {
    if (!phone.trim()) {
      message.warning(t.needPhone);
      return;
    }
    message.success('演示验证码：'+DEMO_ACCOUNT.code);
    setCountdown(OTP_COUNTDOWN);
    timer.current = window.setInterval(() => {
      setCountdown((n) => {
        if (n <= 1) window.clearInterval(timer.current);
        return n - 1;
      });
    }, 1000);
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSubmit) return;
    if (!agreePrivacy || !agreeService) {
      message.warning(t.needAgree);
      return;
    }
    try {authenticate(tab==='password'?'password':'otp',tab==='password'?username.trim():phone.trim(),tab==='password'?password:code);}
    catch(error){message.error(error instanceof Error?error.message:t.badLogin);return;}
    if (isAccountCancelling(tab === 'password' ? username.trim() : phone.trim(), accountStatus)) {
      setCancellationOpen(true);
      return;
    }
    navigate(HOME_PATH);
  };

  const [doc, setDoc] = useState<SettingsDocKey | null>(null);

  const agreeLine = (
    checked: boolean,
    onChange: (v: boolean) => void,
    prefix: string,
    docName: string,
    key: SettingsDocKey,
  ) => (
    <Checkbox
      className={styles.agreeLine}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    >
      {prefix}
      <span
        className={styles.link}
        onClick={(e) => {
          // 点协议名只打开协议，不切换勾选
          e.preventDefault();
          e.stopPropagation();
          setDoc(key);
        }}
      >
        {docName}
      </span>
    </Checkbox>
  );

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          overlayClassName={styles.langMenu}
          menu={{
            items: LOGIN_LANGS.map((l) => ({ key: l.key, label: l.label })),
            selectable: true,
            selectedKeys: [lang],
            onClick: ({ key }) => setLang(key as LoginLang),
          }}
        >
          <span className={styles.lang} tabIndex={0}>
            <GlobeIcon />
            <span>{t.label}</span>
            <CaretDownFilled className={styles.langCaret} />
          </span>
        </Dropdown>
      </div>

      <div className={styles.content}>
        <div className={styles.card}>
          {/* 二维码角标：原型无扫码登录功能，仅展示 */}
          <div className={styles.qr} title="Scan qr code login">
            <img alt="qr login" src={qrCorner} />
          </div>
          <div className={styles.qrTip}>{t.scanTip}</div>

          <div className={styles.logo}>
            <img src={logo} alt="SANVIST" />
          </div>

          <div className={styles.tabs}>
            {(['password', 'otp'] as LoginTab[]).map((k) => (
              <div
                key={k}
                className={k === tab ? `${styles.tab} ${styles.tabActive}` : styles.tab}
                onClick={() => setTab(k)}
              >
                <span>{k === 'password' ? t.tabPassword : t.tabOtp}</span>
                <i className={styles.tabBar} />
              </div>
            ))}
          </div>

          <form onSubmit={submit} autoComplete="off" noValidate>
            {/* 切换方式不清空另一种方式的输入 */}
            <div hidden={tab !== 'password'}>
              <Input
                className={styles.input}
                variant="borderless"
                prefix={<UserIcon />}
                placeholder={t.phEnter}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onPressEnter={() => submit()}
              />
              <Input.Password
                className={styles.input}
                variant="borderless"
                prefix={<KeyIcon />}
                placeholder={t.phEnter}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onPressEnter={() => submit()}
                iconRender={(visible) => (visible ? <EyeOutlined /> : <EyeInvisibleOutlined />)}
              />
            </div>
            <div hidden={tab !== 'otp'}>
              <Input
                className={styles.input}
                variant="borderless"
                prefix={<UserIcon />}
                placeholder={t.phEnter}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onPressEnter={() => submit()}
              />
              <Input
                className={styles.input}
                variant="borderless"
                prefix={<KeyIcon />}
                placeholder={t.phEnter}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onPressEnter={() => submit()}
                suffix={
                  <button
                    type="button"
                    className={styles.codeBtn}
                    disabled={countdown > 0}
                    onClick={getCode}
                  >
                    {countdown > 0 ? `${countdown}s` : t.getCode}
                  </button>
                }
              />
            </div>

            <div className={styles.spacer} />

            {/* 两行协议各自独立勾选；顺序：隐私协议在上 */}
            <div className={styles.agreements}>
              {agreeLine(agreePrivacy, setAgreePrivacy, t.agreePrivacy, t.privacyPolicy, 'privacy')}
              {agreeLine(
                agreeService,
                setAgreeService,
                t.agreeService,
                t.serviceAgreement,
                'service',
              )}
            </div>

            <Button
              type="primary"
              htmlType="submit"
              block
              disabled={!canSubmit}
              className={styles.submit}
            >
              {t.loginBtn}
            </Button>
          </form>

          <div className={styles.register}>
            <span>{t.noAccount}</span>
            {/* 原型未实现注册 */}
            <span className={styles.link}>{t.registerNow}</span>
          </div>
        </div>
      </div>
      <Modal
        title={t.cancellationTitle}
        open={cancellationOpen}
        centered
        width={680}
        styles={{body:{maxHeight:'70vh',overflowY:'auto'}}}
        destroyOnHidden
        maskClosable={false}
        onCancel={() => setCancellationOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setCancellationOpen(false)}>
            {t.cancelLogin}
          </Button>,
          <Button
            key="withdraw"
            type="primary"
            onClick={() => modal.confirm({
              title:'确认撤销注销申请？',
              content:'撤销后本次注销流程终止，账号恢复正常使用，后续注销及到期删除任务取消。',
              okText:'确认撤销',cancelText:'继续注销',
              onOk:()=>{try{withdrawAccountCancellation(tab==='password'?username.trim():phone.trim());setCancellationOpen(false);message.success(t.withdrawSuccess);navigate(HOME_PATH);}catch(error){message.error((error as Error).message);}},
            })}
          >
            {t.withdrawCancellation}
          </Button>,
        ]}
      >
        {cancellationOpen&&<CancellationContent/>}
      </Modal>
      <DocModal
        doc={doc ? getSettingsDoc(doc) : null}
        relatedDoc={doc === 'privacy' ? getThirdPartySdkDoc() : undefined}
        backText="返回"
        onBack={() => setDoc(null)}
      />
    </div>
  );
}
