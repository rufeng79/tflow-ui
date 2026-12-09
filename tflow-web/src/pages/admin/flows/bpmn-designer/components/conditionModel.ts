/**
 * 流转条件的可视化配置模型。
 *
 * 设计器只把最终 UEL 表达式写进 `bpmn:conditionExpression`；
 * 结构化配置另存到 `flowable:ConditionConfig` 扩展元素，便于再次打开时回到表单。
 */

export type ConditionLogic = 'all' | 'any';
export type ConditionSource = 'system' | 'form' | 'approval';
export type ConditionValueType = 'string' | 'number' | 'boolean' | 'user';
export type ConditionOperator =
  | 'eq'
  | 'ne'
  | 'gt'
  | 'ge'
  | 'lt'
  | 'le'
  | 'in'
  | 'nin'
  | 'contains'
  | 'notcontains'
  | 'dept'
  | 'position'
  | 'level'
  | 'post';

/** user 字段的「操作」实际是要按哪个维度选数据 */
export type UserDimension = Extract<
  ConditionOperator,
  'dept' | 'position' | 'level' | 'post'
>;

export const USER_DIMENSIONS: UserDimension[] = [
  'dept',
  'position',
  'level',
  'post',
];

export const isUserDimension = (
  operator: ConditionOperator,
): operator is UserDimension =>
  (USER_DIMENSIONS as ConditionOperator[]).includes(operator);

export type ConditionField = {
  /** 下拉选项的 value，也是配置里保存的引用 */
  key: string;
  source: ConditionSource;
  /** 字段在「字段」下拉里的展示名 */
  label: string;
  /** UEL 里的真实变量名（已带 start_ / 节点 Key 前缀） */
  variable: string;
  valueType: ConditionValueType;
  options?: { label: string; value: string }[];
  /** 第一级「表单 / 来源」下拉的 key */
  groupKey?: string;
  /** 第一级「表单 / 来源」下拉的展示名 */
  groupLabel?: string;
};

export type ConditionRule = {
  id: string;
  kind: 'rule';
  /** 第一级下拉选中的表单 / 来源，仅用于回显 */
  groupKey?: string;
  fieldKey: string;
  operator: ConditionOperator;
  value: string;
  /** user 字段选数据后的展示名，与 value（id）一起保存 */
  valueLabel?: string;
};

/** 一个表单 / 来源，以及它下面可选的字段 */
export type ConditionFieldGroup = {
  key: string;
  label: string;
  source: ConditionSource;
  fields: ConditionField[];
};

/** 兜底：老配置没存 groupKey 时，从字段来源推导 */
export const groupKeyOf = (field: ConditionField): string =>
  field.groupKey ??
  (field.source === 'system'
    ? 'system'
    : field.source === 'approval'
      ? 'approval'
      : `form:${field.key.split(':')[1]?.replace(/_[^_]+$/, '') ?? 'other'}`);

/** 按来源 / 表单把字段整理成两级下拉需要的分组 */
export const buildFieldGroups = (
  fields: ConditionField[],
): ConditionFieldGroup[] => {
  const groups: ConditionFieldGroup[] = [];
  const find = (key: string) => groups.find((item) => item.key === key);
  fields.forEach((field) => {
    const key = groupKeyOf(field);
    let group = find(key);
    if (!group) {
      group = {
        key,
        label:
          field.groupLabel ??
          (field.source === 'system'
            ? '系统字段'
            : field.source === 'approval'
              ? '审核结果'
              : '表单字段'),
        source: field.source,
        fields: [],
      };
      groups.push(group);
    }
    group.fields.push(field);
  });
  return groups;
};

export type ConditionGroup = {
  id: string;
  kind: 'group';
  logic: ConditionLogic;
  children: ConditionNode[];
};

export type ConditionNode = ConditionRule | ConditionGroup;

/** 自然语言预览的分段，字段 / 值由弹窗分别着绿色 / 黄色 */
export type ConditionTextPart = {
  type: 'text' | 'field' | 'value';
  text: string;
};

const OPERATOR_LABELS: Record<ConditionOperator, string> = {
  eq: '等于',
  ne: '不等于',
  gt: '大于',
  ge: '大于等于',
  lt: '小于',
  le: '小于等于',
  in: '属于',
  nin: '不属于',
  contains: '包含',
  notcontains: '不包含',
  dept: '部门',
  position: '职务',
  level: '职级',
  post: '岗位',
};

/** 不同字段类型可用的操作；user 的四个值是需要选取的数据维度 */
export const OPERATORS_BY_TYPE: Record<
  ConditionValueType,
  { value: ConditionOperator; label: string }[]
> = {
  string: [
    { value: 'eq', label: '等于' },
    { value: 'ne', label: '不等于' },
    { value: 'contains', label: '包含' },
    { value: 'notcontains', label: '不包含' },
    { value: 'in', label: '属于' },
    { value: 'nin', label: '不属于' },
  ],
  number: [
    { value: 'eq', label: '等于' },
    { value: 'gt', label: '大于' },
    { value: 'lt', label: '小于' },
    { value: 'ge', label: '大于等于' },
    { value: 'le', label: '小于等于' },
  ],
  boolean: [
    { value: 'eq', label: '等于' },
    { value: 'ne', label: '不等于' },
  ],
  user: [
    { value: 'dept', label: '部门' },
    { value: 'position', label: '职务' },
    { value: 'level', label: '职级' },
    { value: 'post', label: '岗位' },
  ],
};

/** 新条件默认操作：数字字段用「大于等于」，user 用「部门」，其它用「等于」 */
export const defaultOperatorOf = (field: ConditionField): ConditionOperator => {
  if (field.valueType === 'number') return 'ge';
  if (field.valueType === 'user') return 'dept';
  return 'eq';
};

export const createId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export const createRule = (fieldKey?: string): ConditionRule => ({
  id: createId(),
  kind: 'rule',
  fieldKey: fieldKey ?? '',
  operator: 'eq',
  value: '',
});

export const createGroup = (): ConditionGroup => ({
  id: createId(),
  kind: 'group',
  logic: 'all',
  children: [createRule()],
});

/** 在树里更新 / 删除节点，返回新树（不修改入参） */
const mapNode = (
  node: ConditionNode,
  id: string,
  update: (node: ConditionNode) => ConditionNode | undefined,
): ConditionNode | undefined => {
  if (node.id === id) return update(node);
  if (node.kind !== 'group') return node;
  const children = node.children
    .map((child) => mapNode(child, id, update))
    .filter((child): child is ConditionNode => Boolean(child));
  return { ...node, children };
};

export const updateNode = (
  root: ConditionGroup,
  id: string,
  update: (node: ConditionNode) => ConditionNode | undefined,
): ConditionGroup =>
  (mapNode(root, id, update) as ConditionGroup | undefined) ?? root;

export const addChild = (
  root: ConditionGroup,
  groupId: string,
  child: ConditionNode,
): ConditionGroup =>
  updateNode(root, groupId, (node) =>
    node.kind === 'group'
      ? { ...node, children: [...node.children, child] }
      : node,
  );

const splitValues = (value: string): string[] =>
  value
    .split(/[,，\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

const fieldOf = (rule: ConditionRule, fields: ConditionField[]) =>
  fields.find((item) => item.key === rule.fieldKey);

/** 至少一条条件选了字段并填了值，才允许确定 */
const ruleIsValid = (rule: ConditionRule, fields: ConditionField[]): boolean =>
  Boolean(fieldOf(rule, fields) && String(rule.value ?? '').trim());

const groupHasValid = (
  group: ConditionGroup,
  fields: ConditionField[],
): boolean =>
  group.children.some((child) =>
    child.kind === 'rule'
      ? ruleIsValid(child, fields)
      : groupHasValid(child, fields),
  );

export const hasValidCondition = groupHasValid;

/** 提交校验：所有条件行都必须选了字段并填了值 */
export const allRulesFilled = (
  group: ConditionGroup,
  fields: ConditionField[],
): boolean =>
  group.children.every((child) =>
    child.kind === 'rule'
      ? ruleIsValid(child, fields)
      : allRulesFilled(child, fields),
  );

/**
 * 把条件树序列化成自包含 JSON：每条规则带上真实流程变量名和值类型，
 * 后端 flowUtils.evaluateCondition 不需要再依赖设计器字段表就能求值。
 */
export const serializeCondition = (
  root: ConditionGroup,
  fields: ConditionField[],
): string => {
  const serializeGroup = (group: ConditionGroup): Record<string, unknown> => ({
    id: group.id,
    kind: 'group',
    logic: group.logic,
    children: group.children.map((child) => {
      if (child.kind === 'group') return serializeGroup(child);
      const field = fieldOf(child, fields);
      return {
        id: child.id,
        kind: 'rule',
        fieldKey: child.fieldKey,
        variable: field?.variable ?? child.fieldKey,
        source: field?.source ?? 'form',
        valueType: field?.valueType ?? 'string',
        operator: child.operator,
        value: child.value,
        ...(child.valueLabel ? { valueLabel: child.valueLabel } : {}),
      };
    }),
  });
  return JSON.stringify(serializeGroup(root));
};

/** UEL 单引号字符串里需要转义反斜杠和单引号 */
export const escapeUelString = (value: string): string =>
  value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

/** 表达式类型：由后端 BpmExpressionType 决定翻译成哪个 bean 方法 */
export const EXPRESSION_TYPE_SEQUENCE_FLOW = 'sequenceFlowCondition';

/**
 * 生成表达式：只提交一个「字符串字面量」`${'<JSON>'}`，JSON 是表达式的信封：
 *
 * ```
 * {"expressionType":"sequenceFlowCondition","params":{ ...条件树... }}
 * ```
 *
 * 设计器不拼任何可执行 UEL —— 后端解析这段 JSON、校验结构，
 * 再由 BpmExpressionManager 生成 `${flowUtils.evaluateCondition(execution, '...')}` 交给 Flowable。
 * 这样即使有人改了前端，也只能传数据，不能传表达式。
 *
 * 没有任何有效条件时返回空串。
 */
export const buildExpression = (
  root: ConditionGroup,
  fields: ConditionField[],
): string => {
  if (!groupHasValid(root, fields)) return '';
  const json = escapeUelString(
    JSON.stringify({
      expressionType: EXPRESSION_TYPE_SEQUENCE_FLOW,
      params: JSON.parse(serializeCondition(root, fields)),
    }),
  );
  return `\${'${json}'}`;
};

/**
 * 自然语言里的值统一显示成「名称(值)」：有 label 用 label，user 字段用 valueLabel，
 * 没配 label 时才只显示原值。值本身仍写进配置 JSON，后端求值不受展示影响。
 */
const describeValue = (rule: ConditionRule, field: ConditionField): string => {
  const rawValues = splitValues(String(rule.value ?? ''));
  if (!rawValues.length) return '';

  const multiple = rule.operator === 'in' || rule.operator === 'nin';
  if (field.valueType === 'user' && rule.valueLabel) {
    const labels = splitValues(rule.valueLabel);
    return rawValues
      .map((value, index) => {
        const label = labels[index] ?? labels[0];
        return label ? `${label}(${value})` : value;
      })
      .join(multiple ? '、' : ',');
  }
  if (field.options?.length) {
    return rawValues
      .map((value) => {
        const label = field.options?.find(
          (item) => item.value === value,
        )?.label;
        return label ? `${label}(${value})` : value;
      })
      .join(multiple ? '、' : ',');
  }
  return multiple ? rawValues.join('、') : String(rule.value);
};

const ruleDescriptionParts = (
  rule: ConditionRule,
  fields: ConditionField[],
): ConditionTextPart[] => {
  const field = fieldOf(rule, fields);
  if (!field || !String(rule.value ?? '').trim()) return [];
  return [
    { type: 'field', text: field.label },
    { type: 'text', text: ` ${OPERATOR_LABELS[rule.operator]} ` },
    { type: 'value', text: describeValue(rule, field) },
  ];
};

const groupDescriptionParts = (
  group: ConditionGroup,
  fields: ConditionField[],
): ConditionTextPart[] => {
  const result: ConditionTextPart[] = [];
  group.children.forEach((child) => {
    let parts =
      child.kind === 'rule'
        ? ruleDescriptionParts(child, fields)
        : groupDescriptionParts(child, fields);
    if (!parts.length) return;
    // 子组内部是混合逻辑时加括号，避免「A 且 B 或 C」产生歧义
    if (child.kind === 'group' && child.children.length > 1) {
      parts = [
        { type: 'text', text: '（' },
        ...parts,
        { type: 'text', text: '）' },
      ];
    }
    if (result.length) {
      result.push({
        type: 'text',
        text: group.logic === 'all' ? ' 且 ' : ' 或 ',
      });
    }
    result.push(...parts);
  });
  return result;
};

/** 自然语言预览分段：字段 / 值由弹窗分别着绿色 / 黄色 */
export const describeConditionParts = (
  root: ConditionGroup,
  fields: ConditionField[],
): ConditionTextPart[] => {
  const parts = groupDescriptionParts(root, fields);
  return parts.length
    ? [{ type: 'text', text: '当 ' }, ...parts]
    : [{ type: 'text', text: '请添加条件' }];
};

/** 底部自然语言预览（纯文本，供日志 / 测试使用） */
export const describeCondition = (
  root: ConditionGroup,
  fields: ConditionField[],
): string =>
  describeConditionParts(root, fields)
    .map((part) => part.text)
    .join('');

/** JSON 里只允许 group / rule 的基本结构，避免老数据把渲染搞崩 */
export const isConditionGroup = (value: unknown): value is ConditionGroup => {
  if (!value || typeof value !== 'object') return false;
  const group = value as Partial<ConditionGroup>;
  if (group.kind !== 'group') return false;
  if (group.logic !== 'all' && group.logic !== 'any') return false;
  return Array.isArray(group.children);
};
