import { history } from '@@/exports';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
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
import styles from './workbench.module.css';

/** 后端 currentUser 暂未下发部门/职位，先占位 */
const ORG_PLACEHOLDER = '部门 · 职位';
/** 消息未读数暂无接口，先占位 */
const MESSAGE_BADGE_PLACEHOLDER = 3;
const EMPTY_VALUE = '—';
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

/** 取流程变量里第一个命中关键字的字段（后端表单字段名不固定） */
function pickVariable(
  variables: Record<string, unknown> | undefined,
  keywords: string[],
): unknown {
  if (!variables) return undefined;
  const hit = Object.entries(variables).find(([key]) =>
    keywords.some((keyword) => key.includes(keyword)),
  );
  return hit?.[1];
}

function formatAmount(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, ['金额', 'amount']);
  if (raw === undefined || raw === null || raw === '') return '';
  const text = String(raw).replace(/,/g, '').trim();
  const num = Number(text);
  if (!Number.isFinite(num)) return String(raw);
  return `¥ ${num.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
}

function formatAttachments(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, ['附件']);
  if (raw === undefined || raw === null || raw === '') return '';
  if (Array.isArray(raw)) {
    return raw.length > 0 ? `${raw.length} 个附件` : '';
  }
  const text = String(raw);
  return /个$/.test(text) ? text : `${text} 个附件`;
}

function isUrgent(variables?: Record<string, unknown>): boolean {
  const raw = pickVariable(variables, ['紧急', 'urgency', 'priority']);
  if (raw === undefined || raw === null) return false;
  const text = String(raw);
  return ['紧急', '加急', '高', 'urgent', 'high'].some((key) =>
    text.includes(key),
  );
}

/** 截止时间倒计时；没有截止字段就不展示，等后端补 SLA 信息 */
function formatRemaining(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, ['截止', '期限', 'due']);
  if (raw === undefined || raw === null || raw === '') return '';
  const due = dayjs(String(raw));
  if (!due.isValid()) return '';
  const minutes = due.diff(dayjs(), 'minute');
  if (minutes < 0) return '已超时';
  if (minutes < 60) return `剩余 ${Math.max(1, minutes)} 分钟`;
  const hours = Math.ceil(minutes / 60);
  if (hours < 48) return `剩余 ${hours} 小时`;
  return `剩余 ${Math.floor(hours / 24)} 天`;
}

function relativeTime(value: string): string {
  if (!value) return '';
  const time = dayjs(value);
  if (!time.isValid()) return '';
  const minutes = dayjs().diff(time, 'minute');
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = dayjs().diff(time, 'hour');
  if (hours < 24) return `${hours} 小时前`;
  const days = dayjs().diff(time, 'day');
  if (days < 7) return `${days} 天前`;
  return time.format('MM-DD');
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
        <div className={styles.taskTitle}>{task.flowDefinitionName}</div>
        <div className={styles.taskTime}>{relativeTime(task.createTime)}</div>
      </div>

      <div className={styles.taskMeta}>
        <span className={styles.nodeTag}>{task.taskName}</span>
        <span className={styles.metaDot}>·</span>
        <span>{task.startByName} 发起</span>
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
        <section className={styles.pending}>
          <div className={styles.pendingLabel}>
            <ClockIcon size={13} />
            待我处理
          </div>
          <div className={styles.pendingMain}>
            <span className={styles.pendingNum}>
              {formatCount(pendingTotal)}
            </span>
            <span className={styles.pendingUnit}>项</span>
            <button
              type="button"
              className={styles.pendingAction}
              onClick={() => history.push('/todo')}
            >
              立即处理
              <ChevronRightIcon />
            </button>
          </div>

          <div className={styles.stats}>
            <div className={styles.stat}>
              <div className={styles.statNum}>{formatCount(startedTotal)}</div>
              <div className={styles.statLabel}>我发起的</div>
            </div>
            <div className={styles.stat}>
              <div className={styles.statNum}>
                {formatCount(unassignedTotal)}
              </div>
              <div className={styles.statLabel}>待认领</div>
            </div>
            <div className={styles.stat}>
              {/* 本月已办：后端暂无统计接口，先占位 */}
              <div className={styles.statNum}>{EMPTY_VALUE}</div>
              <div className={styles.statLabel}>本月已办</div>
            </div>
          </div>
        </section>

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
