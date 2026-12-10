import { AppstoreOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import {
  Button,
  Collapse,
  Flex,
  Input,
  InputNumber,
  Modal,
  message,
  Segmented,
  Select,
  Typography,
  theme,
} from 'antd';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import ConditionUserValueModal from './ConditionUserValueModal';
import {
  allRulesFilled,
  buildExpression,
  buildFieldGroups,
  type ConditionField,
  type ConditionGroup,
  type ConditionLogic,
  type ConditionNode,
  type ConditionOperator,
  type ConditionRule,
  createGroup,
  createRule,
  defaultOperatorOf,
  describeConditionParts,
  groupKeyOf,
  isConditionGroup,
  isUserDimension,
  OPERATORS_BY_TYPE,
  serializeCondition,
  type UserDimension,
  updateNode,
} from './conditionModel';

type Props = {
  open: boolean;
  /** 已有表达式，仅用于提示「手动编辑的表达式会在配置后覆盖」 */
  existingExpression: string;
  /** 上次可视化配置保存的 JSON */
  configJson?: string;
  fields: ConditionField[];
  onCancel: () => void;
  onOk: (payload: { expression: string; configJson: string }) => void;
};

type NodeActions = {
  patchRule: (id: string, patch: Partial<ConditionRule>) => void;
  patchGroup: (id: string, patch: Partial<ConditionGroup>) => void;
  remove: (id: string) => void;
  addRule: (groupId: string) => void;
  addGroup: (groupId: string) => void;
};

const findRule = (
  group: ConditionGroup,
  id: string,
): ConditionRule | undefined => {
  for (const child of group.children) {
    if (child.kind === 'rule') {
      if (child.id === id) return child;
    } else {
      const found = findRule(child, id);
      if (found) return found;
    }
  }
  return undefined;
};

const normalizeGroup = (value: ConditionGroup): ConditionGroup => ({
  ...value,
  id: value.id || createGroup().id,
  children: value.children.map((child) =>
    child.kind === 'group'
      ? normalizeGroup(child)
      : { ...child, id: child.id || createRule().id },
  ),
});

const splitValues = (value: string): string[] =>
  String(value ?? '')
    .split(/[,，\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

const CONDITION_I18N_PREFIX = 'pages.admin.flows.bpmnDesigner.conditionModal';

/** 来源下拉里「表单」分割线的哨兵值，不参与选择 */
const FORM_DIVIDER_VALUE = '__form_divider__';

/**
 * 流转条件可视化配置弹窗。
 *
 * 结构是一棵「条件组」树：每组可切全部 / 任一条件，条件里选字段、运算符和值；
 * 确认后生成 UEL 写进连线，并把结构化配置存进扩展元素供下次回显。
 */
const ConditionConfigModal: React.FC<Props> = ({
  open,
  existingExpression,
  configJson,
  fields,
  onCancel,
  onOk,
}) => {
  const intl = useIntl();
  const { token } = theme.useToken();
  const t = (key: string, defaultMessage: string) =>
    intl.formatMessage({
      id: `${CONDITION_I18N_PREFIX}.${key}`,
      defaultMessage,
    });

  const [root, setRoot] = useState<ConditionGroup>(() => createGroup());
  const [manualExpression, setManualExpression] = useState(false);
  /** user 字段正在选数据的规则 id 与维度 */
  const [picker, setPicker] = useState<{
    ruleId: string;
    dimension: UserDimension;
  } | null>(null);

  // 每次打开都从扩展元素里的 JSON 回填；老的手写表达式给提示，不强行解析
  useEffect(() => {
    if (!open) return;
    let parsed: unknown;
    try {
      parsed = configJson ? JSON.parse(configJson) : undefined;
    } catch {
      parsed = undefined;
    }
    if (isConditionGroup(parsed)) {
      setRoot(normalizeGroup(parsed));
      setManualExpression(false);
    } else {
      setRoot(createGroup());
      setManualExpression(Boolean(existingExpression));
    }
  }, [open, configJson, existingExpression]);

  const fieldMap = useMemo(
    () => new Map(fields.map((field) => [field.key, field])),
    [fields],
  );

  // 第一级只列可选表单 / 来源，第二级再列该表单下的字段
  // 顺序：系统字段 → 审核结果 → 「表单」分割线 → 各表单
  const fieldGroups = useMemo(() => buildFieldGroups(fields), [fields]);
  const groupOptions = useMemo(() => {
    const orderOf = (key: string) =>
      key === 'system' ? 0 : key === 'approval' ? 1 : 2;
    const sorted = [...fieldGroups].sort(
      (a, b) => orderOf(a.key) - orderOf(b.key),
    );
    const options: { label: ReactNode; value: string; disabled?: boolean }[] =
      [];
    let dividerInserted = false;
    sorted.forEach((group) => {
      if (orderOf(group.key) === 2 && !dividerInserted) {
        options.push({
          label: (
            <Flex align="center" gap={8} className="py-1">
              <span
                className="h-px flex-1"
                style={{ background: token.colorSplit }}
              />
              <Typography.Text type="secondary" className="text-xs">
                {t('formGroupLabel', '表单')}
              </Typography.Text>
              <span
                className="h-px flex-1"
                style={{ background: token.colorSplit }}
              />
            </Flex>
          ),
          value: FORM_DIVIDER_VALUE,
          disabled: true,
        });
        dividerInserted = true;
      }
      options.push({ label: group.label, value: group.key });
    });
    return options;
  }, [fieldGroups, t, token.colorSplit]);

  // 保存 / 复制 / 生成 UEL 都用同一份紧凑 JSON，展示时才格式化
  const configJsonText = useMemo(
    () => serializeCondition(root, fields),
    [root, fields],
  );
  const prettyConfigJson = useMemo(() => {
    try {
      return JSON.stringify(JSON.parse(configJsonText), null, 2);
    } catch {
      return configJsonText;
    }
  }, [configJsonText]);
  const expression = useMemo(
    () => buildExpression(root, fields),
    [root, fields],
  );
  // 每条条件都要有 field 和 value 才能提交，避免空值条件写进表达式
  const allFilled = useMemo(() => allRulesFilled(root, fields), [root, fields]);
  const descriptionParts = useMemo(
    () => describeConditionParts(root, fields),
    [root, fields],
  );
  const descriptionKeys = useMemo(() => {
    const counts = new Map<string, number>();
    return descriptionParts.map((part) => {
      const base = `${part.type}:${part.text}`;
      const index = counts.get(base) ?? 0;
      counts.set(base, index + 1);
      return `${base}:${index}`;
    });
  }, [descriptionParts]);

  const copyConfigJson = (event: React.MouseEvent) => {
    // 复制按钮在 Collapse 标题里，避免冒泡触发折叠
    event.stopPropagation();
    const fallback = () => {
      const textarea = document.createElement('textarea');
      textarea.value = configJsonText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    };
    const done = () =>
      message.success(
        intl.formatMessage({ id: 'common.copied', defaultMessage: '已复制' }),
      );
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(configJsonText).then(done, () => {
        fallback();
        done();
      });
    } else {
      fallback();
      done();
    }
  };

  const actions: NodeActions = {
    patchRule: (id, patch) =>
      setRoot((prev) =>
        updateNode(prev, id, (node) =>
          node.kind === 'rule' ? { ...node, ...patch } : node,
        ),
      ),
    patchGroup: (id, patch) =>
      setRoot((prev) =>
        updateNode(prev, id, (node) =>
          node.kind === 'group' ? { ...node, ...patch } : node,
        ),
      ),
    remove: (id) => setRoot((prev) => updateNode(prev, id, () => undefined)),
    addRule: (groupId) =>
      setRoot((prev) =>
        updateNode(prev, groupId, (node) =>
          node.kind === 'group'
            ? { ...node, children: [...node.children, createRule()] }
            : node,
        ),
      ),
    addGroup: (groupId) =>
      setRoot((prev) =>
        updateNode(prev, groupId, (node) =>
          node.kind === 'group'
            ? {
                ...node,
                children: [
                  ...node.children,
                  {
                    id: createGroup().id,
                    kind: 'group' as const,
                    logic: 'any' as const,
                    children: [createRule()],
                  },
                ],
              }
            : node,
        ),
      ),
  };

  const renderValueControl = (rule: ConditionRule, field: ConditionField) => {
    const multiple = rule.operator === 'in' || rule.operator === 'nin';
    // user 字段按部门 / 职务 / 职级 / 岗位选数据，后面挂一个图标按钮
    if (field.valueType === 'user' && isUserDimension(rule.operator)) {
      return (
        <Flex className="w-full" gap={4}>
          <Input
            readOnly
            className="min-w-0 flex-1"
            status={!rule.value ? 'error' : undefined}
            value={rule.valueLabel ?? rule.value}
            placeholder={t('pickerValuePlaceholder', '请选择数据')}
          />
          <Button
            icon={<AppstoreOutlined />}
            title={t('pickData', '选择')}
            aria-label={t('pickData', '选择')}
            onClick={() =>
              setPicker({
                ruleId: rule.id,
                dimension: rule.operator as UserDimension,
              })
            }
          />
        </Flex>
      );
    }
    if (field.options?.length) {
      return (
        <Select
          allowClear
          className="w-full"
          status={!rule.value ? 'error' : undefined}
          mode={multiple ? 'multiple' : undefined}
          options={field.options}
          value={multiple ? splitValues(rule.value) : rule.value || undefined}
          placeholder={t('valuePlaceholder', '请选择')}
          onChange={(value) =>
            actions.patchRule(rule.id, {
              value: Array.isArray(value) ? value.join(',') : (value ?? ''),
            })
          }
        />
      );
    }
    if (field.valueType === 'number' && !multiple) {
      return (
        <InputNumber
          className="w-full"
          status={!rule.value ? 'error' : undefined}
          value={rule.value === '' ? null : Number(rule.value)}
          placeholder={t('numberPlaceholder', '请输入数值')}
          onChange={(value) =>
            actions.patchRule(rule.id, {
              value: value === null ? '' : String(value),
            })
          }
        />
      );
    }
    if (field.valueType === 'boolean' && !multiple) {
      return (
        <Select
          allowClear
          className="w-full"
          options={[
            {
              label: intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.conditionModal.yes',
                defaultMessage: '是',
              }),
              value: 'true',
            },
            {
              label: intl.formatMessage({
                id: 'pages.admin.flows.bpmnDesigner.conditionModal.no',
                defaultMessage: '否',
              }),
              value: 'false',
            },
          ]}
          value={rule.value || undefined}
          onChange={(value) =>
            actions.patchRule(rule.id, { value: value ?? '' })
          }
        />
      );
    }
    return (
      <Input
        allowClear
        className="w-full"
        status={!rule.value ? 'error' : undefined}
        value={rule.value}
        placeholder={
          multiple
            ? t('multiValuePlaceholder', '多个值用逗号分隔')
            : field.valueType === 'user'
              ? t('userIdPlaceholder', '请输入用户 ID')
              : t('valuePlaceholder', '请输入值')
        }
        onChange={(event) =>
          actions.patchRule(rule.id, { value: event.target.value })
        }
      />
    );
  };

  const renderRule = (rule: ConditionRule) => {
    const field = fieldMap.get(rule.fieldKey);
    const operators = field ? OPERATORS_BY_TYPE[field.valueType] : [];
    const groupKey = rule.groupKey ?? (field ? groupKeyOf(field) : undefined);
    const group = fieldGroups.find((item) => item.key === groupKey);
    const fieldOptions = group
      ? group.fields.map((item) => ({ label: item.label, value: item.key }))
      : [];
    return (
      <div
        className="grid w-full items-center gap-2"
        style={{
          // 固定列宽：来源 / 字段 / 运算符 / 值 / 删除，保证各行选择框边界对齐
          gridTemplateColumns:
            'minmax(0, 1fr) minmax(0, 1fr) 112px minmax(0, 1fr) 32px',
        }}
      >
        <Select
          showSearch
          allowClear
          optionFilterProp="label"
          className="w-full"
          options={groupOptions}
          value={groupKey || undefined}
          placeholder={t('formPlaceholder', '请选择表单')}
          onChange={(value) => {
            const next = fieldGroups.find((item) => item.key === value);
            const firstField = next?.fields[0];
            actions.patchRule(rule.id, {
              groupKey: value ?? '',
              fieldKey: firstField?.key ?? '',
              value: '',
              valueLabel: '',
              operator: firstField ? defaultOperatorOf(firstField) : 'eq',
            });
          }}
        />
        <Select
          className="w-full"
          options={fieldOptions}
          value={rule.fieldKey || undefined}
          placeholder={t('fieldPlaceholder', '请选择字段')}
          disabled={!group}
          onChange={(value) => {
            const next = fieldMap.get(value ?? '');
            // 换字段时旧值（fieldKey / 枚举 / 用户数据）都失效，一并清掉
            actions.patchRule(rule.id, {
              fieldKey: value ?? '',
              value: '',
              valueLabel: '',
              operator: next ? defaultOperatorOf(next) : 'eq',
            });
          }}
        />
        <Select
          className="w-full"
          options={operators}
          value={rule.operator}
          disabled={!field}
          onChange={(value: ConditionOperator) =>
            actions.patchRule(rule.id, {
              operator: value,
              value: '',
              valueLabel: '',
            })
          }
        />
        {field ? (
          renderValueControl(rule, field)
        ) : (
          <Input className="w-full" disabled />
        )}
        <Button
          type="text"
          danger
          className="w-full"
          onClick={() => actions.remove(rule.id)}
          title={t('removeCondition', '删除条件')}
        >
          ×
        </Button>
      </div>
    );
  };

  const renderGroup = (group: ConditionGroup, isRoot = false) => (
    <div
      className="rounded-md p-4"
      style={{
        border: `1px solid ${isRoot ? token.colorSplit : token.colorPrimaryBorder}`,
        background: isRoot ? undefined : token.colorFillQuaternary,
      }}
    >
      <Flex align="center" justify="space-between" gap={16} className="mb-5">
        <Flex align="center" gap={12} style={{ marginBottom: 10 }}>
          <Typography.Text type="secondary" className="text-xs">
            {t('satisfy', '满足')}
          </Typography.Text>
          <Segmented<ConditionLogic>
            size="small"
            value={group.logic}
            options={[
              { label: t('all', '全部条件'), value: 'all' },
              { label: t('any', '任一条件'), value: 'any' },
            ]}
            onChange={(value) => actions.patchGroup(group.id, { logic: value })}
          />
        </Flex>
        <Flex align="center" gap={16}>
          <Button
            type="link"
            size="small"
            onClick={() => actions.addRule(group.id)}
          >
            + {t('addCondition', '条件')}
          </Button>
          <Button
            type="link"
            size="small"
            onClick={() => actions.addGroup(group.id)}
          >
            + {t('addGroup', '条件组')}
          </Button>
          {!isRoot && (
            <Button
              type="link"
              size="small"
              danger
              onClick={() => actions.remove(group.id)}
            >
              {t('removeGroup', '删除组')}
            </Button>
          )}
        </Flex>
      </Flex>

      <Flex vertical>
        {group.children.map((child: ConditionNode, index: number) => (
          <div key={child.id}>
            {index > 0 && (
              <Flex align="center" gap={8} className="my-2">
                <span
                  className="h-px flex-1"
                  style={{ background: token.colorSplit }}
                />
                <Typography.Text
                  type="secondary"
                  className="whitespace-nowrap text-xs"
                >
                  {group.logic === 'all' ? t('and', '且') : t('or', '或')}
                </Typography.Text>
                <span
                  className="h-px flex-1"
                  style={{ background: token.colorSplit }}
                />
              </Flex>
            )}
            {child.kind === 'rule' ? renderRule(child) : renderGroup(child)}
          </div>
        ))}
      </Flex>

      {!group.children.length && (
        <Typography.Text type="secondary">
          {t('emptyGroup', '还没有条件，点右上角添加')}
        </Typography.Text>
      )}
    </div>
  );

  return (
    <Modal
      open={open}
      title={t('title', '配置流转条件')}
      width={980}
      onCancel={onCancel}
      onOk={() => onOk({ expression, configJson: configJsonText })}
      okButtonProps={{ disabled: !expression || !allFilled }}
      okText={t('ok', '确定')}
      cancelText={t('cancel', '取消')}
      destroyOnHidden
    >
      {manualExpression && (
        <Typography.Text type="warning" className="mb-3 block text-xs">
          {t(
            'manualHint',
            '当前连线是手动填写的表达式，配置后将按下面生成的新表达式覆盖。',
          )}
        </Typography.Text>
      )}
      {renderGroup(root, true)}
      {!allFilled && (
        <Typography.Text type="danger" className="mt-3 block text-xs">
          {t('valueRequired', '每条条件的字段和值都必须填写')}
        </Typography.Text>
      )}
      <div className="mt-6 rounded-md bg-gray-50 p-4">
        <Typography.Text className="mr-2 text-xs font-medium">
          {t('naturalLanguage', '自然语言')}
        </Typography.Text>
        <Typography.Text className="text-xs">
          {descriptionParts.map((part, index) => (
            <span
              // 字段名绿色、值黄色，逻辑词保持默认色
              key={descriptionKeys[index]}
              style={
                part.type === 'field'
                  ? { color: token.colorSuccessText }
                  : part.type === 'value'
                    ? { color: token.colorWarningText }
                    : undefined
              }
            >
              {part.text}
            </span>
          ))}
        </Typography.Text>
      </div>
      <Collapse
        className="mt-3"
        size="small"
        items={[
          {
            key: 'json',
            label: (
              <Flex align="center" gap={8}>
                <span>{t('configJson', '条件配置 JSON')}</span>
                <Button type="link" size="small" onClick={copyConfigJson}>
                  {intl.formatMessage({
                    id: 'common.copy',
                    defaultMessage: '复制',
                  })}
                </Button>
              </Flex>
            ),
            children: (
              <pre className="mb-0 max-h-64 overflow-auto whitespace-pre-wrap break-all text-xs">
                {prettyConfigJson}
              </pre>
            ),
          },
        ]}
      />
      <ConditionUserValueModal
        // 每次打开都重新挂载，避免上一次的勾选状态残留到本次
        key={picker ? `${picker.ruleId}-${picker.dimension}-open` : 'closed'}
        open={Boolean(picker)}
        dimension={picker?.dimension ?? 'dept'}
        value={picker ? (findRule(root, picker.ruleId)?.value ?? '') : ''}
        onCancel={() => setPicker(null)}
        onOk={({ value, valueLabel }) => {
          if (picker) {
            actions.patchRule(picker.ruleId, { value, valueLabel });
          }
          setPicker(null);
        }}
      />
    </Modal>
  );
};

export default ConditionConfigModal;
