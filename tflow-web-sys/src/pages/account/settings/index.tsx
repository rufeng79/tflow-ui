import { PageContainer, ProCard } from '@ant-design/pro-components';
import { FormattedMessage, useIntl } from '@umijs/max';
import { Menu, Typography } from 'antd';
import { useState } from 'react';
import BasicForm from './components/BasicForm';
import SecurityForm from './components/SecurityForm';

/** 左侧菜单 key */
type TabKey = 'basic' | 'security';

/**
 * 个人设置页面（/account/settings）
 *
 * 左侧菜单切换「基本设置 / 安全设置」，右侧展示对应内容：
 *  - 基本设置：用户名（只读）/ 姓名 / 邮箱 / 手机号
 *  - 安全设置：账户密码（改密）+ MFA 设备（绑定 / 解绑）
 */
const AccountSettings: React.FC = () => {
  const intl = useIntl();
  const [tab, setTab] = useState<TabKey>('basic');

  const menuItems = [
    {
      key: 'basic',
      label: intl.formatMessage({
        id: 'pages.account.settings.tab.basic',
        defaultMessage: '基本设置',
      }),
    },
    {
      key: 'security',
      label: intl.formatMessage({
        id: 'pages.account.settings.tab.security',
        defaultMessage: '安全设置',
      }),
    },
  ];

  return (
    <PageContainer
      header={{
        title: (
          <FormattedMessage
            id="pages.account.settings.title"
            defaultMessage="个人设置"
          />
        ),
      }}
    >
      <div className="flex items-start gap-6">
        {/* 左：设置项菜单 */}
        <Menu
          mode="inline"
          selectedKeys={[tab]}
          onClick={({ key }) => setTab(key as TabKey)}
          items={menuItems}
          style={{ width: 160 }}
          className="shrink-0"
        />

        {/* 右：设置内容 */}
        <ProCard
          variant="outlined"
          className="min-w-0 flex-1"
          styles={{ body: { padding: 24 } }}
        >
          <Typography.Title level={3} style={{ marginTop: 0 }}>
            {tab === 'basic'
              ? intl.formatMessage({
                  id: 'pages.account.settings.tab.basic',
                  defaultMessage: '基本设置',
                })
              : intl.formatMessage({
                  id: 'pages.account.settings.tab.security',
                  defaultMessage: '安全设置',
                })}
          </Typography.Title>

          {tab === 'basic' ? <BasicForm /> : <SecurityForm />}
        </ProCard>
      </div>
    </PageContainer>
  );
};

export default AccountSettings;
