/**
 * 表单 schema 的解析、取值工具 —— 审批页与历史节点卡片共用。
 *
 * 表单设计器产出的是 **formily** 结构：
 *   { "form": { labelCol, wrapperCol }, "schema": { type: 'object', properties: {...} } }
 * 字段定义在 `schema.properties` 里，靠 `x-component` / `x-decorator` 决定渲染成什么，
 * 与 ProComponents 的 `fields` / `columns` 完全不同，所以这里只做「结构识别」，
 * 渲染一律交给 `@/components/FormilySchema`。
 */

import type { IFormLayoutProps } from '@formily/antd-v5';
import type { ISchema } from '@formily/react';

export type FormilySchemaPayload = {
  /** 设计器 Form 节点产出的布局属性 */
  form?: Partial<IFormLayoutProps>;
  /** formily schema */
  schema: ISchema;
};

/** schema 上的任意节点（formily 没有导出递归类型，这里用宽松结构遍历） */
type AnySchemaNode = {
  type?: string;
  required?: string[] | boolean;
  properties?: Record<string, AnySchemaNode>;
  'x-component'?: string;
  'x-validator'?: unknown;
  [key: string]: unknown;
};

/**
 * 解析 formSchema JSON 字符串。
 *
 * 兼容两种存法：设计器标准的 `{ form, schema }`，以及早期直接存裸 ISchema 的数据。
 * 解析不出来（非法 JSON / 结构不认识）时返回 undefined，由调用方降级成空态。
 */
export const parseFormSchema = (
  formSchema?: string | null,
): FormilySchemaPayload | undefined => {
  if (!formSchema) return undefined;

  let parsed: any;
  try {
    parsed = JSON.parse(formSchema);
  } catch {
    return undefined;
  }
  if (!parsed || typeof parsed !== 'object') return undefined;

  // 标准形态：{ form, schema }
  if (parsed.schema && typeof parsed.schema === 'object') {
    return {
      form: parsed.form as Partial<IFormLayoutProps> | undefined,
      schema: parsed.schema as ISchema,
    };
  }

  // 裸 ISchema：顶层就有 type / properties
  if (parsed.properties || parsed.type === 'object' || parsed.type === 'void') {
    return { schema: parsed as ISchema };
  }

  // 其它（含旧的 ProComponents fields 结构）一律视为无法渲染
  return undefined;
};

/**
 * 解析节点字段值。
 *
 * 后端可能下发对象，也可能下发 JSON 字符串（不同实现习惯不同），
 * 这里统一成对象；解析失败按空值处理，不让一个坏字段毁掉整张表单。
 */
export const parseVariables = (
  value?: string | Record<string, unknown> | null,
): Record<string, unknown> => {
  if (!value) return {};
  if (typeof value !== 'string') return value;
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
};

/**
 * schema 里是否有可渲染的内容。
 *
 * 设计器给空表单时 properties 是空对象，这种情况要显示「未配置表单」，
 * 不能渲染一张空白表单。
 */
export const hasSchemaFields = (schema?: ISchema): boolean => {
  if (!schema) return false;
  const walk = (node?: AnySchemaNode): boolean => {
    if (!node || typeof node !== 'object') return false;
    const props = node.properties;
    if (!props) return false;
    return Object.values(props).some((child) => {
      if (!child) return false;
      // 有子字段的是容器（object / FormGrid / FormTab ...），继续往下找
      if (child.properties && Object.keys(child.properties).length > 0) {
        return walk(child);
      }
      // 无子字段的 void 节点是布局占位或静态文本，只有带组件时才值得渲染
      if (child.type === 'void') return Boolean(child['x-component']);
      return true;
    });
  };
  return walk(schema as AnySchemaNode);
};

/** 字段自身是否声明了必填（`required: true` 或 `x-validator` 里的 required） */
const isRequiredNode = (node: AnySchemaNode): boolean => {
  if (node.required === true) return true;
  const validator = node['x-validator'];
  const list = Array.isArray(validator)
    ? validator
    : validator
      ? [validator]
      : [];
  return list.some(
    (item) =>
      item && typeof item === 'object' && Boolean((item as any).required),
  );
};

/**
 * 收集必填字段的完整路径（`a.b.c`）。
 *
 * formily 的必填有两种写法：对象级 `required: ['a']` 与字段级
 * `required: true` / `x-validator: { required: true }`，都要认。
 *
 * 路径只拼**有值的节点**：`type: 'void'` 是布局容器（FormGrid / FormTab /
 * FormCollapse），formily 不会为它建值，`form.values` 里没有这一层，
 * 拼进去会导致取值永远为空、无限误报「还需补充 N 项」。
 */
export const requiredPathsOf = (schema?: ISchema): string[] => {
  const result: string[] = [];

  const walk = (node: AnySchemaNode | undefined, prefix: string) => {
    if (!node || typeof node !== 'object') return;
    const props = node.properties;
    if (!props) return;

    const objectRequired = Array.isArray(node.required) ? node.required : [];

    for (const [key, child] of Object.entries(props)) {
      if (!child) continue;
      const hasChildren =
        child.properties && Object.keys(child.properties).length > 0;

      // 布局容器：本身没有值，路径不增加层级，继续往下找叶子字段
      if (child.type === 'void') {
        if (hasChildren) walk(child, prefix);
        continue;
      }

      const path = prefix ? `${prefix}.${key}` : key;

      // 嵌套对象 / 数组：本层是容器，必填由内部字段决定
      if (hasChildren) {
        walk(child, path);
        continue;
      }

      if (objectRequired.includes(key) || isRequiredNode(child)) {
        result.push(path);
      }
    }
  };

  walk(schema as AnySchemaNode | undefined, '');
  return result;
};

/** 空值判断：undefined / null / 空串 / 空数组 */
export const isEmptyValue = (value: unknown): boolean => {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
};

/** 按 `a.b.c` 路径取值 */
export const getValueByPath = (
  values: Record<string, unknown> | undefined,
  path: string,
): unknown => {
  if (!values) return undefined;
  let current: unknown = values;
  for (const key of path.split('.')) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
};

/**
 * 统计还差多少项必填未填 —— 审批区顶部提示用。
 *
 * 只做「提示」，真正的拦截在提交时由 formily 的 `form.validate()` 完成，
 * 所以这里对嵌套结构采用宽松判断即可。
 */
export const countMissingRequired = (
  paths: string[],
  values?: Record<string, unknown>,
): number =>
  paths.filter((path) => isEmptyValue(getValueByPath(values, path))).length;
