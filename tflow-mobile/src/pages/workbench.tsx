import { history } from '@@/exports';
import { useQuery } from '@tanstack/react-query';
import {
  BellIcon,
  ChevronRightIcon,
  ClockIcon,
  InboxIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
} from '@/components/icons';
import { TabBar } from '@/components/TabBar';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { getCurrentUser } from '@/services/auth';
import { listMyTasks } from '@/services/runtime';
import type { TaskItem } from '@/services/types';
import {
  EMPTY_VALUE,
  flowNameOf,
  formatAmount,
  formatAttachments,
  formatRemaining,
  isUrgent,
  pickVariable,
  relativeTime,
  starterOf,
} from '@/utils/task';
import styles from './workbench.module.css';

/** 后端 currentUser 暂未下发部门/职位，先占位 */
const ORG_PLACEHOLDER = '部门 · 职位';
/** 消息未读数暂无接口，先占位 */
const MESSAGE_BADGE_PLACEHOLDER = 3;
const RECENT_LIMIT = 3;

const QUICK_ACTIONS = [
  {
    key: 'start',
    label: '发起流程',
    path: '/start',
    Icon: PlusIcon,
    primary: true,
  },
  {
    key: 'search',
    label: '流程查询',
    path: '/search',
    Icon: SearchIcon,
    primary: false,
  },
  {
    key: 'started',
    label: '我发起的',
    path: '/todo?type=started',
    Icon: SendIcon,
    primary: false,
  },
  {
    key: 'cc',
    label: '抄送我的',
    path: '/cc',
    Icon: InboxIcon,
    primary: false,
  },
] as const;

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return '凌晨好';
  if (hour < 12) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

function formatCount(value?: number): string {
  return value === undefined ? EMPTY_VALUE : String(value);
}

function RecentTaskRow({ task }: { task: TaskItem }) {
  const amount = formatAmount(task.variables);
  const attachments = formatAttachments(task.variables);
  const remaining = formatRemaining(task.variables);
  const environment = pickVariable(task.variables, ['环境']);

  return (
    <button
      type="button"
      className={styles.task}
      onClick={() => history.push(`/detail/${task.id}`)}
    >
      <div className={styles.taskHead}>
        <div className={styles.taskTitle}>{flowNameOf(task)}</div>
        <div className={styles.taskTime}>{relativeTime(task.createTime)}</div>
      </div>

      <div className={styles.taskMeta}>
        <span className={styles.nodeTag}>{task.taskName}</span>
        <span className={styles.metaDot}>·</span>
        <span>{starterOf(task)} 发起</span>
        {environment ? (
          <>
            <span className={styles.metaDot}>·</span>
            <span>{String(environment)}</span>
          </>
        ) : null}
      </div>

      {(amount || attachments || remaining || isUrgent(task.variables)) && (
        <div className={styles.taskFoot}>
          {amount && <span className={styles.amount}>{amount}</span>}
          {attachments && <span className={styles.chip}>{attachments}</span>}
          {remaining && (
            <span className={`${styles.chip} ${styles.chipDanger}`}>
              {remaining}
            </span>
          )}
          {isUrgent(task.variables) && (
            <span className={`${styles.chip} ${styles.chipWarn}`}>加急</span>
          )}
        </div>
      )}
    </button>
  );
}

export default function WorkbenchPage() {
  const ready = useAuthGuard();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => getCurrentUser(),
    enabled: ready,
  });

  const todoQuery = useQuery({
    queryKey: ['workbench', 'todo'],
    queryFn: () => listMyTasks({ type: 'todo', page: 1, size: RECENT_LIMIT }),
    enabled: ready,
  });

  const startedQuery = useQuery({
    queryKey: ['workbench', 'started'],
    queryFn: () => listMyTasks({ type: 'started', page: 1, size: 1 }),
    enabled: ready,
  });

  const unassignedQuery = useQuery({
    queryKey: ['workbench', 'unassigned'],
    queryFn: () => listMyTasks({ type: 'unassigned', page: 1, size: 1 }),
    enabled: ready,
  });

  if (!ready) return null;

  const displayName = user?.displayName || user?.username || '';
  const initial = displayName.slice(0, 1) || 'T';
  const recent = todoQuery.data?.list?.slice(0, RECENT_LIMIT) ?? [];
  const pendingTotal = todoQuery.data?.total;
  const startedTotal = startedQuery.data?.total;
  const unassignedTotal = unassignedQuery.data?.total;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.avatar}
          onClick={() => history.push('/mine')}
        >
          {initial}
        </button>
        <div className={styles.userMain}>
          <h1 className={styles.greeting}>
            {greeting()}
            {displayName ? `，${displayName}` : ''}
          </h1>
          <div className={styles.userMeta}>{ORG_PLACEHOLDER}</div>
        </div>
        <button
          type="button"
          className={styles.bell}
          aria-label="消息"
          onClick={() => history.push('/messages')}
        >
          <BellIcon size={22} />
        </button>
      </header>

      <div className={styles.body}>
        {/* 整块卡片都可以点进待办；下面的数字各自跳到对应 Tab */}
        <button
          type="button"
          className={styles.pending}
          onClick={() => history.push('/todo')}
        >
          <span className={styles.pendingLabel}>
            <ClockIcon size={13} />
            待我处理
          </span>
          <span className={styles.pendingMain}>
            <span className={styles.pendingNum}>
              {formatCount(pendingTotal)}
            </span>
            <span className={styles.pendingUnit}>项</span>
            <span className={styles.pendingAction}>
              立即处理
              <ChevronRightIcon />
            </span>
          </span>

          <span className={styles.stats}>
            <span
              className={`${styles.stat} ${styles.statLink}`}
              onClick={(event) => {
                event.stopPropagation();
                history.push('/todo?type=started');
              }}
            >
              <span className={styles.statNum}>
                {formatCount(startedTotal)}
              </span>
              <span className={styles.statLabel}>我发起的</span>
            </span>
            <span
              className={`${styles.stat} ${styles.statLink}`}
              onClick={(event) => {
                event.stopPropagation();
                history.push('/todo?type=unassigned');
              }}
            >
              <span className={styles.statNum}>
                {formatCount(unassignedTotal)}
              </span>
              <span className={styles.statLabel}>待认领</span>
            </span>
            {/* 本月已办：后端暂无统计接口，先占位 */}
            <span className={styles.stat}>
              <span className={styles.statNum}>{EMPTY_VALUE}</span>
              <span className={styles.statLabel}>本月已办</span>
            </span>
          </span>
        </button>

        <section className={styles.quick}>
          {QUICK_ACTIONS.map(({ key, label, path, Icon, primary }) => (
            <button
              key={key}
              type="button"
              className={styles.quickItem}
              onClick={() => history.push(path)}
            >
              <span
                className={`${styles.quickIcon} ${
                  primary ? styles.quickIconPrimary : ''
                }`}
              >
                <Icon size={24} />
              </span>
              <span>{label}</span>
            </button>
          ))}
        </section>

        <div className={styles.section}>
          <span className={styles.sectionTitle}>最近待办</span>
          <button
            type="button"
            className={styles.sectionMore}
            onClick={() => history.push('/todo')}
          >
            全部{pendingTotal !== undefined ? ` ${pendingTotal} 项` : ''}
            <ChevronRightIcon />
          </button>
        </div>

        <section className={styles.list}>
          {todoQuery.isLoading && <div className={styles.empty}>加载中…</div>}
          {!todoQuery.isLoading && recent.length === 0 && (
            <div className={styles.empty}>暂无待办</div>
          )}
          {recent.map((task) => (
            <RecentTaskRow key={task.id} task={task} />
          ))}
        </section>
      </div>

      <TabBar
        active="workbench"
        todoBadge={pendingTotal}
        messageBadge={MESSAGE_BADGE_PLACEHOLDER}
      />
    </div>
  );
}
