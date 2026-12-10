import { FormattedMessage, useIntl } from '@umijs/max';
import { Alert, App, Form, Input, Modal, Space, Spin, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { unbind, unbindSendCode } from '@/services/mfa/mfaFactors';

const { Text } = Typography;

type Props = {
  open: boolean;
  factorType: Mfa.FactorType;
  /** EMAIL/PHONE 时展示：验证码将发往的目标 */
  target?: string;
  onClose: () => void;
  onSuccess: () => void;
};

/**
 * 解绑 MFA 因子 modal。两步流程：
 *  1) 打开 → 调 /unbind/send-code：TOTP 不真发码，仅记录；EMAIL/PHONE 模拟发送
 *  2) 用户输入 6 位码 → 调 /unbind 校验并删除该类型因子
 */
const UnbindModal: React.FC<Props> = ({
  open,
  factorType,
  target,
  onClose,
  onSuccess,
}) => {
  const intl = useIntl();
  const { message } = App.useApp();
  const [form] = Form.useForm<{ value: string }>();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setSentTo(null);
    setDevCode(null);
    form.resetFields();
    setSending(true);
    (async () => {
      try {
        const res = await unbindSendCode({ type: factorType });
        if (!cancelled) {
          setSentTo(res.data.sentTo);
          setDevCode(res.data.devCode ?? null);
        }
      } catch {
        // 全局已提示
      } finally {
        if (!cancelled) setSending(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, factorType, form]);

  const handleResend = async () => {
    setSending(true);
    try {
      const res = await unbindSendCode({ type: factorType });
      setSentTo(res.data.sentTo);
      setDevCode(res.data.devCode ?? null);
      form.resetFields();
    } catch {
      // 全局已提示
    } finally {
      setSending(false);
    }
  };

  const handleConfirm = async () => {
    let code: string;
    try {
      ({ value: code } = await form.validateFields());
    } catch {
      return;
    }
    setVerifying(true);
    try {
      await unbind({ factorType, code });
      message.success(
        intl.formatMessage({
          id: 'pages.account.settings.mfa.unbindSuccess',
          defaultMessage: '已解绑',
        }),
      );
      onSuccess();
      onClose();
    } catch {
      // 全局已提示
    } finally {
      setVerifying(false);
    }
  };

  const title = intl.formatMessage({
    id: 'pages.account.settings.mfa.unbindTitle',
    defaultMessage: '解绑 MFA 因子',
  });

  const hintText =
    factorType === 'TOTP'
      ? intl.formatMessage({
          id: 'pages.account.settings.mfa.totp.unbindHint',
          defaultMessage:
            '请打开 Authenticator 应用，输入当前显示的 6 位动态码以完成解绑。',
        })
      : factorType === 'EMAIL'
        ? intl.formatMessage({
            id: 'pages.account.settings.mfa.email.unbindHint',
            defaultMessage: '验证码已发送至邮箱 {target}。',
          })
        : intl.formatMessage({
            id: 'pages.account.settings.mfa.phone.unbindHint',
            defaultMessage: '验证码已发送至手机 {target}。',
          });

  return (
    <Modal
      title={title}
      open={open}
      onCancel={onClose}
      destroyOnHidden
      mask={{ closable: false }}
      confirmLoading={verifying}
      okButtonProps={{ disabled: sending || verifying || !sentTo }}
      onOk={handleConfirm}
      okText={intl.formatMessage({
        id: 'pages.account.settings.mfa.verify',
        defaultMessage: '验证并解绑',
      })}
      cancelText={intl.formatMessage({
        id: 'common.cancel',
        defaultMessage: '取消',
      })}
    >
      {sending ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin />
        </div>
      ) : (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <Alert
            type="info"
            showIcon
            title={
              <span>
                {hintText}
                {(factorType === 'EMAIL' || factorType === 'PHONE') && sentTo
                  ? ` ${sentTo}`
                  : target && factorType === 'TOTP'
                    ? ` (${target})`
                    : null}
              </span>
            }
            description={
              devCode && factorType !== 'TOTP' ? (
                <Text type="secondary">
                  <FormattedMessage
                    id="pages.account.settings.mfa.devCodeHint"
                    defaultMessage="演示环境验证码：{code}"
                    values={{ code: devCode }}
                  />
                </Text>
              ) : undefined
            }
          />
          <Form form={form} layout="vertical" requiredMark={false}>
            <Form.Item
              name="value"
              label={intl.formatMessage({
                id: 'pages.account.settings.mfa.code',
                defaultMessage: '6 位动态码',
              })}
              rules={[
                {
                  required: true,
                  message: intl.formatMessage({
                    id: 'pages.account.settings.mfa.codeRequired',
                    defaultMessage: '请输入 6 位动态码',
                  }),
                },
                {
                  pattern: /^\d{6}$/,
                  message: intl.formatMessage({
                    id: 'pages.account.settings.mfa.codeFormat',
                    defaultMessage: '请输入 6 位数字',
                  }),
                },
              ]}
            >
              <Input
                placeholder="123456"
                maxLength={6}
                inputMode="numeric"
                style={{ width: 200 }}
              />
            </Form.Item>
          </Form>
          {(factorType === 'EMAIL' || factorType === 'PHONE') && (
            <a onClick={handleResend} style={{ fontSize: 12 }}>
              <FormattedMessage
                id="pages.account.settings.mfa.resend"
                defaultMessage="重新发送验证码"
              />
            </a>
          )}
          <Text type="secondary" style={{ fontSize: 12 }}>
            <FormattedMessage
              id="pages.account.settings.mfa.mockHint"
              defaultMessage="演示环境：mock 不校验动态码，输入任意 6 位数字即可通过。"
            />
          </Text>
        </Space>
      )}
    </Modal>
  );
};

export default UnbindModal;
