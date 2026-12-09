import { describe, expect, it } from 'vitest';
import { ALLOW_REPLACE_ITEMS } from './CustomReplaceMenuProvider';

describe('CustomReplaceMenuProvider（替换菜单白名单）', () => {
  it('并行 / 排他网关可以互转', () => {
    expect(ALLOW_REPLACE_ITEMS).toContain('replace-with-exclusive-gateway');
    expect(ALLOW_REPLACE_ITEMS).toContain('replace-with-parallel-gateway');
  });

  it('不放出其它网关类型', () => {
    expect(ALLOW_REPLACE_ITEMS).not.toContain('replace-with-inclusive-gateway');
    expect(ALLOW_REPLACE_ITEMS).not.toContain('replace-with-complex-gateway');
    expect(ALLOW_REPLACE_ITEMS).not.toContain(
      'replace-with-event-based-gateway',
    );
  });
});
