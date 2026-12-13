import { history } from '@@/exports';
import { useQuery } from '@tanstack/react-query';
import { Button, Dialog, List, NavBar } from 'antd-mobile';
import { useState } from 'react';
import { TabBar } from '@/components/TabBar';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { getCurrentUser, logout } from '@/services/auth';
import { redirectToLogin } from '@/services/request';
import styles from './mine.module.css';

export default function MinePage() {
  const ready = useAuthGuard();
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => getCurrentUser(),
    enabled: ready,
  });

  if (!ready) return null;

  const initial =
    user?.displayName?.slice(0, 1) || user?.username?.slice(0, 1) || 'T';

  const handleConfirmLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      redirectToLogin();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="page">
      <NavBar onBack={() => history.back()}>我的</NavBar>

      <div className="page__body">
        <div className="card">
          <div className={styles.userCard}>
            <div className={styles.avatar}>{initial}</div>
            <div className={styles.userMain}>
              <div className={styles.userName}>
                {user?.displayName || user?.username || '—'}
              </div>
              <div className={styles.userMeta}>
                {user?.username}
                {user?.email ? ` · ${user.email}` : ''}
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <List>
            <List.Item extra={user?.phone || '未绑定'}>手机号</List.Item>
            <List.Item extra={String(user?.tenantId ?? '—')}>租户</List.Item>
          </List>
        </div>

        <div className={styles.logoutWrap}>
          <Button
            block
            color="danger"
            fill="outline"
            size="large"
            onClick={() => setLogoutVisible(true)}
          >
            退出登录
          </Button>
        </div>

        <div className={styles.version}>TFlow 移动端 · v0.1.0</div>
      </div>

      <Dialog
        visible={logoutVisible}
        content="确定要退出登录吗？"
        closeOnAction
        onClose={() => setLogoutVisible(false)}
        actions={[
          [
            { key: 'cancel', text: '取消' },
            {
              key: 'confirm',
              text: '退出',
              bold: true,
              danger: true,
              onClick: handleConfirmLogout,
            },
          ],
        ]}
      />

      <TabBar active="mine" />
    </div>
  );
}
