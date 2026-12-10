import dayjs, { type Dayjs } from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);
dayjs.extend(timezone);

const DEFAULT_TIMEZONE = 'UTC';

type TimeValue = Dayjs | string | Date;

/** 右上角「时区 / Timezone」菜单选中的时区，和请求头 X-Timezone 同源 */
const getUserTimezone = (): string =>
  localStorage.getItem('timezone') || DEFAULT_TIMEZONE;

/**
 * 把控件里的「墙上时间」按用户选中的时区解释成 UTC 时刻再发给后端。
 *
 * DatePicker / RangePicker 给的是浏览器本地时区的 Dayjs，直接 toISOString()
 * 用的是浏览器时区，跟用户选的时区无关（截图里选了洛杉矶却仍按上海换算）。
 * 这里先把墙上时间取出来，再用 dayjs.tz 按用户时区定位到真实时刻。
 */
const toIsoInUserTimezone = (
  value?: TimeValue | null,
  boundary?: 'start' | 'end',
): string | undefined => {
  if (!value) return undefined;
  const source = dayjs(value);
  if (!source.isValid()) return undefined;

  const anchored =
    boundary === 'start'
      ? source.startOf('day')
      : boundary === 'end'
        ? source.endOf('day')
        : source;
  const wallClock = anchored.format('YYYY-MM-DD HH:mm:ss.SSS');
  const tz = getUserTimezone();

  try {
    const time =  dayjs.tz(wallClock, tz).toISOString();
    console.log(time)
    return time;
  } catch {
    // localStorage 里是被写坏的时区名时退回 UTC，不让整个查询挂掉
    return dayjs.tz(wallClock, DEFAULT_TIMEZONE).toISOString();
  }
};

/** 具体时间点 → 后端 ISO-8601（按用户选择的时区解析） */
export const toUtcIso = (value?: TimeValue | null): string | undefined =>
  toIsoInUserTimezone(value);

/** 日期区间起点：所选日期的 00:00:00.000（用户时区） */
export const toUtcDayStartIso = (
  value?: TimeValue | null,
): string | undefined => toIsoInUserTimezone(value, 'start');

/** 日期区间终点：所选日期的 23:59:59.999（用户时区） */
export const toUtcDayEndIso = (value?: TimeValue | null): string | undefined =>
  toIsoInUserTimezone(value, 'end');
