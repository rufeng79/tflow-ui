import { history } from '@@/exports';
import dayjs from 'dayjs';
import type { TaskItem } from '@/services/types';
import styles from './TaskCard.module.css';

/** 今天只显示时分，跨天带上月日 —— 待办列表里最常见的时间诉求 */
function formatTime(value: string): string {
  if (!value) return '';
  const time = dayjs(value);
  return time.isSame(dayjs(), 'day')
    ? time.format('HH:mm')
    : time.format('MM-DD HH:mm');
}

export function TaskCard({ task }: { task: TaskItem }) {
  return (
    <div
      className={styles.card}
      onClick={() => history.push(`/detail/${task.id}`)}
    >
      <div className={styles.head}>
        <div className={styles.title}>{task.flowDefinitionName}</div>
        {task.sameAsStarter === 1 ? (
          <span className="tag tag--pending">本人自审</span>
        ) : (
          <span className="tag tag--pending">待处理</span>
        )}
      </div>

      <div className={styles.meta}>
        <span className="ellipsis">{task.taskName}</span>
        <i className={styles.dot} />
        <span className="ellipsis">{task.startByName}</span>
      </div>

      <div className={styles.foot}>
        <span>{formatTime(task.createTime)}</span>
        <span>查看详情</span>
      </div>
    </div>
  );
}
