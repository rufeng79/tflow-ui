import { CopyOutlined } from '@ant-design/icons';
import { FormattedMessage, useIntl } from '@umijs/max';
import { Alert, App, Form, Input, Modal, Space, Spin, Typography } from 'antd';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { startEnroll, verifyEnroll } from '@/services/mfa/mfaFactors';

const { Paragraph, Text } = Typography;

type Props = {
  open: boolean;
  /** 绑定哪种因子 */
  factorType: Mfa.FactorType;
  /** EMAIL/PHONE 时可指定目标邮箱/手机号；不传则后端用当前用户默认 */
  target?: string;
  onClose: () => void;
  onSuccess: () => void;
};

/**
 * 绑定 MFA 因子 modal。
 *
 * 根据 type 走不同流程：
 *  - TOTP:  打开 → 调 /enroll 拿 secret + otpauthUri → 展示二维码 / Base32 密钥 → 用户录入 Authenticator → 输入 6 位码 → /enroll/verify
 *  - EMAIL: 打开 → 调 /enroll 发送验证码到 target → 用户输入 6 位码 → /enroll/verify
 *  - PHONE: 同 EMAIL，验证码发到手机
 *
 * mock 不校验验证码，输入任意 6 位数字即可通过。
 */
const EnrollModal: React.FC<Props> = ({
  open,
  factorType,
  target,
  onClose,
  onSuccess,
}) => {
  const intl = useIntl();
  const { message } = App.useApp();
  const [form] = Form.useForm<{ value: string }>();
  const [startData, setStartData] = useState<Mfa.EnrollStart | null>(null);
  const [loadingStart, setLoadingStart] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setStartData(null);
    form.resetFields();
    setLoadingStart(true);
    (async () => {
      try {
        const res = await startEnroll({
          type: factorType,
          ...(target ? { target } : {}),
        });
        if (!cancelled) setStartData(res.data);
      } catch {
        // 错误已由 requestErrorConfig 全局提示
      } finally {
        if (!cancelled) setLoadingStart(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, factorType, target, form]);

  const handleVerify = async () => {
    if (!startData) return;
    let code: string;
    try {
      ({ value: code } = await form.validateFields());
    } catch {
      return;
    }
    setVerifying(true);
    try {
      await verifyEnroll({ factorId: startData.factorId, code });
      message.success(
        intl.formatMessage({
          id: 'pages.account.settings.mfa.bindSuccess',
          defaultMessage: 'MFA 绑定成功',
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
    id: 'pages.account.settings.mfa.bindTitle',
    defaultMessage: '绑定 MFA 因子',
  });

  const codeLabel = intl.formatMessage({
    id: 'pages.account.settings.mfa.code',
    defaultMessage: '6 位动态码',
  });

  return (
    <Modal
      title={title}
      open={open}
      onCancel={onClose}
      destroyOnHidden
      mask={{ closable: false }}
      confirmLoading={verifying}
      okButtonProps={{ disabled: !startData || verifying }}
      onOk={handleVerify}
      okText={intl.formatMessage({
        id: 'pages.account.settings.mfa.verify',
        defaultMessage: '验证并启用',
      })}
      cancelText={intl.formatMessage({
        id: 'common.cancel',
        defaultMessage: '取消',
      })}
    >
      {loadingStart ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin />
        </div>
      ) : startData ? (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          {factorType === 'TOTP' ? (
            <>
              <Text>
                <FormattedMessage
                  id="pages.account.settings.mfa.totp.scanHint"
                  defaultMessage="使用 Google Authenticator / 微软 Authenticator 等应用扫描下方二维码，或手动输入密钥。"
                />
              </Text>
              <div style={{ textAlign: 'center' }}>
                {startData.otpauthUri ? (
                  <QRCodeSVG
                    value={startData.otpauthUri}
                    size={180}
                    level="M"
                  />
                ) : null}
              </div>
              <div>
                <Text type="secondary">
                  <FormattedMessage
                    id="pages.account.settings.mfa.secret"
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
                  {startData.secret}
                </Paragraph>
              </div>
            </>
          ) : (
            <Alert
              type="info"
              showIcon
              title={
                <FormattedMessage
                  id={
                    factorType === 'EMAIL'
                      ? 'pages.account.settings.mfa.email.codeSent'
                      : 'pages.account.settings.mfa.phone.codeSent'
                  }
                  defaultMessage={
                    factorType === 'EMAIL'
                      ? `验证码已发送至邮箱 ${startData.target}`
                      : `验证码已发送至手机 ${startData.target}`
                  }
                  values={{ target: startData.target }}
                />
              }
              description={
                startData.devCode ? (
                  <Text type="secondary">
                    <FormattedMessage
                      id="pages.account.settings.mfa.devCodeHint"
                      defaultMessage="演示环境验证码：{code}"
                      values={{ code: startData.devCode }}
                    />
                  </Text>
                ) : undefined
              }
            />
          )}
          <Form form={form} layout="vertical" requiredMark={false}>
            <Form.Item
              name="value"
              label={codeLabel}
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
          <Text type="secondary" style={{ fontSize: 12 }}>
            <FormattedMessage
              id="pages.account.settings.mfa.mockHint"
              defaultMessage="演示环境：mock 不校验动态码，输入任意 6 位数字即可通过。"
            />
          </Text>
        </Space>
      ) : null}
    </Modal>
  );
};

export default EnrollModal;
