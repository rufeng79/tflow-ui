import { DrawerForm } from '@ant-design/pro-components';
import { FormattedMessage, useIntl } from '@umijs/max';
import { Button, Form, Input } from 'antd';
import React, { useEffect } from 'react';
import { generatePassword } from './ClientForm';

interface ResetPasswordFormProps {
  open: boolean;
  clientName?: string;
  onFinish: (clientSecret: string) => Promise<boolean>;
  onOpenChange: (open: boolean) => void;
}

const ResetPasswordForm: React.FC<ResetPasswordFormProps> = ({
  open,
  clientName,
  onFinish,
  onOpenChange,
}) => {
  const intl = useIntl();
  const [form] = Form.useForm<{ clientSecret: string }>();

  useEffect(() => {
    if (!open) return;
    form.resetFields();
  }, [open, form]);

  return (
    <DrawerForm<{ clientSecret: string }>
      title={
        <FormattedMessage
          id="pages.admin.clients.resetPassword"
          defaultMessage="重置密码"
        />
      }
      open={open}
      onOpenChange={onOpenChange}
      form={form}
      drawerProps={{ destroyOnHidden: true, width: 480 }}
      onFinish={async (values) => {
        const ok = await onFinish(values.clientSecret);
        return ok;
      }}
    >
      {clientName && (
        <div style={{ marginBottom: 16, color: '#666' }}>
          <FormattedMessage
            id="pages.admin.clients.resetPasswordTip"
            defaultMessage="将为客户端 {clientName} 重置密码"
            values={{ clientName }}
          />
        </div>
      )}
      <Form.Item
        name="clientSecret"
        label={
          <FormattedMessage
            id="pages.admin.clients.newPassword"
            defaultMessage="新密码"
          />
        }
        rules={[
          {
            required: true,
            message: intl.formatMessage({
              id: 'pages.admin.clients.newPasswordRequired',
              defaultMessage: '请输入新密码',
            }),
          },
          {
            min: 8,
            message: intl.formatMessage({
              id: 'pages.admin.clients.newPasswordMin',
              defaultMessage: '密码长度不能少于 8 位',
            }),
          },
        ]}
      >
        <Input.Password
          placeholder={intl.formatMessage({
            id: 'pages.admin.clients.newPasswordPlaceholder',
            defaultMessage: '请输入或生成新密码',
          })}
          addonAfter={
            <Button
              type="link"
              size="small"
              onClick={() =>
                form.setFieldValue('clientSecret', generatePassword())
              }
            >
              <FormattedMessage
                id="pages.admin.clients.generatePassword"
                defaultMessage="生成"
              />
            </Button>
          }
        />
      </Form.Item>
    </DrawerForm>
  );
};

export default ResetPasswordForm;
