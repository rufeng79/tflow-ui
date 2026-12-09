import dayjs from 'dayjs';
import { afterEach, describe, expect, it } from 'vitest';
import { toUtcDayEndIso, toUtcDayStartIso, toUtcIso } from './timezone';

describe('按用户选择的时区把时间转成 UTC ISO 串', () => {
  afterEach(() => {
    localStorage.removeItem('timezone');
  });

  it('没选过时区时按 UTC 解析（与请求头 X-Timezone 默认值一致）', () => {
    expect(toUtcIso('2026-12-09 08:30:00')).toBe('2026-12-09T08:30:00.000Z');
    expect(toUtcDayStartIso('2026-12-09')).toBe('2026-12-09T00:00:00.000Z');
    expect(toUtcDayEndIso('2026-12-09')).toBe('2026-12-09T23:59:59.999Z');
  });

  it('选了上海时区：墙上时间比 UTC 早 8 小时', () => {
    localStorage.setItem('timezone', 'Asia/Shanghai');
    expect(toUtcIso('2026-12-09 08:30:00')).toBe('2026-12-09T00:30:00.000Z');
    expect(toUtcDayStartIso('2026-12-09')).toBe('2026-12-08T16:00:00.000Z');
    expect(toUtcDayEndIso('2026-12-09')).toBe('2026-12-09T15:59:59.999Z');
  });

  it('选了洛杉矶时区：墙上时间比 UTC 晚 8 小时', () => {
    localStorage.setItem('timezone', 'America/Los_Angeles');
    expect(toUtcIso('2026-12-09 08:30:00')).toBe('2026-12-09T16:30:00.000Z');
    expect(toUtcDayStartIso('2026-12-09')).toBe('2026-12-09T08:00:00.000Z');
    expect(toUtcDayEndIso('2026-12-09')).toBe('2026-12-10T07:59:59.999Z');
  });

  it('控件回写的是 Dayjs 时同样按用户时区解析', () => {
    localStorage.setItem('timezone', 'America/Los_Angeles');
    expect(toUtcIso(dayjs('2026-12-09 08:30:00'))).toBe(
      '2026-12-09T16:30:00.000Z',
    );
  });

  it('空值和非法值返回 undefined，不发给后端', () => {
    expect(toUtcIso(undefined)).toBeUndefined();
    expect(toUtcIso(null)).toBeUndefined();
    expect(toUtcIso('')).toBeUndefined();
    expect(toUtcIso('不是时间')).toBeUndefined();
    expect(toUtcDayStartIso(undefined)).toBeUndefined();
    expect(toUtcDayEndIso('')).toBeUndefined();
  });

  it('时区名被写坏时退回 UTC，不让整个查询挂掉', () => {
    localStorage.setItem('timezone', 'Invalid/Zone');
    expect(toUtcDayStartIso('2026-12-09')).toBe('2026-12-09T00:00:00.000Z');
  });
});
