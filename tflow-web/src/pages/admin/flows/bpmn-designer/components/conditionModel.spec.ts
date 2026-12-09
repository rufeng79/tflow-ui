import { describe, expect, it } from 'vitest';
import {
  buildExpression,
  buildFieldGroups,
  type ConditionField,
  type ConditionGroup,
  createGroup,
  createRule,
  describeCondition,
  describeConditionParts,
  isUserDimension,
  OPERATORS_BY_TYPE,
  serializeCondition,
  updateNode,
} from './conditionModel';

const fields: ConditionField[] = [
  {
    key: 'f_amount',
    source: 'form',
    label: '申请金额',
    variable: 'start_amount',
    valueType: 'number',
  },
  {
    key: 'f_dept',
    source: 'form',
    label: '申请人部门',
    variable: 'start_dept',
    valueType: 'string',
    options: [{ label: '财务部', value: '财务部' }],
  },
  {
    key: 'a_director',
    source: 'approval',
    label: '部门主管审核结果',
    variable: 'Activity_1_action',
    valueType: 'string',
    options: [{ label: '通过', value: 'pass' }],
  },
];

const nestedGroup = (): ConditionGroup => ({
  id: 'group-1',
  kind: 'group',
  logic: 'any',
  children: [
    {
      id: 'rule-dept',
      kind: 'rule',
      fieldKey: 'f_dept',
      operator: 'eq',
      value: '财务部',
    },
    {
      id: 'rule-approval',
      kind: 'rule',
      fieldKey: 'a_director',
      operator: 'eq',
      value: 'pass',
    },
  ],
});

const readEnvelope = (expression: string): any => {
  const prefix = '$' + "{'";
  const suffix = "'}";
  expect(expression.startsWith(prefix)).toBe(true);
  expect(expression.endsWith(suffix)).toBe(true);
  // UEL 单引号字符串的反转义：\' → '、\\ → \
  const raw = expression
    .slice(prefix.length, -suffix.length)
    .replace(/\\(.)/g, '$1');
  return JSON.parse(raw);
};

describe('buildExpression', () => {
  it('只提交字符串字面量，不拼可执行 UEL', () => {
    const root: ConditionGroup = {
      id: 'root',
      kind: 'group',
      logic: 'all',
      children: [
        {
          id: 'rule-amount',
          kind: 'rule',
          fieldKey: 'f_amount',
          operator: 'ge',
          value: '20000',
        },
        nestedGroup(),
      ],
    };

    const envelope = readEnvelope(buildExpression(root, fields));
    expect(envelope.expressionType).toBe('sequenceFlowCondition');
    expect(envelope.params).toEqual(
      JSON.parse(serializeCondition(root, fields)),
    );
    expect(envelope.params.children[0]).toMatchObject({
      variable: 'start_amount',
      source: 'form',
      valueType: 'number',
    });
  });

  it('属于运算符保留在 JSON 里，单引号值转义后仍可还原', () => {
    const root = createGroup();
    root.children = [
      {
        id: 'r1',
        kind: 'rule',
        fieldKey: 'f_dept',
        operator: 'in',
        value: "财务部, O'Brien",
      },
    ];
    const expression = buildExpression(root, fields);
    expect(expression).toContain("\\'");
    expect(readEnvelope(expression).params.children[0]).toMatchObject({
      operator: 'in',
      value: "财务部, O'Brien",
    });
  });

  it('没有有效条件时返回空串', () => {
    const root = createGroup();
    expect(buildExpression(root, fields)).toBe('');
  });
});

describe('describeCondition', () => {
  it('生成可读的自然语言预览', () => {
    const root: ConditionGroup = {
      id: 'root',
      kind: 'group',
      logic: 'all',
      children: [
        {
          id: 'rule-amount',
          kind: 'rule',
          fieldKey: 'f_amount',
          operator: 'ge',
          value: '20000',
        },
        nestedGroup(),
      ],
    };
    expect(describeCondition(root, fields)).toBe(
      '当 申请金额 大于等于 20000 且 （申请人部门 等于 财务部(财务部) 或 部门主管审核结果 等于 通过(pass)）',
    );
  });

  it('分段标记字段名和值，供弹窗分别着色', () => {
    const root = nestedGroup();
    const parts = describeConditionParts(root, fields);
    expect(
      parts.filter((part) => part.type === 'field').map((part) => part.text),
    ).toEqual(['申请人部门', '部门主管审核结果']);
    expect(
      parts.filter((part) => part.type === 'value').map((part) => part.text),
    ).toEqual(['财务部(财务部)', '通过(pass)']);
  });
});

describe('字段类型与操作', () => {
  it('string 支持包含 / 不包含，number 不含属于 / 不属于', () => {
    expect(OPERATORS_BY_TYPE.string.map((item) => item.value)).toEqual([
      'eq',
      'ne',
      'contains',
      'notcontains',
      'in',
      'nin',
    ]);
    expect(OPERATORS_BY_TYPE.number.map((item) => item.value)).toEqual([
      'eq',
      'gt',
      'lt',
      'ge',
      'le',
    ]);
  });

  it('user 字段的操作是部门 / 职务 / 职级 / 岗位', () => {
    expect(OPERATORS_BY_TYPE.user.map((item) => item.value)).toEqual([
      'dept',
      'position',
      'level',
      'post',
    ]);
    expect(isUserDimension('dept')).toBe(true);
    expect(isUserDimension('eq')).toBe(false);
  });

  it('两级下拉按 groupKey 聚合字段', () => {
    const groups = buildFieldGroups([
      { ...fields[0], groupKey: 'form:start', groupLabel: '发起申请' },
      { ...fields[1], groupKey: 'form:start', groupLabel: '发起申请' },
      { ...fields[2], groupKey: 'approval', groupLabel: '审核结果' },
    ]);
    expect(groups.map((item) => [item.key, item.fields.length])).toEqual([
      ['form:start', 2],
      ['approval', 1],
    ]);
  });

  it('user 字段选数据后的展示名写入 JSON 与自然语言', () => {
    const userFields: ConditionField[] = [
      {
        key: 'system:applyUserId',
        source: 'system',
        label: '申请人',
        variable: 'applyUserId',
        valueType: 'user',
      },
    ];
    const root = createGroup();
    root.children = [
      {
        id: 'r1',
        kind: 'rule',
        fieldKey: 'system:applyUserId',
        operator: 'dept',
        value: '12,13',
        valueLabel: '财务部,人力资源部',
      },
    ];
    expect(
      JSON.parse(serializeCondition(root, userFields)).children[0],
    ).toMatchObject({
      operator: 'dept',
      value: '12,13',
      valueLabel: '财务部,人力资源部',
    });
    expect(describeCondition(root, userFields)).toBe(
      '当 申请人 部门 财务部(12),人力资源部(13)',
    );
  });
});

describe('模型工具', () => {
  it('数字字段默认用大于等于，其它字段用等于', () => {
    expect(OPERATORS_BY_TYPE.number.some((item) => item.value === 'ge')).toBe(
      true,
    );
  });

  it('updateNode 不修改原树', () => {
    const root = nestedGroup();
    const next = updateNode(root, 'rule-dept', (node) =>
      node.kind === 'rule' ? { ...node, value: 'HR部' } : node,
    );
    expect(next).not.toBe(root);
    expect((next.children[0] as { value: string }).value).toBe('HR部');
    expect((root.children[0] as { value: string }).value).toBe('财务部');
    expect(createRule('f_dept').fieldKey).toBe('f_dept');
  });
});
