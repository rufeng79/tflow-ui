const numberFormatter = new Intl.NumberFormat('en-US');

/**
 * Format a number with thousand separators.
 * Replaces numeral(val).format('0,0')
 */
export const formatNumber = (val: number | string): string => {
  const parsed = Number(val);
  return Number.isFinite(parsed) ? numberFormatter.format(parsed) : '';
};

/**
 * Format a number as yuan currency string.
 * Replaces `¥ ${numeral(val).format('0,0')}`
 */
export const formatYuan = (val: number | string) => `¥ ${formatNumber(val)}`;

/**
 * 文件大小：`B` / `KB` / `MB`（附件列表与表单 Upload 的只读态共用）。
 *
 * 小于 1MB 的按 KB 取整显示 —— 表单里的小文件按 MB 保留一位小数会变成 `0.0MB`。
 * 无值或非法值返回 `-`。
 */
export const formatSize = (size?: number | string | null): string => {
  const bytes = typeof size === 'string' ? Number(size) : size;
  if (!bytes || Number.isNaN(bytes)) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};
