import { describe, expect, it } from 'vitest';
import {
  buildConditionConfigExtension,
  CONDITION_CONFIG_TYPE,
  readConditionConfigJson,
} from './conditionConfig';

const createBpmnFactory = () => ({
  create: (type: string, props: Record<string, unknown>) => ({
    $type: type,
    ...props,
  }),
});

describe('conditionConfig 扩展元素', () => {
  const element = {
    businessObject: {
      extensionElements: {
        values: [
          { $type: 'flowable:Other', value: 'keep' },
          { $type: CONDITION_CONFIG_TYPE, json: '{"old":true}' },
        ],
      },
    },
  } as any;

  it('读取已保存的 JSON', () => {
    expect(readConditionConfigJson(element)).toBe('{"old":true}');
    expect(readConditionConfigJson(null)).toBeUndefined();
  });

  it('重建时保留其它扩展，只替换 ConditionConfig', () => {
    const next = buildConditionConfigExtension(
      createBpmnFactory(),
      element.businessObject,
      '{"new":true}',
    );
    expect(next.values).toHaveLength(2);
    expect(next.values[0]).toMatchObject({ $type: 'flowable:Other' });
    expect(next.values[1]).toMatchObject({
      $type: CONDITION_CONFIG_TYPE,
      json: '{"new":true}',
    });
  });

  it('json 为空时删掉 ConditionConfig，且没有扩展时返回 undefined', () => {
    const next = buildConditionConfigExtension(
      createBpmnFactory(),
      element.businessObject,
    );
    expect(next.values).toHaveLength(1);
    expect(next.values[0].$type).toBe('flowable:Other');

    expect(
      buildConditionConfigExtension(createBpmnFactory(), {
        extensionElements: { values: [{ $type: CONDITION_CONFIG_TYPE }] },
      }),
    ).toBeUndefined();
  });
});
