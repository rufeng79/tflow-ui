/**
 * 表单 schema（formily 结构）的解析与取值
 *
 * 后端 `formSchema` 是设计器产出的 formily JSON：
 *   { "form": {...}, "schema": { "type": "object", "properties": { ... } } }
 * 每个字段的展示名在 `title`，组件在 `x-component`。
 *
 * 移动端不引 formily（体积 + 交互都要重做），这里把 schema 拍平成字段清单，
 * 由 `components/MobileForm` 用原生控件渲染 —— 只认表单设计器常用的那几类组件，
 * 认不出的按文本处理，保证「至少能看到值」。
 *
 * 与 Web 端 `pages/admin/process/components/schemaUtils.ts` 同一套判断口径。
 */

import dayjs from 'dayjs';

/** 移动端支持的控件类型 */
export type FormComponent =
  | 'text'
  | 'textarea'
  | 'number'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'upload'
  | 'switch';

export interface SchemaOption {
  label: string;
  value: string | number | boolean;
}

export interface SchemaField {
  /** 变量路径，根级字段就是字段名，嵌套是 a.b */
  path: string;
  /** 字段名（路径最后一段） */
  key: string;
  /** 展示名：schema 的 title，缺省回退常见键名字典 / 字段名 */
  label: string;
  component: FormComponent;
  type: string;
  required: boolean;
  options?: SchemaOption[];
  placeholder?: string;
  description?: string;
}

type SchemaNode = {
  type?: string;
  title?: string;
  description?: string;
  required?: boolean | string[];
  properties?: Record<string, SchemaNode>;
  enum?: unknown;
  items?: SchemaNode;
  'x-component'?: string;
  'x-component-props'?: Record<string, unknown>;
  'x-decorator-props'?: Record<string, unknown>;
  [key: string]: unknown;
};

export interface ParsedSchema {
  form?: Record<string, unknown>;
  schema: Record<string, unknown>;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/**
 * 常见变量名的中文标签
 *
 * 表单设计器里没填 title 的字段，schema 只有键名；`remark` 这种还是流程引擎
 * 约定的固定字段（审批备注）。按字典补一个中文名，避免页面上直接露出英文键名。
 */
const FIELD_LABELS: Record<string, string> = {
  remark: '备注',
  comment: '意见',
  title: '标题',
  name: '名称',
  days: '天数',
  amount: '金额',
  money: '金额',
  reason: '事由',
  description: '说明',
  content: '内容',
  summary: '摘要',
  type: '类型',
  category: '分类',
  priority: '优先级',
  urgency: '紧急程度',
  quantity: '数量',
  price: '单价',
  budget: '预算',
  supplier: '供应商',
  phone: '联系电话',
  email: '邮箱',
  address: '地址',
  dept: '部门',
  deptName: '部门',
  position: '职位',
  startDate: '开始日期',
  endDate: '结束日期',
  date: '日期',
  attachments: '附件',
  files: '附件',
  fileList: '附件',
  applicant: '申请人',
  applyNo: '申请单号',
  link: '链接',
  url: '链接',
};

/**
 * 字段展示名：schema 的 title > 常见键名字典 > 键名本身。
 *
 * `title` 为空串、纯空白、或者干脆就等于键名（设计器里很常见）时都当「没填」，
 * 继续走字典 —— 否则 `remark` 这种字段还是会把英文键名露到页面上。
 */
export function fieldLabel(key: string, title?: unknown): string {
  const text = typeof title === 'string' ? title.trim() : '';
  if (text && text !== key) return text;
  return FIELD_LABELS[key] ?? FIELD_LABELS[key.toLowerCase()] ?? (text || key);
}

/** 普通对象（排除数组 / null）：明细表、嵌套值判断共用 */
export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  return isObject(value);
}

/**
 * 解析 formSchema。
 *
 * 兼容设计器标准形态 `{ form, schema }` 与早期裸 ISchema；
 * 解析不出来返回 undefined，调用方降级成「无表单」。
 */
export function parseFormSchema(
  formSchema?: string | null,
): ParsedSchema | undefined {
  if (!formSchema) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(formSchema);
  } catch {
    return undefined;
  }
  if (!isObject(parsed)) return undefined;

  if (isObject(parsed.schema)) {
    return {
      form: isObject(parsed.form) ? parsed.form : undefined,
      schema: parsed.schema,
    };
  }
  if (isObject(parsed.properties) || parsed.type === 'object') {
    return { schema: parsed };
  }
  return undefined;
}

/** 节点变量：后端可能给对象也可能给 JSON 字符串 */
export function parseVariables(
  value?: string | Record<string, unknown> | null,
): Record<string, unknown> {
  if (!value) return {};
  if (typeof value !== 'string') return value;
  try {
    const parsed = JSON.parse(value) as unknown;
    return isObject(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function optionsOf(node: SchemaNode): SchemaOption[] | undefined {
  const props = node['x-component-props'];
  const raw = node.enum ?? props?.options ?? props?.dataSource;
  if (!Array.isArray(raw)) return undefined;

  const options: SchemaOption[] = [];
  raw.forEach((item) => {
    if (typeof item === 'string' || typeof item === 'number') {
      options.push({ label: String(item), value: item });
      return;
    }
    if (!isObject(item)) return;
    const value = item.value ?? item.label;
    if (typeof value !== 'string' && typeof value !== 'number') return;
    options.push({ label: String(item.label ?? value), value });
  });
  return options.length > 0 ? options : undefined;
}

function componentOf(node: SchemaNode): FormComponent {
  const raw = String(node['x-component'] ?? '').toLowerCase();
  const type = String(node.type ?? '');

  if (raw.includes('upload')) return 'upload';
  if (raw.includes('textarea')) return 'textarea';
  if (raw.includes('checkbox')) return 'checkbox';
  if (raw.includes('radio')) return 'radio';
  if (raw.includes('select') || raw.includes('picker')) return 'select';
  if (raw.includes('date') || raw.includes('time')) return 'date';
  if (raw.includes('switch')) return 'switch';
  if (raw.includes('number') || raw.includes('money')) return 'number';
  if (type === 'number') return 'number';
  if (type === 'boolean') return 'switch';
  // 没写 x-component 但有枚举，按单选/下拉处理更合适
  if (optionsOf(node)) return 'select';
  return 'text';
}

function isRequiredNode(
  node: SchemaNode,
  parentRequired: string[],
  key: string,
): boolean {
  if (parentRequired.includes(key)) return true;
  if (node.required === true) return true;
  const validator = node['x-validator'];
  const list = Array.isArray(validator)
    ? validator
    : validator
      ? [validator]
      : [];
  return list.some((item) => isObject(item) && Boolean(item.required));
}

function toField(
  key: string,
  path: string,
  node: SchemaNode,
  required: boolean,
): SchemaField {
  const decoratorProps = node['x-decorator-props'];
  const componentProps = node['x-component-props'];
  const placeholder =
    componentProps?.placeholder ?? decoratorProps?.placeholder;

  return {
    path,
    key,
    label: fieldLabel(key, node.title),
    component: componentOf(node),
    type: String(node.type ?? 'string'),
    required,
    options: optionsOf(node),
    placeholder: typeof placeholder === 'string' ? placeholder : undefined,
    description:
      typeof node.description === 'string' ? node.description : undefined,
  };
}

/**
 * schema → 字段清单（按设计器里的顺序）。
 *
 * `type: 'void'` 是布局容器（FormGrid / FormTab / FormCollapse…），本身没有值，
 * 路径不增加层级，继续往下找叶子字段。
 */
export function flattenSchema(schema?: Record<string, unknown>): SchemaField[] {
  const fields: SchemaField[] = [];

  const walk = (node: SchemaNode | undefined, prefix: string) => {
    if (!node?.properties) return;
    const parentRequired = Array.isArray(node.required) ? node.required : [];

    for (const [key, child] of Object.entries(node.properties)) {
      if (!child) continue;
      const hasChildren = Boolean(
        child.properties && Object.keys(child.properties).length > 0,
      );

      if (child.type === 'void') {
        if (hasChildren) walk(child, prefix);
        continue;
      }

      const path = prefix ? `${prefix}.${key}` : key;
      if (hasChildren) {
        walk(child, path);
        continue;
      }

      fields.push(
        toField(key, path, child, isRequiredNode(child, parentRequired, key)),
      );
    }
  };

  walk(schema as SchemaNode | undefined, '');
  return fields;
}

/** 解析 + 拍平，页面最常用的组合 */
export function fieldsOf(formSchema?: string | null): SchemaField[] {
  return flattenSchema(parseFormSchema(formSchema)?.schema);
}

/** schema 里是否有可渲染字段（空表单不渲染空白块） */
export function hasSchemaFields(formSchema?: string | null): boolean {
  return fieldsOf(formSchema).length > 0;
}

/**
 * 技术性变量：引擎 / 审计字段，不是业务内容。
 *
 * 申请内容只应展示设计器里配的字段和业务变量。后端会顺手把 `applyUserId`
 * 这类内部字段写进变量，之前会被 withExtraVariables 当成业务字段追加到页面
 * 末尾（「applyUserId 53」就是这么露出来的）。
 */
const TECHNICAL_KEYS = new Set([
  'id',
  'uid',
  'uuid',
  'applyuserid',
  'applyusername',
  'startuserid',
  'startusername',
  'startby',
  'startbyname',
  'starttime',
  'createby',
  'createbyname',
  'createtime',
  'updateby',
  'updatebyname',
  'updatetime',
  'deleted',
  'version',
  'tenantid',
  'processinstanceid',
  'processdefinitionid',
  'processname',
  'flowkey',
  'flowid',
  'flowversionid',
  'biztaskid',
  'taskid',
  'taskkey',
  'nodeid',
  'nodekey',
  'approveresult',
]);

/** camelCase 结尾的 id：applyUserId / deptId / processInstanceId …（`valid` 这种不算） */
const ID_SUFFIX = /[a-z0-9](Id|Ids|Uid|Uids)$/;

export function isTechnicalKey(key: string): boolean {
  return (
    key.startsWith('_') ||
    TECHNICAL_KEYS.has(key.toLowerCase()) ||
    ID_SUFFIX.test(key)
  );
}

/**
 * 补上 schema 里没有、但变量里有的字段。
 *
 * 发起节点的快照常常比本节点 schema 多（流程变量是累积的），
 * 这些值仍然要展示，标签按常见键名字典兜底；引擎字段直接跳过。
 */
export function withExtraVariables(
  fields: SchemaField[],
  variables?: Record<string, unknown>,
): SchemaField[] {
  const known = new Set(fields.map((field) => field.path));
  const extras: SchemaField[] = [];

  Object.entries(variables ?? {}).forEach(([key, value]) => {
    if (known.has(key) || isTechnicalKey(key)) return;
    if (value === undefined || value === null || value === '') return;
    extras.push({
      path: key,
      key,
      label: fieldLabel(key),
      component: 'text',
      type: 'string',
      required: false,
    });
  });

  return extras.length ? [...fields, ...extras] : fields;
}

/** 必填字段路径 */
export function requiredPathsOf(fields: SchemaField[]): string[] {
  return fields.filter((field) => field.required).map((field) => field.path);
}

export function isEmptyValue(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/** 按 `a.b.c` 路径取值 */
export function getValueByPath(
  values: Record<string, unknown> | undefined,
  path: string,
): unknown {
  if (!values) return undefined;
  let current: unknown = values;
  for (const key of path.split('.')) {
    if (!isObject(current)) return undefined;
    current = current[key];
  }
  return current;
}

/** 按 `a.b.c` 路径写值，返回新对象（不原地改，方便 React 比对） */
export function setValueByPath(
  values: Record<string, unknown>,
  path: string,
  value: unknown,
): Record<string, unknown> {
  const keys = path.split('.');
  const next: Record<string, unknown> = { ...values };
  let cursor = next;

  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      cursor[key] = value;
      return;
    }
    const child = cursor[key];
    const cloned: Record<string, unknown> = isObject(child) ? { ...child } : {};
    cursor[key] = cloned;
    cursor = cloned;
  });

  return next;
}

/** 选项值 → 展示名（下拉 / 单选 / 多选都要用） */
export function optionLabel(
  field: SchemaField,
  value: unknown,
): string | undefined {
  if (!field.options) return undefined;
  const hit = field.options.find(
    (option) => String(option.value) === String(value),
  );
  return hit?.label;
}

/** ISO 时间串：流程变量里很常见（2026-12-14T05:46:25.495Z），原样展示又长又难读 */
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/** 只读展示：任意值 → 一行文本 */
export function formatFieldValue(field: SchemaField, value: unknown): string {
  if (isEmptyValue(value)) return '—';

  if (field.component === 'switch') {
    return value === true || value === 'true' || value === 1 ? '是' : '否';
  }

  if (typeof value === 'string' && ISO_DATETIME.test(value)) {
    const time = dayjs(value);
    if (time.isValid()) return time.format('YYYY-MM-DD HH:mm');
  }

  if (field.component === 'date') {
    const time = dayjs(String(value));
    if (time.isValid()) {
      return String(value).includes('T')
        ? time.format('YYYY-MM-DD HH:mm')
        : time.format('YYYY-MM-DD');
    }
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (isObject(item)) return String(item.label ?? item.name ?? '');
        return optionLabel(field, item) ?? String(item);
      })
      .filter(Boolean)
      .join('、');
  }

  return optionLabel(field, value) ?? String(value);
}

/** 附件值（Upload 字段）：兼容对象 / 数组 / JSON 字符串三种存法 */
export function fileListOf(value: unknown): Array<{
  key: string;
  name: string;
  fileId?: string;
  size?: number | string | null;
  ext?: string;
  contentType?: string;
}> {
  const raw =
    typeof value === 'string'
      ? (() => {
          try {
            return JSON.parse(value) as unknown;
          } catch {
            return undefined;
          }
        })()
      : value;

  const list = Array.isArray(raw) ? raw : isObject(raw) ? [raw] : [];
  return list.flatMap((item, index) => {
    if (!isObject(item)) return [];
    const name = typeof item.name === 'string' ? item.name : '';
    if (!name) return [];
    const rawId =
      item.id ??
      (isObject(item.response)
        ? ((item.response.data as Record<string, unknown> | undefined)?.id ??
          item.response.id)
        : undefined);
    const fileId =
      rawId === undefined || rawId === null || rawId === ''
        ? undefined
        : String(rawId);
    return [
      {
        key: fileId ?? `${name}-${index}`,
        name,
        fileId,
        size: item.size as number | string | null | undefined,
        ext: typeof item.ext === 'string' ? item.ext : undefined,
        contentType:
          typeof item.contentType === 'string' ? item.contentType : undefined,
      },
    ];
  });
}
