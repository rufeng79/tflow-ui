import { history } from '@@/exports';
import { BellIcon, HomeIcon, PlusIcon, TodoIcon, UserIcon } from './icons';
import styles from './TabBar.module.css';

export type TabKey = 'workbench' | 'todo' | 'start' | 'messages' | 'mine';

interface TabBarProps {
  active: TabKey;
  /** 待办角标，0/undefined 不显示 */
  todoBadge?: number;
  /** 消息角标，0/undefined 不显示 */
  messageBadge?: number;
}

const TABS = [
  { key: 'workbench', label: '工作台', path: '/workbench' },
  { key: 'todo', label: '待办', path: '/todo' },
  { key: 'start', label: '发起', path: '/start' },
  { key: 'messages', label: '消息', path: '/messages' },
  { key: 'mine', label: '我的', path: '/mine' },
] as const;

function TabIcon({ tabKey, active }: { tabKey: TabKey; active: boolean }) {
  if (tabKey === 'workbench') return <HomeIcon filled={active} />;
  if (tabKey === 'todo') return <TodoIcon />;
  if (tabKey === 'start') return <PlusIcon />;
  if (tabKey === 'messages') return <BellIcon />;
  return <UserIcon />;
}

/**
 * 底部主导航
 *
 * fixed 定位并跟随 #root 的 480px 居中宽度；组件自带占位块，
 * 页面不需要再额外加 padding-bottom。
 */
export function TabBar({ active, todoBadge, messageBadge }: TabBarProps) {
  const badgeOf = (key: TabKey) => {
    if (key === 'todo') return todoBadge;
    if (key === 'messages') return messageBadge;
    return undefined;
  };

  return (
    <>
      <div className={styles.spacer} />
      <nav className={styles.bar}>
        {TABS.map((tab) => {
          const isActive = tab.key === active;
          const badge = badgeOf(tab.key);
          return (
            <button
              key={tab.key}
              type="button"
              className={`${styles.item} ${isActive ? styles.active : ''}`}
              onClick={() => {
                if (!isActive) history.push(tab.path);
              }}
            >
              <span className={styles.iconWrap}>
                <TabIcon tabKey={tab.key} active={isActive} />
                {badge !== undefined && badge > 0 && (
                  <span className={styles.badge}>
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </span>
              <span className={styles.label}>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
