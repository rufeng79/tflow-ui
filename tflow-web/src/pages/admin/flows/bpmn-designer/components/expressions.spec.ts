import { describe, expect, it } from 'vitest';
import {
  buildCollectionExpression,
  buildCompletionCondition,
  buildDirectorExpression,
  buildVariableExpression,
  EXPRESSION_TYPE_COLLECTION,
  EXPRESSION_TYPE_COMPLETION,
  EXPRESSION_TYPE_DIRECTOR,
  EXPRESSION_TYPE_VARIABLE,
  parseExpressionEnvelope,
} from './expressions';

describe('设计器表达式信封', () => {
  it('只写数据，信封能被原样读回', () => {
    const director = buildDirectorExpression();
    expect(parseExpressionEnvelope(director)).toEqual({
      expressionType: EXPRESSION_TYPE_DIRECTOR,
      params: { variable: 'applyUserId' },
    });

    const variable = buildVariableExpression('approver');
    expect(parseExpressionEnvelope(variable)).toEqual({
      expressionType: EXPRESSION_TYPE_VARIABLE,
      params: { name: 'approver' },
    });

    const collection = buildCollectionExpression('1, 2,3');
    expect(parseExpressionEnvelope(collection ?? '')).toEqual({
      expressionType: EXPRESSION_TYPE_COLLECTION,
      params: { value: '1,2,3' },
    });

    const completion = buildCompletionCondition(50);
    expect(parseExpressionEnvelope(completion)).toEqual({
      expressionType: EXPRESSION_TYPE_COMPLETION,
      params: { percentage: 50 },
    });
  });

  it('手写的 UEL 不是设计器信封', () => {
    expect(
      // biome-ignore lint/suspicious/noTemplateCurlyInString: 测试老的手写 UEL
      parseExpressionEnvelope('${flowUtils.director(applyUserId)}'),
    ).toBeNull();
    // biome-ignore lint/suspicious/noTemplateCurlyInString: 测试老的手写 UEL
    expect(parseExpressionEnvelope('${approver}')).toBeNull();
    // biome-ignore lint/suspicious/noTemplateCurlyInString: 测试老的手写 UEL
    expect(parseExpressionEnvelope("${'not-json'}")).toBeNull();
  });
});
