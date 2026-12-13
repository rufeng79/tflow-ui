import { history } from '@@/exports';
import { NavBar } from 'antd-mobile';
import { PlusIcon } from './icons';
import styles from './PlaceholderPage.module.css';
import { TabBar, type TabKey } from './TabBar';

interface PlaceholderPageProps {
  title: string;
  /** 主体说明，默认“功能建设中” */
  description?: string;
  /** 二级页显示返回；主导航页不显示 */
  back?: boolean;
  /** 传了才渲染底部导航 */
  activeTab?: TabKey;
  todoBadge?: number;
  messageBadge?: number;
}

/**
 * 占位页
 *
 * 设计稿里有、但接口/页面还没接的入口先用它兜住，
 * 避免点击后 404 或者白屏。
 */
export function PlaceholderPage({
  title,
  description = '功能建设中，敬请期待',
  back = false,
  activeTab,
  todoBadge,
  messageBadge,
}: PlaceholderPageProps) {
  return (
    <div className={styles.page}>
      <NavBar
        className={styles.navbar}
        onBack={back ? () => history.back() : undefined}
        back={back ? undefined : null}
      >
        {title}
      </NavBar>

      <div className={styles.body}>
        <div className={styles.iconWrap}>
          <PlusIcon size={26} />
        </div>
        <div className={styles.title}>{description}</div>
        <p className={styles.hint}>该入口尚未接入，先按设计稿占位。</p>
      </div>

      {activeTab && (
        <TabBar
          active={activeTab}
          todoBadge={todoBadge}
          messageBadge={messageBadge}
        />
      )}
    </div>
  );
}
