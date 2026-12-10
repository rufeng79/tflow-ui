import { DownOutlined } from '@ant-design/icons';
import { useAccess, useIntl } from '@umijs/max';
import type { MenuProps } from 'antd';
import { Dropdown, Popconfirm, theme } from 'antd';
import React, { useState } from 'react';

type Props = {
  /** 目标用户 */
  user: Sys.User;
  /** 分配岗位 */
  onBindPost: (user: Sys.User) => void;
  /** 分配额外角色 */
  onBindExtraRole: (user: Sys.User) => void;
  /** 重置密码（用户已在气泡确认框中确认） */
  onResetPassword: (user: Sys.User) => void;
  /** 解绑 MFA：打开因子选择弹框 */
  onUnbindMfa: (user: Sys.User) => void;
};

/**
 * 操作列「更多」下拉：分配岗位 / 额外角色 / 重置密码 / 解绑 MFA。
 *
 * 重置密码的气泡确认框放在下拉菜单**外面**（锚在「更多」链接上）：
 * 若把气泡塞进菜单项里，菜单一收起气泡就跟着卸载；
 * 而且 antd 的 Dropdown 默认 hover 触发，鼠标移向气泡时菜单会先收起，
 * 结果就是「取消」点不动。解绑 MFA 改用独立的因子选择弹框，不走气泡确认。
 *
 * 另外 Dropdown 改成 click 触发，点菜单项后 antd 会无条件关闭下拉，
 * 这里把 open 收为自己受控：点需要确认的菜单项时保持下拉展开。
 */
const UserMoreActions: React.FC<Props> = ({
  user,
  onBindPost,
  onBindExtraRole,
  onResetPassword,
  onUnbindMfa,
}) => {
  const intl = useIntl();
  const access = useAccess();
  const { token } = theme.useToken();
  /** 下拉是否展开（受控） */
  const [open, setOpen] = useState(false);
  /** 重置密码气泡确认框是否展开 */
  const [confirmResetPwd, setConfirmResetPwd] = useState(false);

  /** 菜单项按权限过滤：没有可用项时整个「更多」不渲染 */
  const items: MenuProps['items'] = [];
  if (access.canUserBtnBindPost) {
    items.push({
      key: 'post',
      label: intl.formatMessage({
        id: 'pages.system.user.bindPost',
        defaultMessage: '分配岗位',
      }),
    });
  }
  if (access.canUserBtnBindExtraRole) {
    items.push({
      key: 'extraRole',
      label: intl.formatMessage({
        id: 'pages.system.user.bindExtraRole',
        defaultMessage: '额外角色',
      }),
    });
  }
  if (access.canUserBtnResetPwd) {
    items.push({
      key: 'resetPwd',
      label: intl.formatMessage({
        id: 'pages.system.user.resetPwd',
        defaultMessage: '重置密码',
      }),
    });
    // 解绑 MFA 与重置密码同属用户管理的高危操作，复用同一权限
    items.push({
      key: 'unbindMfa',
      label: intl.formatMessage({
        id: 'pages.system.user.unbindMfa',
        defaultMessage: '解绑 MFA',
      }),
    });
  }
  if (items.length === 0) return null;

  const confirmTitle = intl.formatMessage(
    {
      id: 'pages.system.user.resetPwdConfirm',
      defaultMessage: '确定要重置「{name}」的密码吗？',
    },
    { name: user.displayName },
  );

  return (
    <Popconfirm
      // 只响应「关闭」：打开由菜单里点对应操作触发，锚点自身不触发
      onOpenChange={(next) => {
        if (next) return;
        setConfirmResetPwd(false);
      }}
      open={confirmResetPwd}
      placement="top"
      // 气泡浮在下拉菜单之上
      zIndex={token.zIndexPopupBase + 100}
      title={confirmTitle}
      onCancel={() => {
        setConfirmResetPwd(false);
        setOpen(false);
      }}
      onConfirm={() => {
        setConfirmResetPwd(false);
        setOpen(false);
        onResetPassword(user);
      }}
    >
      <span>
        <Dropdown
          // hover 触发时鼠标移向气泡，菜单会先收起导致气泡点不动
          trigger={['click']}
          open={open}
          onOpenChange={(nextOpen, info) => {
            // 菜单项点击时 antd 会无条件关闭下拉，这里保持展开
            if (info?.source === 'menu') return;
            setOpen(nextOpen);
          }}
          menu={{
            items,
            onClick: ({ key }) => {
              if (key === 'resetPwd') {
                // 打开气泡确认框，下拉先保持展开
                setConfirmResetPwd(true);
                return;
              }
              setOpen(false);
              if (key === 'post') {
                onBindPost(user);
              } else if (key === 'extraRole') {
                onBindExtraRole(user);
              } else if (key === 'unbindMfa') {
                onUnbindMfa(user);
              }
            },
          }}
        >
          <a>
            {intl.formatMessage({
              id: 'pages.system.common.more',
              defaultMessage: '更多',
            })}
            <DownOutlined style={{ marginInlineStart: 4 }} />
          </a>
        </Dropdown>
      </span>
    </Popconfirm>
  );
};

export default UserMoreActions;
