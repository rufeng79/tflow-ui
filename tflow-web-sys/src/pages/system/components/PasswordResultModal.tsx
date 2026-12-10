import { useIntl } from '@umijs/max';
import { Button, Modal, Typography } from 'antd';
import React from 'react';

const { Text, Paragraph } = Typography;

/** 一次性展示的账号密码 */
export type PasswordResult = {
  username: string;
  password: string;
};

type Props = {
  open: boolean;
  title: React.ReactNode;
  /** 弹框顶部的场景说明 */
  description: React.ReactNode;
  result: PasswordResult | undefined;
  onClose: () => void;
};

/**
 * 新建 / 重置密码成功后展示明文密码的弹框。
 *
 * <p>密码只在本次响应里返回一次，关闭后不再展示。
 */
const PasswordResultModal: React.FC<Props> = ({
  open,
  title,
  description,
  result,
  onClose,
}) => {
  const intl = useIntl();

  return (
    <Modal
      title={title}
      open={open}
      onCancel={onClose}
      footer={
        <Button type="primary" onClick={onClose}>
          {intl.formatMessage({
            id: 'pages.system.passwordResult.gotIt',
            defaultMessage: '我知道了',
          })}
        </Button>
      }
      mask={{ closable: false }}
      destroyOnHidden
    >
      <Paragraph>{description}</Paragraph>
      <Paragraph>
        <Text type="secondary">
          {intl.formatMessage({
            id: 'pages.system.passwordResult.username',
            defaultMessage: '用户名',
          })}
          ：
        </Text>
        <Text code copyable>
          {result?.username}
        </Text>
      </Paragraph>
      <Paragraph>
        <Text type="secondary">
          {intl.formatMessage({
            id: 'pages.system.passwordResult.password',
            defaultMessage: '密码',
          })}
          ：
        </Text>
        <Text code copyable strong>
          {result?.password}
        </Text>
      </Paragraph>
      <Text type="warning">
        {intl.formatMessage({
          id: 'pages.system.passwordResult.tip',
          defaultMessage: '密码仅展示这一次，请及时复制并妥善保管。',
        })}
      </Text>
    </Modal>
  );
};

export default PasswordResultModal;
