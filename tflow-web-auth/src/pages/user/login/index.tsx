import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { LoginForm, ProFormText } from '@ant-design/pro-components';
import { FormattedMessage, Helmet, SelectLang, useIntl } from '@umijs/max';
import { App } from 'antd';
import { createStyles } from 'antd-style';
import React, { useState } from 'react';
import { Footer } from '@/components';
import { login } from '@/services/user/api';
import Settings from '../../../../config/defaultSettings';
import LoginMfaModal, { type LoginMfaMode } from './components/LoginMfaModal';

/** 只接受站内相对路径，避免 redirect 参数造成开放重定向 */
const resolveRedirect = (candidate?: string | null) => candidate


const useStyles = createStyles(({ token }) => {
  return {
    lang: {
      width: 42,
      height: 42,
      lineHeight: '42px',
      position: 'fixed',
      right: 16,
      borderRadius: token.borderRadius,
      ':hover': {
        background: token.colorBgTextHover,
      },
    },
    container: {
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflow: 'auto',
      backgroundImage:
        "url('https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/V-_oS6r-i7wAAAAAAAAAAAAAFl94AQBr')",
      backgroundSize: '100% 100%',
    },
  };
});

const Lang = () => {
  const { styles } = useStyles();

  return (
    <div className={styles.lang} data-lang>
      {SelectLang && <SelectLang />}
    </div>
  );
};

type MfaState =
  | { mode: null }
  | { mode: 'required'; factorId: number }
  | { mode: 'setup' };

const Login: React.FC = () => {
  const { styles } = useStyles();
  const { message } = App.useApp();
  const intl = useIntl();
  const queryRedirect = resolveRedirect(
    new URLSearchParams(window.location.search).get('redirect'),
  );

  // 二步验证弹窗状态：'idle' 时不渲染 modal；其它情况由 LoginMfaModal 处理 UI/IO
  const [mfa, setMfa] = useState<MfaState>({ mode: null });

  const handleSubmit = async (values: User.LoginParams) => {
    // 登录 / MFA verify 返回的业务错误码虽然 HTTP 200 + success:false，
    // 但全局 response interceptor 的 errorThrower 仍会把它包装成 BizError 抛出。
    // 这里用 skipErrorHandler 阻止全局 toast，由本组件按 err.info.errorCode 决定
    // 是直接跳转还是弹出二步验证 modal。
    let result: { data?: string | null } | undefined;
    try {
      result = await login(
        { ...values, type: 'account' },
        { skipErrorHandler: true },
      );
    } catch (err: any) {
      const code = err?.info?.errorCode as string | undefined;
      const data = err?.info?.data as unknown;
      if (code === 'MFA-TOTP-REQUIRED') {
        // API.md §1.3：data 字段直接是 BOUND TOTP 因子的 factorId
        const factorId = typeof data === 'number' ? data : Number(data);
        if (Number.isFinite(factorId) && factorId > 0) {
          setMfa({ mode: 'required', factorId });
          return;
        }
        await message.error(
          intl.formatMessage({
            id: 'pages.login.mfa.requiredError',
            defaultMessage: '需要 TOTP 二次验证',
          }),
        );
        return;
      }
      if (code === 'MFA-TOTP-SETUP-REQUIRED') {
        // 用户未绑定 TOTP：弹 §15.2 enroll modal
        setMfa({ mode: 'setup' });
        return;
      }
      // 其它业务错误（密码错等）：把后端 errorMessage 透出
      const fallback = err?.info?.errorMessage || err?.message;
      if (fallback) await message.error(fallback);
      return;
    }
    // success:true 路径
    await message.success(
      intl.formatMessage({
        id: 'pages.login.success',
        defaultMessage: '登录成功！',
      }),
    );
    window.location.href =
      resolveRedirect(result?.data) || queryRedirect || '/';
  };

  const handleMfaSuccess = (redirectUri: string) => {
    setMfa({ mode: null });
    // §15.1 响应 data 为 SavedRequest URL；空串表示无 SavedRequest，回主页
    window.location.href = resolveRedirect(redirectUri) || queryRedirect || '/';
  };

  const handleMfaClose = () => {
    setMfa({ mode: null });
  };

  return (
    <div className={styles.container}>
      <Helmet>
        <title>
          {intl.formatMessage({
            id: 'menu.login',
            defaultMessage: '登录页',
          })}
          {Settings.title && ` - ${Settings.title}`}
        </title>
      </Helmet>
      <Lang />
      <div
        style={{
          flex: '1',
          padding: '32px 0',
        }}
      >
        <LoginForm
          contentStyle={{
            minWidth: 280,
            maxWidth: '75vw',
          }}
          logo={<img alt="TFlow" src="/auth-server/logo.svg" />}
          title={Settings.title}
          subTitle={intl.formatMessage({
            id: 'pages.layouts.userLayout.title',
          })}
          onFinish={async (values) => {
            await handleSubmit(values as User.LoginParams);
          }}
        >
          <ProFormText
            name="username"
            fieldProps={{
              size: 'large',
              prefix: <UserOutlined />,
            }}
            placeholder={intl.formatMessage({
              id: 'pages.login.username.placeholder',
              defaultMessage: '用户名: admin or user',
            })}
            rules={[
              {
                required: true,
                message: (
                  <FormattedMessage
                    id="pages.login.username.required"
                    defaultMessage="请输入用户名!"
                  />
                ),
              },
            ]}
          />
          <ProFormText.Password
            name="password"
            fieldProps={{
              size: 'large',
              prefix: <LockOutlined />,
            }}
            placeholder={intl.formatMessage({
              id: 'pages.login.password.placeholder',
              defaultMessage: '密码: ant.design',
            })}
            rules={[
              {
                required: true,
                message: (
                  <FormattedMessage
                    id="pages.login.password.required"
                    defaultMessage="请输入密码！"
                  />
                ),
              },
            ]}
          />
        </LoginForm>
        <LoginMfaModal
          open={mfa.mode !== null}
          mode={(mfa.mode ?? 'required') as LoginMfaMode}
          factorId={mfa.mode === 'required' ? mfa.factorId : undefined}
          onSuccess={handleMfaSuccess}
          onClose={handleMfaClose}
        />{' '}
      </div>
      <Footer />
    </div>
  );
};

export default Login;
