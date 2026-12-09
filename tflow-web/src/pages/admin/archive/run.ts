import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import type { ArchiveRunBody } from '@/services/archive/archives';
import { toUtcIso } from '@/utils/timezone';

/**
 * 表单里实际拿到的值有两种可能：ProField 默认把日期字段回写成
 * `'YYYY-MM-DD HH:mm:ss'` 字符串（dateTimeRange 的默认格式），
 * 换成别的 dateFormatter 时又可能是 Dayjs，所以这里两种都收。
 */
export type RangeValue = string | Dayjs;

/**
 * 「立即归档」的表单值：两个窗口都可以空着。
 *
 * 空着的那一头交给后端补：备份窗口接着上次位点往后一天，清理窗口按保留天数往前推。
 * 所以「只填备份」= 这次只补备份，「只填清理」= 这次只清一批老数据。
 */
export type RunFormValues = {
  archiveWindow?: [RangeValue, RangeValue];
  deleteWindow?: [RangeValue, RangeValue];
};

/** 字段值 → dayjs：字符串按浏览器本地时区解析，空值 / 非法值返回 undefined */
export const toDayjs = (value?: RangeValue | null): Dayjs | undefined => {
  if (!value) return undefined;
  const parsed = dayjs(value as string | Dayjs);
  return parsed.isValid() ? parsed : undefined;
};

/**
 * 只把填了的窗口带给接口 —— 没填的字段干脆不传，
 * 让后端按「不传 = 从位点推算」处理，别用空串或 1970 去顶。
 */
export const toRunBody = (values: RunFormValues): ArchiveRunBody => {
  const body: ArchiveRunBody = {};

  const [archiveStart, archiveEnd] = values.archiveWindow ?? [];
  const archiveStartIso = toUtcIso(archiveStart);
  const archiveEndIso = toUtcIso(archiveEnd);
  if (archiveStartIso && archiveEndIso) {
    body.windowStart = archiveStartIso;
    body.windowEnd = archiveEndIso;
  }

  const [deleteStart, deleteEnd] = values.deleteWindow ?? [];
  const deleteStartIso = toUtcIso(deleteStart);
  const deleteEndIso = toUtcIso(deleteEnd);
  if (deleteStartIso && deleteEndIso) {
    body.deleteStart = deleteStartIso;
    body.deleteEnd = deleteEndIso;
  }

  return body;
};

/**
 * 清理窗口最多能选到哪儿 = 备份位点（已经备份到哪儿）。
 *
 * 位点之后是最近的数据、还没到保留期，从热表删掉就查不到了；
 * 从没备份过（位点未知）时不做限制，此时后端也不会真的去删。
 */
export const deleteWindowLimit = (
  watermark?: string | null,
): Dayjs | undefined => toDayjs(watermark);
