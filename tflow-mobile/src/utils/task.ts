/**
 * 任务展示用的格式化工具
 *
 * 后端表单字段名由流程设计器决定，并不固定（「采购金额」/「报销金额」/「amount」…），
 * 所以这里统一用「关键字命中第一个字段」的宽松策略取数；取不到就不渲染，
 * 交给后端补字段，而不是在前端硬编某个流程的字段名。
 *
 * 工作台和待办页共用，避免两份规则跑偏。
 */

import dayjs from 'dayjs';
import type { TaskItem } from '@/services/types';

export const EMPTY_VALUE = '—';

/** 业务标题关键字：标题/事由/名称… 优先级按数组顺序 */
const TITLE_KEYWORDS = [
  '标题',
  '事由',
  '名称',
  '题目',
  'title',
  'subject',
  'reason',
];
const AMOUNT_KEYWORDS = ['金额', 'amount'];
const ATTACHMENT_KEYWORDS = ['附件'];
const URGENT_KEYWORDS = ['紧急', 'urgency', 'priority'];
const DEADLINE_KEYWORDS = ['截止', '期限', 'due'];

/** 标题里的业务名截断长度，超过就省略，避免长事由把整行撑爆 */
const TITLE_SNIPPET = 18;

export function pickVariable(
  variables: Record<string, unknown> | undefined,
  keywords: string[],
): unknown {
  if (!variables) return undefined;
  const hit = Object.entries(variables).find(([key]) =>
    keywords.some((keyword) =>
      key.toLowerCase().includes(keyword.toLowerCase()),
    ),
  );
  return hit?.[1];
}

/** 业务标题，如「服务器扩容」 */
export function businessTitle(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, TITLE_KEYWORDS);
  if (raw === undefined || raw === null || raw === '') return '';
  const text = String(raw).trim();
  if (text.length <= TITLE_SNIPPET) return text;
  return `${text.slice(0, TITLE_SNIPPET)}…`;
}

/** 流程名称（后端字段 flow_name；旧字段兜底，字段切换期不会出现空标题） */
export function flowNameOf(task: TaskItem): string {
  return task.flow_name || task.flowDefinitionName || '';
}

/** 发起人姓名（后端字段 start_by_name，同上） */
export function starterOf(task: TaskItem): string {
  return task.start_by_name || task.startByName || '';
}

/** 列表标题：流程名称 · 业务标题；没有业务标题时只显示流程名 */
export function taskTitle(task: TaskItem): string {
  const suffix = businessTitle(task.variables);
  const name = flowNameOf(task);
  return suffix ? `${name} · ${suffix}` : name;
}

export function formatAmount(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, AMOUNT_KEYWORDS);
  if (raw === undefined || raw === null || raw === '') return '';
  const text = String(raw).replace(/,/g, '').trim();
  const num = Number(text);
  if (!Number.isFinite(num)) return String(raw);
  return `¥ ${num.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
}

export function formatAttachments(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, ATTACHMENT_KEYWORDS);
  if (raw === undefined || raw === null || raw === '') return '';
  if (Array.isArray(raw)) {
    return raw.length > 0 ? `${raw.length} 个附件` : '';
  }
  const text = String(raw);
  return /个$/.test(text) ? text : `${text} 个附件`;
}

export function isUrgent(variables?: Record<string, unknown>): boolean {
  const raw = pickVariable(variables, URGENT_KEYWORDS);
  if (raw === undefined || raw === null) return false;
  const text = String(raw);
  return ['紧急', '加急', '高', 'urgent', 'high'].some((key) =>
    text.includes(key),
  );
}

/** 截止时间倒计时；没有截止字段就不展示，等后端补 SLA 信息 */
export function formatRemaining(variables?: Record<string, unknown>): string {
  const raw = pickVariable(variables, DEADLINE_KEYWORDS);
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

/** 「10 分钟前」这类相对时间，工作台最近待办用 */
export function relativeTime(value: string): string {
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

/** 列表里的时间戳：今天只给时分，昨天带「昨天」，更早给月日 */
export function clockTime(value: string): string {
  if (!value) return '';
  const time = dayjs(value);
  if (!time.isValid()) return '';
  const today = dayjs();
  if (time.isSame(today, 'day')) return time.format('HH:mm');
  if (time.isSame(today.subtract(1, 'day'), 'day')) {
    return `昨天 ${time.format('HH:mm')}`;
  }
  return time.format('MM-DD HH:mm');
}

/** 按天分组的 key，用于待办列表「今天 / 昨天 / 12-11」分组 */
export function dayKey(value: string): string {
  const time = dayjs(value);
  return time.isValid() ? time.format('YYYY-MM-DD') : '';
}

export function dayLabel(key: string): string {
  const today = dayjs();
  if (key === today.format('YYYY-MM-DD')) return '今天';
  if (key === today.subtract(1, 'day').format('YYYY-MM-DD')) return '昨天';
  const time = dayjs(key);
  if (!time.isValid()) return '更早';
  return time.isSame(today, 'year')
    ? time.format('MM-DD')
    : time.format('YYYY-MM-DD');
}

export interface TaskGroup {
  key: string;
  label: string;
  tasks: TaskItem[];
}

/** 按创建时间把任务分组，保持后端返回的顺序（新的在前） */
export function groupByDay(tasks: TaskItem[]): TaskGroup[] {
  const groups: TaskGroup[] = [];
  const index = new Map<string, TaskGroup>();

  tasks.forEach((task) => {
    const key = dayKey(task.createTime);
    let group = index.get(key);
    if (!group) {
      group = { key, label: dayLabel(key), tasks: [] };
      index.set(key, group);
      groups.push(group);
    }
    group.tasks.push(task);
  });

  return groups;
}
