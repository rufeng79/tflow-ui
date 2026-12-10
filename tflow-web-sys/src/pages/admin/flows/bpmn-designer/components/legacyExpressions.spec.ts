import { describe, expect, it, vi } from 'vitest';
import { parseExpressionEnvelope } from './expressions';
import { migrateLegacyExpressions } from './legacyExpressions';

/** 只造迁移逻辑用到的 bpmn-js 服务 */
const modelerWith = (businessObject: any, multi: any = undefined) => {
  const updateProperties = vi.fn();
  const modeler = {
    get: (name: string) => {
      if (name === 'modeling') return { updateProperties };
      if (name === 'bpmnFactory') {
        return {
          create: (type: string, props: object) => ({ $type: type, ...props }),
        };
      }
      if (name === 'elementRegistry') {
        return {
          filter: () => [{ type: 'bpmn:UserTask', businessObject }],
        };
      }
      return {};
    },
  };
  if (!businessObject.get) {
    businessObject.get = (prop: string) =>
      prop === 'loopCharacteristics' ? multi : undefined;
  }
  return { modeler: modeler as any, updateProperties };
};

describe('老 BPMN 表达式迁移', () => {
  it('把处理人 / 候选人的裸 UEL 换成信封', () => {
    const businessObject: any = {
      get: () => undefined,
    };
    const props: Record<string, string> = {
      // biome-ignore lint/suspicious/noTemplateCurlyInString: 老 XML 里的表达式字面量
      'flowable:assignee': '${flowUtils.director(applyUserId)}',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: 老 XML 里的表达式字面量
      'flowable:candidateUsers': '${approver}',
    };
    businessObject.get = (prop: string) => props[prop];
    const { modeler, updateProperties } = modelerWith(businessObject);

    expect(migrateLegacyExpressions(modeler)).toBe(1);
    const written = updateProperties.mock.calls[0]?.[1];
    expect(
      parseExpressionEnvelope(written['flowable:assignee'])?.expressionType,
    ).toBe('director');
    expect(
      parseExpressionEnvelope(written['flowable:candidateUsers'])
        ?.expressionType,
    ).toBe('variable');
  });

  it('把会签集合 / 完成条件换成信封', () => {
    const multi: any = {
      $type: 'bpmn:MultiInstanceLoopCharacteristics',
      get: (prop: string) =>
        prop === 'flowable:collection'
          ? // biome-ignore lint/suspicious/noTemplateCurlyInString: 老 XML 里的表达式字面量
            "${flowUtils.strToList('1,2,3')}"
          : prop === 'completionCondition'
            ? // biome-ignore lint/suspicious/noTemplateCurlyInString: 老 XML 里的表达式字面量
              { body: '${nrOfCompletedInstances/nrOfInstances >= 0.5}' }
            : undefined,
    };
    const { modeler, updateProperties } = modelerWith({}, multi);

    migrateLegacyExpressions(modeler);
    const written = updateProperties.mock.calls[0]?.[1];
    expect(
      parseExpressionEnvelope(written['flowable:collection'])?.expressionType,
    ).toBe('strToList');
    expect(
      parseExpressionEnvelope(written.completionCondition.body)?.expressionType,
    ).toBe('completionCondition');
  });
});
