import { history } from '@@/exports';
import { ChevronRightIcon } from '@/components/icons';
import type { TaskItem, TaskListType } from '@/services/types';
import {
  clockTime,
  formatAmount,
  formatRemaining,
  isUrgent,
  starterOf,
  taskTitle,
} from '@/utils/task';
import styles from './TaskCard.module.css';

/** 列表类型 → 状态标签文案；我发起的没有状态字段，先不渲染标签 */
const STATUS_BY_TYPE: Partial<
  Record<TaskListType, { label: string; tone: string }>
> = {
  todo: { label: '待处理', tone: 'warn' },
  unassigned: { label: '待认领', tone: 'brand' },
};

const ACTION_BY_TYPE: Record<TaskListType, string> = {
  todo: '处理',
  unassigned: '认领',
  started: '查看',
};

interface TaskCardProps {
  task: TaskItem;
  type: TaskListType;
}

/** 待办列表行：标题 / 时间、节点 · 发起人、状态标签 + 金额 + 操作 */
export function TaskCard({ task, type }: TaskCardProps) {
  const status = STATUS_BY_TYPE[type];
  const amount = formatAmount(task.variables);
  const remaining = formatRemaining(task.variables);
  const urgent = isUrgent(task.variables);
  const sameAsStarter = task.sameAsStarter === 1;

  return (
    <button
      type="button"
      className={styles.row}
      onClick={() => history.push(`/detail/${task.id}`)}
    >
      <span className={styles.head}>
        <span className={styles.title}>{taskTitle(task)}</span>
        <span className={styles.time}>{clockTime(task.createTime)}</span>
      </span>

      <span className={styles.meta}>
        <span className="ellipsis">{task.taskName}</span>
        <i className={styles.dot} />
        <span className="ellipsis">{starterOf(task)} 发起</span>
      </span>

      <span className={styles.foot}>
        <span className={styles.tags}>
          {status && (
            <span className={`${styles.chip} ${styles[status.tone]}`}>
              {status.label}
            </span>
          )}
          {remaining && (
            <span className={`${styles.chip} ${styles.danger}`}>
              {remaining}
            </span>
          )}
          {urgent && (
            <span className={`${styles.chip} ${styles.warn}`}>加急</span>
          )}
          {sameAsStarter && (
            <span className={`${styles.chip} ${styles.brand}`}>本人自审</span>
          )}
          {sameAsStarter && <span className={styles.hint}>处理人即发起人</span>}
          {amount && <span className={styles.amount}>{amount}</span>}
        </span>

        <span className={styles.action}>
          {ACTION_BY_TYPE[type]}
          <ChevronRightIcon />
        </span>
      </span>
    </button>
  );
}
