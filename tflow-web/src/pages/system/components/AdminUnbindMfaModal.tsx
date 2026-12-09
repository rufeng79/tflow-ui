import { FormattedMessage, useIntl } from '@umijs/max';
import { App, Empty, Modal, Radio, Space, Spin, Tag } from 'antd';
import { useEffect, useState } from 'react';
import { adminListMfaFactors, adminUnbindMfa } from '@/services/mfa/mfaFactors';

type Props = {
  open: boolean;
  /** 目标用户 */
  user: Sys.User;
  onClose: () => void;
  /** 解绑成功后刷新列表 */
  onSuccess: () => void;
};

/**
 * 管理员解绑 MFA 弹框（用户管理 → 更多 → 解绑 MFA）。
 *
 * 与个人设置的「绑定 MFA 因子」一样用 Radio 选因子，区别是这里选的是
 * 目标用户**已绑定**的因子，管理员不需要动态码，选中后直接解绑。
 */
const AdminUnbindMfaModal: React.FC<Props> = ({
  open,
  user,
  onClose,
  onSuccess,
}) => {
  const intl = useIntl();
  const { message } = App.useApp();
  const [factors, setFactors] = useState<Mfa.Factor[]>([]);
  const [selectedId, setSelectedId] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setFactors([]);
    setSelectedId(undefined);
    setLoading(true);
    (async () => {
      try {
        const res = await adminListMfaFactors(user.id);
        if (cancelled) return;
        const list = res.data ?? [];
        setFactors(list);
        setSelectedId(list[0]?.id);
      } catch {
        // 错误已由全局 requestErrorConfig 提示
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, user.id]);

  const factorTypeLabel = (type: Mfa.FactorType) =>
    intl.formatMessage({
      id: `pages.account.settings.mfa.factorType.${type}`,
      defaultMessage:
        type === 'TOTP'
          ? 'TOTP 验证器'
          : type === 'EMAIL'
            ? '邮箱验证码'
            : '短信验证码',
    });

  const handleOk = async () => {
    if (selectedId === undefined) return;
    setSubmitting(true);
    try {
      const res = await adminUnbindMfa(user.id, selectedId);
      if (res?.success) {
        message.success(
          intl.formatMessage(
            {
              id: 'pages.system.user.unbindMfaSuccess',
              defaultMessage: '已解绑 {count} 个 MFA 因子',
            },
            { count: res.data?.removedCount ?? 1 },
          ),
        );
        onSuccess();
        onClose();
      }
    } catch {
      // 错误已由全局 requestErrorConfig 提示
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={intl.formatMessage({
        id: 'pages.system.user.unbindMfaTitle',
        defaultMessage: '解绑 MFA 因子',
      })}
      open={open}
      onCancel={onClose}
      destroyOnHidden
      mask={{ closable: false }}
      confirmLoading={submitting}
      okButtonProps={{ disabled: loading || selectedId === undefined }}
      onOk={handleOk}
      okText={intl.formatMessage({
        id: 'pages.system.user.unbindMfaOk',
        defaultMessage: '解绑',
      })}
      cancelText={intl.formatMessage({
        id: 'common.cancel',
        defaultMessage: '取消',
      })}
    >
      <Space orientation="vertical" size={12} style={{ width: '100%' }}>
        <FormattedMessage
          id="pages.system.user.unbindMfaTip"
          defaultMessage="请选择要解绑的 MFA 因子"
        />
        {loading ? (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <Spin />
          </div>
        ) : factors.length === 0 ? (
          <Empty
            description={intl.formatMessage({
              id: 'pages.system.user.unbindMfaNone',
              defaultMessage: '该用户未绑定 MFA',
            })}
          />
        ) : (
          <Radio.Group
            value={selectedId}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            className="flex flex-col gap-2"
          >
            {factors.map((factor) => (
              <Radio key={factor.id} value={factor.id}>
                {factorTypeLabel(factor.factorType)}
                {factor.target ? (
                  <Tag style={{ marginInlineStart: 8 }}>{factor.target}</Tag>
                ) : null}
              </Radio>
            ))}
          </Radio.Group>
        )}
      </Space>
    </Modal>
  );
};

export default AdminUnbindMfaModal;
