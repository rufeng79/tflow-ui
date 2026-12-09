import { history } from '@@/exports';
import { Button, Form, Input, Toast } from 'antd-mobile';
import { useState } from 'react';
import { login } from '@/services/auth';
import styles from './login.module.css';

interface LoginFormValues {
  username: string;
  password: string;
  tenantCode?: string;
  totpCode?: string;
}

export default function LoginPage() {
  const [submitting, setSubmitting] = useState(false);

  const handleFinish = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      await login(values);
      history.replace('/todo');
    } catch (error) {
      Toast.show({ content: (error as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.brand}>
        <img className={styles.logo} src="/logo.svg" alt="TFlow" />
        <h1 className={styles.title}>TFlow</h1>
        <p className={styles.subtitle}>流程与表单一体化平台</p>
      </div>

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
        <Form.Item name="tenantCode" label="租户">
          <Input placeholder="不填则默认平台租户" clearable />
        </Form.Item>
      </Form>

      <p className={styles.hint}>
        已绑定动态口令的账号登录后会提示输入 6 位验证码。
        <br />
        忘记密码请联系管理员重置。
      </p>

      <div className={styles.footer}>TFlow · 移动端</div>
    </div>
  );
}
