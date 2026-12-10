import { escapeUelString } from './conditionModel';

/**
 * 设计器往 BPMN 里写的是 JSON 信封，不是可执行 UEL。
 * 这些 code 与后端 BpmExpressionType 一一对应：后端按 type 生成真正的表达式。
 */
export const EXPRESSION_TYPE_VARIABLE = 'variable';
export const EXPRESSION_TYPE_DIRECTOR = 'director';
export const EXPRESSION_TYPE_COLLECTION = 'strToList';
export const EXPRESSION_TYPE_COMPLETION = 'completionCondition';

export type ExpressionEnvelope = {
  expressionType: string;
  params: Record<string, unknown>;
};

/**
 * 表达式字面量：`${'{"expressionType":"...","params":{...}}'}`。
 * JSON 按 UEL 单引号字符串规则转义，参数只当数据。
 */
export const buildExpressionEnvelope = (
  expressionType: string,
  params: Record<string, unknown>,
): string => {
  const json = escapeUelString(JSON.stringify({ expressionType, params }));
  return `\${'${json}'}`;
};

const LITERAL_EXPRESSION = /^\$\{\s*'((?:[^'\\]|\\.)*)'\s*\}$/;

/** 不是设计器信封（老节点 / 手写的 UEL）返回 null */
export const parseExpressionEnvelope = (
  expression?: string,
): ExpressionEnvelope | null => {
  const matched = LITERAL_EXPRESSION.exec((expression ?? '').trim());
  if (!matched) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(matched[1].replace(/\\(.)/g, '$1'));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const envelope = parsed as {
    expressionType?: unknown;
    params?: unknown;
  };
  if (typeof envelope.expressionType !== 'string') return null;
  if (
    !envelope.params ||
    typeof envelope.params !== 'object' ||
    Array.isArray(envelope.params)
  ) {
    return null;
  }
  return {
    expressionType: envelope.expressionType,
    params: envelope.params as Record<string, unknown>,
  };
};

/** 流程变量：会签实例的办理人取多实例变量 */
export const buildVariableExpression = (name: string): string =>
  buildExpressionEnvelope(EXPRESSION_TYPE_VARIABLE, { name });

/** 直接主管：变量名由后端按 type 写进 flowUtils.director(...) */
export const buildDirectorExpression = (): string =>
  buildExpressionEnvelope(EXPRESSION_TYPE_DIRECTOR, {
    variable: 'applyUserId',
  });

/** 会签参与人编码 → 信封，编码只是数据 */
export const buildCollectionExpression = (
  value?: string,
): string | undefined => {
  const codes = (value ?? '')
    .split(',')
    .map((code) => code.trim())
    .filter(Boolean);
  if (!codes.length) return undefined;
  return buildExpressionEnvelope(EXPRESSION_TYPE_COLLECTION, {
    value: codes.join(','),
  });
};

/** 通过比例 P（1~100）→ 信封，后端换算成比例表达式 */
export const buildCompletionCondition = (percentage: number): string =>
  buildExpressionEnvelope(EXPRESSION_TYPE_COMPLETION, { percentage });
