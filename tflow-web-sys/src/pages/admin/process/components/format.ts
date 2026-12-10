import dayjs from 'dayjs';

/**
 * 时间与耗时格式化 —— 审批页各 tab 共用。
 *
 * `dayjs` 的 utc / timezone 插件已在 src/app.tsx 注册，这里直接用 `.tz()`。
 */

/** 按用户时区格式化时间；无值返回 `-` */
export const formatDateTime = (dateStr?: string | null): string => {
  if (!dateStr) return '-';
  const tz = localStorage.getItem('timezone') || 'UTC';
  return dayjs(dateStr).tz(tz).format('YYYY-MM-DD HH:mm');
};

/**
 * 节点耗时：`3 天 2 小时` / `45 分钟` / `不足 1 分钟`。
 * `end` 为空表示仍在处理中，返回 `undefined` 交由调用方决定文案。
 */
export const formatDuration = (
  start?: string,
  end?: string | null,
): string | undefined => {
  if (!start || !end) return undefined;
  const minutes = dayjs(end).diff(dayjs(start), 'minute');
  if (Number.isNaN(minutes) || minutes < 0) return undefined;
  if (minutes < 1) return '不足 1 分钟';
  if (minutes < 60) return `${minutes} 分钟`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const restMinutes = minutes % 60;
    return restMinutes ? `${hours} 小时 ${restMinutes} 分钟` : `${hours} 小时`;
  }

  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours ? `${days} 天 ${restHours} 小时` : `${days} 天`;
};

/**
 * 字节数格式化 —— 实现在 `@/utils/format`，附件列表与表单 Upload 的只读态共用
 * （小文件按 KB 显示，避免出现 `0.0MB`）。
 */
export { formatSize } from '@/utils/format';

/**
 * 附件 id → 文件接口的 file id。
 *
 * 附件列表里的 id 形如 `ATT-12`（后缀就是 `sys_file.id`），
 * 而 `GET /files/{id}/content`、`DELETE /files/{id}` 要的是纯数字 id。
 */
export const attachmentFileId = (id: string): string =>
  id.includes('-') ? (id.split('-').pop() ?? id) : id;
