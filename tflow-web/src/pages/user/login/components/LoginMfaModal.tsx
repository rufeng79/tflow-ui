import { CopyOutlined } from '@ant-design/icons';
import { FormattedMessage, useIntl } from '@umijs/max';
import type { InputRef } from 'antd';
import { App, Form, Input, Modal, Space, Spin, Typography } from 'antd';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useRef, useState } from 'react';
import { startLoginEnroll, verifyLoginTotp } from '@/services/mfa/mfaFactors';

const { Paragraph, Text } = Typography;

export type LoginMfaMode = 'required' | 'setup';

type Props = {
  open: boolean;
  /** REQUIRED: 用户已绑定 TOTP，BOUND factorId 由 §1.3 error.data 提供
   *  SETUP:   用户未绑定 TOTP，先调 §15.2 enroll 拿 PENDING factorId + otpauthUri */
  mode: LoginMfaMode;
  /** REQUIRED 步必填；SETUP 步忽略（由 modal 内部 enroll 自取） */
  factorId?: number;
  /** verify 成功后的回调（业务侧负责跳转 / 提示） */
  onSuccess: (redirectUri: string) => void;
  onClose: () => void;
};

/**
 * 登录流程二步验证弹窗（API.md §1.3 / §15.1 / §15.2）。
 *
 *  - mode='required'：用户已绑定 TOTP，factorId 来自 /api/login 响应 data；
 *    弹窗打开即直接等待用户输入 6 位码，submit 调 §15.1 verify（enroll=false）。
 *  - mode='setup'：用户未绑定 TOTP；弹窗打开先调 §15.2 enroll 拿 PENDING factorId +
 *    otpauthUri + secret，渲染二维码；submit 调 §15.1 verify（enroll=true），
 *    把"激活 + 二次校验"合一。
 *
 * 成功响应 (§15.1) data 为 SavedRequest URL（无 SavedRequest 时为 ''）；
 * 回调 onSuccess(redirectUri) 由父组件负责跳转（`window.location.href` 或刷新当前页）。
 *
 * mock 不真校验 TOTP 动态码，输入任意 6 位数字即可通过。
 */
const LoginMfaModal: React.FC<Props> = ({
  open,
  mode,
  factorId,
  onSuccess,
  onClose,
}) => {
  const intl = useIntl();
  const { message } = App.useApp();
  const [form] = Form.useForm<{ code: string }>();
  const codeInputRef = useRef<InputRef>(null);
  const [enrollData, setEnrollData] = useState<Mfa.EnrollStart | null>(null);
  const [loadingEnroll, setLoadingEnroll] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // SETUP 模式打开时自动调 §15.2 enroll 拿 challenge；enroll 完成后聚焦输入框
  useEffect(() => {
    if (!open || mode !== 'setup') return;
    let cancelled = false;
    setEnrollData(null);
    form.resetFields();
    setLoadingEnroll(true);
    (async () => {
      try {
        const res = await startLoginEnroll({ type: 'TOTP' });
        if (!cancelled) {
          setEnrollData(res.data);
          // enroll 完成 → 输入框从 disabled 切到可用，DOM 渲染后再聚焦
          requestAnimationFrame(() => codeInputRef.current?.focus());
        }
      } catch {
        // 全局已提示
      } finally {
        if (!cancelled) setLoadingEnroll(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, mode, form]);

  // REQUIRED 模式打开时立即聚焦输入框
  useEffect(() => {
    if (!open || mode !== 'required') return;
    form.resetFields();
    requestAnimationFrame(() => codeInputRef.current?.focus());
  }, [open, mode, form]);

  const handleVerify = async () => {
    let code: string;
    try {
      ({ code } = await form.validateFields());
    } catch {
      return;
    }
    // 计算当前 submit 用的 factorId + enroll 标志
    let activeEnroll = false;
    let activeFactorId = factorId;
    if (mode === 'setup') {
      if (!enrollData?.factorId) return;
      activeFactorId = enrollData.factorId;
      activeEnroll = true;
    } else if (activeFactorId == null) {
      return;
    }
    setVerifying(true);
    try {
      // §15.1 成功响应 data 为 SavedRequest URL；失败由 errorThrower 包装成 BizError 抛出，
      // skipErrorHandler:true 让本组件自己处理错误提示而非走全局 toast。
      const res = await verifyLoginTotp(
        { factorId: activeFactorId, code, enroll: activeEnroll },
        { skipErrorHandler: true },
      );
      const redirectUri = (res as { data?: string }).data ?? '';
      message.success(
        intl.formatMessage({
          id: 'pages.login.success',
          defaultMessage: '登录成功！',
        }),
      );
      onSuccess(redirectUri);
    } catch (err: any) {
      const msg = err?.info?.errorMessage || err?.message;
      message.error(
        msg ||
          intl.formatMessage({
            id: 'pages.login.mfa.codeInvalid',
            defaultMessage: '验证码错误',
          }),
      );
    } finally {
      setVerifying(false);
    }
  };

  const title = intl.formatMessage({
    id:
      mode === 'setup'
        ? 'pages.login.mfa.setupTitle'
        : 'pages.login.mfa.requiredTitle',
    defaultMessage:
      mode === 'setup' ? '绑定 TOTP 验证器' : '请输入 TOTP 动态码',
  });

  const hint = intl.formatMessage({
    id:
      mode === 'setup'
        ? 'pages.login.mfa.setupHint'
        : 'pages.login.mfa.requiredHint',
    defaultMessage:
      mode === 'setup'
        ? '使用 Authenticator 扫描下方二维码，或手动输入密钥。'
        : '请打开 Authenticator 应用，输入当前显示的 6 位动态码。',
  });

  const codeDisabled = mode === 'setup' && (loadingEnroll || !enrollData);
  const okDisabled = verifying || codeDisabled;

  return (
    <Modal
      title={title}
      open={open}
      onCancel={onClose}
      destroyOnHidden
      mask={{ closable: false }}
      confirmLoading={verifying}
      okButtonProps={{ disabled: okDisabled }}
      onOk={handleVerify}
      okText={intl.formatMessage({
        id: 'pages.login.mfa.submit',
        defaultMessage: '验证并登录',
      })}
      cancelText={intl.formatMessage({
        id: 'common.cancel',
        defaultMessage: '取消',
      })}
    >
      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Text type="secondary">{hint}</Text>

        {mode === 'setup' && (
          <>
            {loadingEnroll ? (
              <div style={{ textAlign: 'center', padding: 24 }}>
                <Spin />
              </div>
            ) : enrollData ? (
              <div style={{ textAlign: 'center' }}>
                {enrollData.otpauthUri ? (
                  <QRCodeSVG
                    value={enrollData.otpauthUri}
                    size={180}
                    level="M"
                  />
                ) : null}
              </div>
            ) : null}
            {enrollData?.secret && (
              <div>
                <Text type="secondary">
                  <FormattedMessage
                    id="pages.login.mfa.secretLabel"
                    defaultMessage="密钥（Base32）"
                  />
                </Text>
                <Paragraph
                  copyable={{
                    icon: [
                      <CopyOutlined key="copy" />,
                      <CopyOutlined key="copied" />,
                    ],
                    tooltips: [
                      intl.formatMessage({
                        id: 'common.copy',
                        defaultMessage: '复制',
                      }),
                      intl.formatMessage({
                        id: 'common.copied',
                        defaultMessage: '已复制',
                      }),
                    ],
                  }}
                  style={{ marginBottom: 0, fontFamily: 'monospace' }}
                >
                  {enrollData.secret}
                </Paragraph>
              </div>
            )}
          </>
        )}

        <Form form={form} layout="vertical" requiredMark={false}>
          <Form.Item
            name="code"
            label={intl.formatMessage({
              id: 'pages.login.mfa.codeLabel',
              defaultMessage: '6 位动态码',
            })}
            rules={[
              {
                required: true,
                message: intl.formatMessage({
                  id: 'pages.login.mfa.codeRequired',
                  defaultMessage: '请输入 6 位动态码',
                }),
              },
              {
                pattern: /^\d{6}$/,
                message: intl.formatMessage({
                  id: 'pages.login.mfa.codeInvalid',
                  defaultMessage: '验证码错误',
                }),
              },
            ]}
          >
            <Input
              ref={codeInputRef}
              placeholder="123456"
              maxLength={6}
              inputMode="numeric"
              style={{ width: '100%' }}
              disabled={codeDisabled}
            />
          </Form.Item>
        </Form>
      </Space>
    </Modal>
  );
};

export default LoginMfaModal;
