import { Button, Form, Input } from 'antd-mobile';
import { useState } from 'react';
import { Helmet } from '@umijs/max';
import { login } from '@/services/user/api';
import {
  startLoginEnroll,
  verifyLoginTotp,
} from '@/services/mfa/mfaFactors';
import styles from './h5.module.css';

interface LoginFormValues {
  username: string;
  password: string;
}

type MfaState =
  | { mode: null }
  | { mode: 'required'; factorId: number }
  | { mode: 'setup'; enroll: Mfa.EnrollStart; factorId: number };

const MFA_REQUIRED = 'MFA-TOTP-REQUIRED';
const MFA_SETUP = 'MFA-TOTP-SETUP-REQUIRED';

/** 只接受站内相对路径，避免 redirect 参数造成开放重定向 */
function resolveRedirect(candidate?: string | null): string {
  if (!candidate?.startsWith('/') || candidate.startsWith('//')) {
    return '';
  }
  return candidate;
}

const DEFAULT_REDIRECT = '/';

export default function H5LoginPage() {
  const [submitting, setSubmitting] = useState(false);
  const [mfa, setMfa] = useState<MfaState>({ mode: null });
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const queryRedirect = resolveRedirect(
    typeof window === 'undefined'
      ? ''
      : new URLSearchParams(window.location.search).get('redirect'),
  );

  // React 19 下 antd-mobile 的命令式 Toast.show() 会调用已移除的
  // unmountComponentAtNode，导致弹窗抛错；改用页面内受控错误提示。
  const showError = (message?: string) => {
    setErrorMessage(message || '操作失败，请重试');
  };

  const finish = (redirectUrl?: string) => {
    // §15.1 响应 data 为 SavedRequest 地址；空串表示无 SavedRequest，
    // 回退到 URL 上的 redirect，再回退到首页。
    window.location.href = redirectUrl!;
  };

  const handleFinish = async (values: LoginFormValues) => {
    setSubmitting(true);
    setErrorMessage('');
    try {
      // 登录页自己处理业务错误码，跳过全局 errorHandler 的 toast
      const result = await login(
        { ...values, type: 'account' },
        { skipErrorHandler: true },
      );
      const redirectUrl = (result as { data?: string | null } | undefined)?.data;
      finish(redirectUrl ?? '');
    } catch (error: any) {
      const errorCode = error?.info?.errorCode as string | undefined;
      const data = error?.info?.data as unknown;
      if (errorCode === MFA_REQUIRED) {
        const factorId = typeof data === 'number' ? data : Number(data);
        if (Number.isFinite(factorId) && factorId > 0) {
          setMfa({ mode: 'required', factorId });
          setCode('');
          return;
        }
      }
      if (errorCode === MFA_SETUP) {
        try {
          const res = await startLoginEnroll(
            { type: 'TOTP' },
            { skipErrorHandler: true },
          );
          const enroll = (res as { data?: Mfa.EnrollStart } | undefined)?.data;
          if (enroll?.factorId) {
            setMfa({ mode: 'setup', enroll, factorId: enroll.factorId });
            setCode('');
            return;
          }
        } catch (enrollError: any) {
          showError(
            enrollError?.info?.errorMessage || enrollError?.message || '获取绑定信息失败',
          );
          return;
        }
      }
      showError(error?.info?.errorMessage || error?.message || '登录失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async () => {
    if (!/^\d{6}$/.test(code)) {
      showError('请输入 6 位动态码');
      return;
    }
    if (mfa.mode === null) return;

    setVerifying(true);
    setErrorMessage('');
    try {
      const res = await verifyLoginTotp(
        {
          factorId: mfa.factorId,
          code,
          enroll: mfa.mode === 'setup',
        },
        { skipErrorHandler: true },
      );
      const redirectUrl = (res as { data?: string | null } | undefined)?.data;
      finish(redirectUrl ?? '');
    } catch (error: any) {
      showError(error?.info?.errorMessage || error?.message || '验证码错误');
    } finally {
      setVerifying(false);
    }
  };

  if (mfa.mode !== null) {
    return (
      <div className={styles.wrap}>
        <Helmet>
          <title>二次验证 - TFlow</title>
        </Helmet>
        <div className={styles.brand}>
          <img className={styles.logo} src="/auth-server/logo.svg" alt="TFlow" />
          <h1 className={styles.title}>二次验证</h1>
          <p className={styles.subtitle}>
            {mfa.mode === 'setup'
              ? '首次登录需要绑定验证器'
              : '请输入验证器中的 6 位动态码'}
          </p>
        </div>

        <div className={styles.mfaCard}>
          {errorMessage && <div className={styles.error}>{errorMessage}</div>}
          {mfa.mode === 'setup' && (
            <div className={styles.mfaHint}>
              <div>请使用 Authenticator 扫描下面的密钥，或手动录入：</div>
              <div className={styles.secret}>{mfa.enroll.secret || '—'}</div>
              {mfa.enroll.otpauthUri && (
                <div className={styles.secret}>{mfa.enroll.otpauthUri}</div>
              )}
            </div>
          )}

          <Input
            className={styles.codeInput}
            placeholder="6 位动态码"
            value={code}
            onChange={setCode}
            maxLength={6}
            inputMode="numeric"
            clearable
          />

          <Button
            block
            color="primary"
            size="large"
            loading={verifying}
            disabled={!/^\d{6}$/.test(code)}
            onClick={handleVerify}
          >
            验证并登录
          </Button>
          <Button
            block
            fill="none"
            size="large"
            className={styles.mfaBack}
            onClick={() => {
              setMfa({ mode: null });
              setErrorMessage('');
            }}
          >
            返回
          </Button>
        </div>

        <div className={styles.footer}>TFlow · 移动端</div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <Helmet>
        <title>TFlow · 登录</title>
      </Helmet>
      <div className={styles.brand}>
        <img className={styles.logo} src="/auth-server/logo.svg" alt="TFlow" />
        <h1 className={styles.title}>TFlow</h1>
        <p className={styles.subtitle}>流程与表单一体化平台</p>
      </div>

      {errorMessage && <div className={styles.error}>{errorMessage}</div>}

      <Form
        className={styles.form}
        layout="horizontal"
        onFinish={handleFinish}
        footer={
          <Button
            className={styles.submit}
            block
            type="submit"
            color="primary"
            size="large"
            loading={submitting}
          >
            登录
          </Button>
        }
      >
        <Form.Item
          name="username"
          label="账号"
          rules={[{ required: true, message: '请输入账号' }]}
        >
          <Input placeholder="请输入账号" clearable autoComplete="username" />
        </Form.Item>
        <Form.Item
          name="password"
          label="密码"
          rules={[{ required: true, message: '请输入密码' }]}
        >
          <Input
            type="password"
            placeholder="请输入密码"
            clearable
            autoComplete="current-password"
          />
        </Form.Item>
      </Form>

      <p className={styles.hint}>忘记密码请联系管理员重置。</p>

      <div className={styles.footer}>TFlow · 移动端</div>
    </div>
  );
}
