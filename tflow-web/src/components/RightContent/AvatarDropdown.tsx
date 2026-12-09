import {
  LogoutOutlined,
  SettingOutlined,
  SkinOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import { history, useIntl, useModel } from '@umijs/max';
import type { MenuProps } from 'antd';
import { App, Empty, List, Modal, Spin, Tag } from 'antd';
import React, { startTransition, useState } from 'react';
import { listMyPosts, switchCurrentPost } from '@/services/system/relations';
import {
  outLogin,
  currentUser as queryCurrentUser,
  refreshToken,
} from '@/services/user/api';
import HeaderDropdown from '../HeaderDropdown';

type GlobalHeaderRightProps = {
  children?: React.ReactNode;
};

const loginOut = async () => {
  try {
    await outLogin();
  } catch {
    // Local logout has already cleared user state; proceed to re-check.
  }
  // 再调一次 currentUser：服务端已清登录态，会返回 401，
  // 全局错误处理（requestErrorConfig.ts）会自动跳 /api/login → /user/login。
  try {
    await queryCurrentUser();
  } catch {
    // 401 由 requestErrorConfig 处理；其他错误吞掉即可。
  }
};

export const AvatarDropdown: React.FC<GlobalHeaderRightProps> = ({
  children,
}) => {
  const { initialState, setInitialState } = useModel('@@initialState');
  const intl = useIntl();
  const { message } = App.useApp();

  const [posts, setPosts] = useState<Sys.UserPost[]>([]);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [switching, setSwitching] = useState(false);

  const menuItems: MenuProps['items'] = [
    {
      key: 'switch-post',
      icon: <SwapOutlined />,
      label: intl.formatMessage({
        id: 'pages.header.switchPost',
        defaultMessage: '切换岗位',
      }),
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: intl.formatMessage({
        id: 'pages.header.settings',
        defaultMessage: '个人设置',
      }),
    },
    {
      key: 'theme',
      icon: <SkinOutlined />,
      label: intl.formatMessage({
        id: 'pages.header.theme',
        defaultMessage: '主题设置',
      }),
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: intl.formatMessage({
        id: 'pages.header.logout',
        defaultMessage: '退出登录',
      }),
    },
  ];

  /** 打开切换岗位弹窗 —— 岗位列表是自助接口，不需要额外权限 */
  const openSwitchPost = async () => {
    setSwitchOpen(true);
    setLoadingPosts(true);
    try {
      const res = await listMyPosts();
      setPosts(res?.data ?? []);
    } finally {
      setLoadingPosts(false);
    }
  };

  /**
   * 切换当前登录岗位（只改 user_post.is_current，不动默认岗位）。
   *
   * 切完必须换一张 token —— 部门 / 公司 / 岗位角色都在 token 里，
   * 不重新签发的话后端拿到的还是旧岗位的上下文。
   */
  const handleSwitchPost = async (postId: number) => {
    setSwitching(true);
    try {
      const res = await switchCurrentPost(postId);
      if (!res?.success) {
        return;
      }
      await refreshToken();
      message.success(
        intl.formatMessage({
          id: 'pages.header.switchPostSuccess',
          defaultMessage: '岗位已切换，正在刷新页面…',
        }),
      );
      // 权限点 / 菜单 / 用户信息都要按新岗位重算，整页重载最稳
      window.location.reload();
    } finally {
      setSwitching(false);
    }
  };

  const onMenuClick: MenuProps['onClick'] = (event) => {
    const { key } = event;
    if (key === 'logout') {
      startTransition(() => {
        setInitialState((s) => ({ ...s, currentUser: undefined }));
      });
      loginOut();
      return;
    }
    if (key === 'switch-post') {
      openSwitchPost();
      return;
    }
    if (key === 'theme') {
      setInitialState((s) => ({ ...s, settingDrawerOpen: true }));
      return;
    }
    history.push(`/account/${key}`);
  };

  if (!initialState) {
    return <Spin size="small" />;
  }

  const { currentUser } = initialState;

  if (!currentUser) {
    return <Spin size="small" />;
  }

  return (
    <>
      <HeaderDropdown
        placement="bottomRight"
        menu={{
          selectedKeys: [],
          onClick: onMenuClick,
          items: menuItems,
        }}
        arrow
      >
        {children}
      </HeaderDropdown>

      <Modal
        open={switchOpen}
        title={intl.formatMessage({
          id: 'pages.header.switchPost',
          defaultMessage: '切换岗位',
        })}
        onCancel={() => setSwitchOpen(false)}
        footer={null}
        destroyOnHidden
      >
        {loadingPosts ? (
          <div style={{ padding: 24, textAlign: 'center' }}>
            <Spin />
          </div>
        ) : posts.length === 0 ? (
          <Empty
            description={intl.formatMessage({
              id: 'pages.header.noPost',
              defaultMessage: '当前没有在岗岗位，请联系管理员分配',
            })}
          />
        ) : (
          <List<Sys.UserPost>
            dataSource={posts}
            renderItem={(item) => {
              const current = item.isCurrent === 1;
              return (
                <List.Item
                  actions={[
                    current ? (
                      <Tag color="blue" key="current">
                        {intl.formatMessage({
                          id: 'pages.header.currentPost',
                          defaultMessage: '当前',
                        })}
                      </Tag>
                    ) : (
                      <a
                        key="switch"
                        aria-disabled={switching}
                        onClick={() => {
                          if (!switching) {
                            handleSwitchPost(item.postId);
                          }
                        }}
                      >
                        {intl.formatMessage({
                          id: 'pages.header.switchTo',
                          defaultMessage: '切换',
                        })}
                      </a>
                    ),
                  ]}
                >
                  <List.Item.Meta
                    title={`${item.deptName ?? '-'} / ${item.postName}`}
                    description={item.posName ?? '-'}
                  />
                </List.Item>
              );
            }}
          />
        )}
      </Modal>
    </>
  );
};
