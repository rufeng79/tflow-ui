import { escapeUelString } from './conditionModel';

/** 服务任务参数的类型：决定界面上用输入框还是数字输入框 */
export type ServiceTaskParamType = 'string' | 'number';

/** 一种服务支持的参数 */
export type ServiceTaskParam = {
  /** 写进 params 的字段名 */
  key: string;
  /** i18n id */
  labelId: string;
  /** 缺省文案 */
  defaultLabel: string;
  type: ServiceTaskParamType;
  placeholder?: string;
};

/** 设计器能选的一种服务 */
export type ServiceTaskType = {
  /** expressionType，格式固定为 serviceTask:xxx */
  code: string;
  labelId: string;
  defaultLabel: string;
  /** 选中后展示的说明（做到什么事、对应哪个 bean） */
  hintId: string;
  hint: string;
  params: ServiceTaskParam[];
};

/**
 * 服务任务的实现写在代理表达式上：
 * `flowable:delegateExpression="${'<JSON>'}"`，JSON 是服务任务的信封：
 *
 * ```
 * {"expressionType":"serviceTask:helloWorld","params":{}}
 * ```
 *
 * 存的是数据不是表达式：后端按 expressionType 生成 `${helloService}`，
 * 由引擎解析出 JavaDelegate 再调它的 execute。所以用户既选不到、也写不进任意 UEL。
 */
export const SERVICE_TASK_DELEGATE_PROP = 'flowable:delegateExpression';

/** 服务任务可选的实现 —— 与后端 BpmExpressionType 的 SERVICE_TASK_* 一一对应 */
export const SERVICE_TASK_TYPES: ServiceTaskType[] = [
  {
    code: 'serviceTask:helloWorld',
    labelId: 'pages.admin.flows.bpmnDesigner.service.helloWorld',
    defaultLabel: 'Hello World',
    hintId: 'pages.admin.flows.bpmnDesigner.service.helloWorldHint',
    hint: '执行 helloService：往流程变量里写入 Hello, World，用来看服务节点是否正常触发',
    params: [],
  },
];

export const findServiceTaskType = (
  code?: string,
): ServiceTaskType | undefined =>
  SERVICE_TASK_TYPES.find((item) => item.code === code);

/** 手写的实现类 / 表达式，现在一律不允许，面板上要提示用户重新选择 */
export const LEGACY_SERVICE_PROPS = ['flowable:class', 'flowable:expression'];

/** 表达式字面量：`${'...'}` */
const LITERAL_EXPRESSION = /^\$\{\s*'((?:[^'\\]|\\.)*)'\s*\}$/;

/**
 * 选中的服务 + 参数 → 写进 BPMN 的代理表达式。
 *
 * 参数值只当数据：按声明取用，转义后拼进 JSON 字面量。
 */
export const buildServiceTaskExpression = (
  type: ServiceTaskType,
  params?: Record<string, unknown>,
): string => {
  const values: Record<string, string | number> = {};
  type.params.forEach((param) => {
    const raw = params?.[param.key];
    if (raw === undefined || raw === null || raw === '') return;
    values[param.key] = param.type === 'number' ? Number(raw) : String(raw);
  });
  const json = escapeUelString(
    JSON.stringify({ expressionType: type.code, params: values }),
  );
  return `\${'${json}'}`;
};

/**
 * 代理表达式 → 选中的服务 + 参数。
 *
 * 不是设计器写的信封（手填的 `${helloService}`、老节点等）返回 null，
 * 面板据此提示「当前配置不受支持，请重新选择」。
 */
export const parseServiceTaskExpression = (
  expression?: string,
): { code: string; params: Record<string, string> } | null => {
  const matched = LITERAL_EXPRESSION.exec((expression ?? '').trim());
  if (!matched) return null;

  let parsed: any;
  try {
    parsed = JSON.parse(matched[1].replace(/\\(.)/g, '$1'));
  } catch {
    return null;
  }
  const type = findServiceTaskType(parsed?.expressionType);
  if (!type) return null;

  const params: Record<string, string> = {};
  type.params.forEach((param) => {
    const value = parsed?.params?.[param.key];
    if (value === undefined || value === null) return;
    params[param.key] = String(value);
  });
  return { code: type.code, params };
};
