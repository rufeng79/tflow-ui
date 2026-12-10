import {
  ProForm,
  type ProFormInstance,
  ProFormText,
} from '@ant-design/pro-components';
import { useIntl, useModel } from '@umijs/max';
import { App } from 'antd';
import { useEffect, useRef } from 'react';
import { updateCurrentUser } from '@/services/user/api';

/**
 * 基本设置表单（/account/settings → 基本设置）
 *
 * 字段只有系统用户资料里真实存在的：用户名（只读，登录标识）/ 姓名 / 邮箱 / 手机号。
 * 提交后 PUT /api/sys-server/currentUser，成功则同步全局 currentUser。
 */
const BasicForm: React.FC = () => {
  const intl = useIntl();
  const { message } = App.useApp();
  const { initialState, setInitialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;

  const formRef = useRef<ProFormInstance | undefined>(undefined);

  // 登录时的 currentUser 是快照，进页面再拉一次，保证回填的是服务端最新数据
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const user = await initialState?.fetchUserInfo?.();
        if (!user || cancelled) return;
        setInitialState((s) => ({ ...s, currentUser: user }));
        formRef.current?.setFieldsValue({
          displayName: user.displayName,
          email: user.email,
          phone: user.phone ?? undefined,
        });
      } catch {
        // 全局 errorHandler 已经弹过 toast
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (values: Record<string, any>) => {
    try {
      const res = await updateCurrentUser({
        displayName: values.displayName,
        email: values.email,
        phone: values.phone || null,
      });
      if (res?.success) {
        const saved = res.data;
        setInitialState((s) => ({ ...s, currentUser: saved }));
        // initialValues 只在初始化时生效，保存后手动回填最新值
        formRef.current?.setFieldsValue({
          displayName: saved?.displayName,
          email: saved?.email,
          phone: saved?.phone ?? undefined,
        });
        message.success(
          intl.formatMessage({
            id: 'pages.account.settings.basic.saveSuccess',
            defaultMessage: '保存成功',
          }),
        );
        return true;
      }
    } catch {
      // 全局 errorHandler 已经弹过 toast
    }
    return false;
  };

  return (
    <ProForm
      layout="vertical"
      formRef={formRef}
      initialValues={{
        username: currentUser?.username,
        displayName: currentUser?.displayName,
        email: currentUser?.email,
        phone: currentUser?.phone ?? undefined,
      }}
      onFinish={handleSubmit}
      submitter={{
        searchConfig: {
          submitText: intl.formatMessage({
            id: 'pages.account.settings.basic.updateBasicInfo',
            defaultMessage: '更新基本信息',
          }),
        },
        // 参考样式只有一个「更新基本信息」按钮
        resetButtonProps: false,
        submitButtonProps: {
          style: { width: 160 },
        },
      }}
    >
      <ProFormText
        name="username"
        label={intl.formatMessage({
          id: 'pages.account.settings.basic.username',
          defaultMessage: '用户名',
        })}
        fieldProps={{ style: { width: 360 } }}
        disabled
      />
      <ProFormText
        name="displayName"
        label={intl.formatMessage({
          id: 'pages.account.settings.basic.displayName',
          defaultMessage: '姓名',
        })}
        fieldProps={{ style: { width: 360 } }}
        rules={[
          {
            required: true,
            message: intl.formatMessage({
              id: 'pages.account.settings.basic.nameRequired',
              defaultMessage: '请输入姓名',
            }),
          },
        ]}
      />
      <ProFormText
        name="email"
        label={intl.formatMessage({
          id: 'pages.account.settings.basic.email',
          defaultMessage: '邮箱',
        })}
        fieldProps={{ style: { width: 360 } }}
        rules={[
          {
            required: true,
            message: intl.formatMessage({
              id: 'pages.account.settings.basic.emailRequired',
              defaultMessage: '请输入邮箱',
            }),
          },
          {
            type: 'email',
            message: intl.formatMessage({
              id: 'pages.account.settings.basic.emailInvalid',
              defaultMessage: '邮箱格式不正确',
            }),
          },
        ]}
      />
      <ProFormText
        name="phone"
        label={intl.formatMessage({
          id: 'pages.account.settings.basic.phone',
          defaultMessage: '手机号',
        })}
        fieldProps={{ style: { width: 360 } }}
        rules={[
          {
            pattern: /^1\d{10}$/,
            message: intl.formatMessage({
              id: 'pages.account.settings.basic.phoneInvalid',
              defaultMessage: '手机号格式不正确',
            }),
          },
        ]}
      />
    </ProForm>
  );
};

export default BasicForm;
