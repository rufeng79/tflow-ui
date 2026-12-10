import { useIntl } from '@umijs/max';
import { App, Form, Input, Modal } from 'antd';
import { useEffect, useState } from 'react';
import { changeCurrentUserPassword } from '@/services/user/api';

type Props = {
  open: boolean;
  onClose: () => void;
  /** 改密成功后回调（用于刷新密码强度等） */
  onSuccess?: () => void;
};

/**
 * 修改当前登录用户密码的弹窗（安全设置 → 账户密码 → 修改）。
 *
 * 提交 PUT /api/sys-server/currentUser/password；失败时由全局 errorHandler 弹 toast。
 */
const ChangePasswordModal: React.FC<Props> = ({ open, onClose, onSuccess }) => {
  const intl = useIntl();
  const { message } = App.useApp();
  const [form] = Form.useForm<{
    oldPassword: string;
    newPassword: string;
    confirmPassword: string;
  }>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  const handleOk = async () => {
    let values: {
      oldPassword: string;
      newPassword: string;
      confirmPassword: string;
    };
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    setSubmitting(true);
    try {
      const res = await changeCurrentUserPassword({
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      });
      if (res?.success) {
        message.success(
          intl.formatMessage({
            id: 'pages.account.settings.security.changeSuccess',
            defaultMessage: '密码修改成功',
          }),
        );
        onSuccess?.();
        onClose();
      }
    } catch {
      // 全局 errorHandler 已经弹过 toast
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={intl.formatMessage({
        id: 'pages.account.settings.security.changePassword',
        defaultMessage: '修改密码',
      })}
      open={open}
      onCancel={onClose}
      destroyOnHidden
      confirmLoading={submitting}
      onOk={handleOk}
      okText={intl.formatMessage({
        id: 'pages.account.settings.security.confirm',
        defaultMessage: '确认',
      })}
      cancelText={intl.formatMessage({
        id: 'common.cancel',
        defaultMessage: '取消',
      })}
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="oldPassword"
          label={intl.formatMessage({
            id: 'pages.account.settings.security.oldPassword',
            defaultMessage: '当前密码',
          })}
          rules={[
            {
              required: true,
              message: intl.formatMessage({
                id: 'pages.account.settings.security.oldPasswordRequired',
                defaultMessage: '请输入当前密码',
              }),
            },
          ]}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item
          name="newPassword"
          label={intl.formatMessage({
            id: 'pages.account.settings.security.newPassword',
            defaultMessage: '新密码',
          })}
          rules={[
            {
              required: true,
              message: intl.formatMessage({
                id: 'pages.account.settings.security.newPasswordRequired',
                defaultMessage: '请输入新密码',
              }),
            },
            {
              min: 6,
              message: intl.formatMessage({
                id: 'pages.account.settings.security.newPasswordTooShort',
                defaultMessage: '新密码至少 6 位',
              }),
            },
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          name="confirmPassword"
          label={intl.formatMessage({
            id: 'pages.account.settings.security.confirmPassword',
            defaultMessage: '确认新密码',
          })}
          dependencies={['newPassword']}
          rules={[
            {
              required: true,
              message: intl.formatMessage({
                id: 'pages.account.settings.security.confirmPasswordRequired',
                defaultMessage: '请再次输入新密码',
              }),
            },
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                !value || getFieldValue('newPassword') === value
                  ? Promise.resolve()
                  : Promise.reject(
                      new Error(
                        intl.formatMessage({
                          id: 'pages.account.settings.security.passwordMismatch',
                          defaultMessage: '两次输入的新密码不一致',
                        }),
                      ),
                    ),
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ChangePasswordModal;
