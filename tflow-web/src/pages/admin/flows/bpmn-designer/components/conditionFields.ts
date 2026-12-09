import type Modeler from 'bpmn-js/lib/Modeler';
import type { Element } from 'bpmn-js/lib/model/Types';
import { parseFormSchema } from '@/pages/admin/process/components/schemaUtils';
import type { BpmnServiceMap } from '../types';
import type { ConditionField } from './conditionModel';
import { getFlowSource } from './defaultFlow';
import { readOperationDefinitions } from './operations';

/** 节点没配审核按钮时，审核结果只给「通过」 */
const DEFAULT_APPROVAL_OPTIONS = [{ label: '通过', value: 'pass' }];

const toValueType = (schema: any): ConditionField['valueType'] | undefined => {
  if (schema?.type === 'number' || schema?.type === 'integer') return 'number';
  // 预留：表单里以后出现人员选择组件时，按 user 字段处理
  const component = String(schema?.['x-component'] ?? '');
  if (
    schema?.['x-value-type'] === 'user' ||
    /User|Staff|Member/i.test(component)
  )
    return 'user';
  // 日期等虽有 string 底层类型，但不是这里支持的可比较字段
  if (schema?.type === 'string' && !schema?.format) return 'string';
  // 其它类型（boolean、日期等）暂时不支持，不给选
  return undefined;
};

const toOptions = (schema: any) => {
  const raw = schema?.enum ?? schema?.['x-component-props']?.options ?? [];
  if (!Array.isArray(raw)) return undefined;
  const options = raw
    .map((item: any) =>
      typeof item === 'object' && item !== null
        ? {
            label: String(item.label ?? item.text ?? item.value ?? ''),
            value: String(item.value ?? item.label ?? ''),
          }
        : { label: String(item), value: String(item) },
    )
    .filter((item: any) => item.value !== '');
  return options.length ? options : undefined;
};

type ElementLike = Element & { incoming?: any[] };

const FORM_KEY_EXT_TYPE = 'flowable:FormKey';

/**
 * 节点关联的表单 Key：新流程用属性 flowable:formKey，
 * 老流程（如直接主管节点）用扩展元素 <flowable:formKey>...</flowable:formKey>，两种都要认。
 */
export const readTaskFormKey = (task: Element): string | undefined => {
  const bo = task.businessObject as any;
  const attr = bo?.get?.('flowable:formKey');
  if (typeof attr === 'string' && attr) return attr;

  const extension = (bo?.extensionElements?.values ?? []).find(
    (item: any) => item?.$type === FORM_KEY_EXT_TYPE,
  );
  const value = extension?.value ?? extension?.body ?? extension?.$body;
  return typeof value === 'string' && value ? value : undefined;
};

/** 当前连线之前走过的 userTask（沿 incoming 反向追溯，遇到环就停） */
const previousUserTasks = (element: Element): ElementLike[] => {
  const source = getFlowSource(element) as ElementLike | undefined;
  if (!source) return [];

  const visited = new Set<string>();
  const found: ElementLike[] = [];
  const walk = (node?: ElementLike) => {
    if (!node || visited.has(node.id)) return;
    visited.add(node.id);
    if (node.type === 'bpmn:UserTask') found.push(node);
    (node.incoming ?? []).forEach((flow: any) => {
      if (flow?.source) walk(flow.source as ElementLike);
    });
  };
  walk(source);
  return found;
};

/**
 * 按当前版本的表单 + 画布节点，算出配置弹窗里可选的字段。
 *
 * - 系统字段 `applyUserId` 不加前缀（后端 VariablePrefixes.RESERVED）
 * - 发起表单字段加 `start_`
 * - 前序 userTask 绑定的表单字段加 `<节点 Key>_`
 * - 审核结果取前序节点的 `<节点 Key>_action`
 *
 * 可选表单只认两类：当前版本绑定的初始表单、当前节点之前的 userTask 绑定的表单。
 */
export const buildConditionFields = (options: {
  modeler: Modeler<BpmnServiceMap> | null;
  element: Element | null;
  forms: Form.FormItem[];
  initialFormId?: number;
}): ConditionField[] => {
  const { modeler, element, forms, initialFormId } = options;
  const fields: ConditionField[] = [
    {
      key: 'system:applyUserId',
      source: 'system',
      label: '申请人',
      variable: 'applyUserId',
      valueType: 'user',
      groupKey: 'system',
      groupLabel: '系统字段',
    },
  ];
  if (!modeler || !element || element.type !== 'bpmn:SequenceFlow') {
    return fields;
  }

  const previousTasks = previousUserTasks(element);

  forms.forEach((form) => {
    const payload = parseFormSchema(form.formSchema);
    const properties = payload?.schema?.properties ?? {};

    let prefix: string | undefined;
    let groupKey: string | undefined;
    let groupLabel: string | undefined;
    if (initialFormId && form.id === initialFormId) {
      prefix = 'start_';
      groupKey = 'form:start';
      groupLabel = `${form.name}（初始表单）`;
    } else {
      const bound = previousTasks.find(
        (task) => readTaskFormKey(task) === form.formKey,
      );
      if (bound) {
        prefix = `${bound.id}_`;
        groupKey = `form:${bound.id}`;
        groupLabel = `${bound.businessObject?.name || bound.id} · ${form.name}`;
      }
    }
    // 没绑定到前序节点 / 发起表单的表单，字段不会出现在流程变量里，不给选
    if (!prefix || !groupKey || !groupLabel) return;

    Object.entries(properties).forEach(([name, schema]: [string, any]) => {
      if (!schema?.title) return;
      const valueType = toValueType(schema);
      if (!valueType) return;
      fields.push({
        key: `form:${prefix}${name}`,
        source: 'form',
        // 第一级已经选了表单，这里只展示字段自身的名字
        label: String(schema.title),
        variable: `${prefix}${name}`,
        valueType,
        options: toOptions(schema),
        groupKey,
        groupLabel,
      });
    });
  });

  previousTasks.forEach((task) => {
    const name = task.businessObject?.name || task.id;
    // 审核结果的可选值取该节点设计器配置的审核按钮；没配就只有「通过」
    const definitions = readOperationDefinitions(task.businessObject);
    const options = definitions.length
      ? definitions.map((item) => ({ label: item.name, value: item.code }))
      : DEFAULT_APPROVAL_OPTIONS;
    fields.push({
      key: `approval:${task.id}`,
      source: 'approval',
      label: name,
      variable: `${task.id}_action`,
      valueType: 'string',
      options,
      groupKey: 'approval',
      groupLabel: '审核结果',
    });
  });

  return fields;
};
