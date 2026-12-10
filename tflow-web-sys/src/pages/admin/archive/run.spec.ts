import dayjs from 'dayjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { deleteWindowLimit, toDayjs, toRunBody } from './run';

/**
 * 「立即归档」弹框里两个时间都是可选的：
 * 填了才带给接口，没填就让后端按位点 / 保留天数补。
 *
 * 注意：ProForm 的日期字段回写的是 `'YYYY-MM-DD HH:mm:ss'` 字符串，
 * 不是 Dayjs —— 这里主要就是防这个（直接 .toISOString() 会报 not a function）。
 */
describe('归档弹框的窗口转换', () => {
  const start = '2026-11-29 00:00:00';
  const end = '2026-11-30 00:00:00';
  const purgeStart = '2026-11-22 00:00:00';
  const purgeEnd = '2026-11-23 00:00:00';

  beforeEach(() => {
    localStorage.setItem('timezone', 'UTC');
  });

  afterEach(() => {
    localStorage.removeItem('timezone');
  });

  it('两个窗口都填了就都带给接口', () => {
    const body = toRunBody({
      archiveWindow: [start, end],
      deleteWindow: [purgeStart, purgeEnd],
    });

    expect(body.windowStart).toBe('2026-11-29T00:00:00.000Z');
    expect(body.windowEnd).toBe('2026-11-30T00:00:00.000Z');
    expect(body.deleteStart).toBe('2026-11-22T00:00:00.000Z');
    expect(body.deleteEnd).toBe('2026-11-23T00:00:00.000Z');
  });

  it('按用户选择的时区解析，而不是浏览器本地时区', () => {
    localStorage.setItem('timezone', 'America/Los_Angeles');
    const body = toRunBody({
      archiveWindow: [start, end],
      deleteWindow: [purgeStart, purgeEnd],
    });

    expect(body.windowStart).toBe('2026-11-29T08:00:00.000Z');
    expect(body.windowEnd).toBe('2026-11-30T08:00:00.000Z');
    expect(body.deleteStart).toBe('2026-11-22T08:00:00.000Z');
    expect(body.deleteEnd).toBe('2026-11-23T08:00:00.000Z');
  });

  it('只填备份时间时不带清理窗口（后端按保留天数推）', () => {
    const body = toRunBody({ archiveWindow: [start, end] });

    expect(body.windowStart).toBe('2026-11-29T00:00:00.000Z');
    expect(body.windowEnd).toBe('2026-11-30T00:00:00.000Z');
    expect(body).not.toHaveProperty('deleteStart');
    expect(body).not.toHaveProperty('deleteEnd');
  });

  it('只填清理时间时不带备份窗口（后端接位点往后一天）', () => {
    const body = toRunBody({ deleteWindow: [purgeStart, purgeEnd] });

    expect(body.deleteStart).toBe('2026-11-22T00:00:00.000Z');
    expect(body.deleteEnd).toBe('2026-11-23T00:00:00.000Z');
    expect(body).not.toHaveProperty('windowStart');
    expect(body).not.toHaveProperty('windowEnd');
  });

  it('两个都不填就发空对象，全部交给后端默认值', () => {
    expect(toRunBody({})).toEqual({});
  });

  it('窗口只选了一头（picker 还没选完）也不带给接口', () => {
    const body = toRunBody({
      archiveWindow: [start] as unknown as [string, string],
    });

    expect(body).toEqual({});
  });

  it('字段值是 Dayjs 时同样能转（换 dateFormatter 的情况）', () => {
    const body = toRunBody({ archiveWindow: [dayjs(start), dayjs(end)] });

    expect(body.windowStart).toBe('2026-11-29T00:00:00.000Z');
    expect(body.windowEnd).toBe('2026-11-30T00:00:00.000Z');
  });

  it('字段值 → dayjs：空值和非法值都返回 undefined', () => {
    expect(toDayjs(undefined)).toBeUndefined();
    expect(toDayjs('')).toBeUndefined();
    expect(toDayjs('不是时间')).toBeUndefined();
    expect(toDayjs(start)?.format('YYYY-MM-DD HH:mm:ss')).toBe(start);
  });

  it('清理窗口的上限是备份位点，位点未知时不限制', () => {
    expect(deleteWindowLimit('2026-11-30T00:00:00.000Z')?.toISOString()).toBe(
      '2026-11-30T00:00:00.000Z',
    );
    expect(deleteWindowLimit(null)).toBeUndefined();
    expect(deleteWindowLimit(undefined)).toBeUndefined();
  });
});
