import type { Request, Response } from 'express';
import { getVersionXml } from './flows';
import { waitTime } from './utils';

/**
 * 流程运行时（runtime）相关 mock：
 * - 可发起的流程列表（已部署版本）
 * - 启动流程实例
 * - 我的待办任务（按 assignee 过滤）
 * - 任务详情
 * - 审批通过 / 退回
 */

const error = (res: Response, code: string, msg: string) => {
  res.send({ success: false, errorCode: code, errorMessage: msg, showType: 2 });
};

/** 1. 已部署的流程定义（启动入口） */
const startable: Runtime.StartableProcess[] = [
  {
    id: 1,
    flowKey: 'leave',
    name: '请假审批',
    category: '人事',
    description: '员工请假审批流程',
    // 与 mock/flows.ts seedVers 中「请假审批」已部署版本（id=10, status=1）保持一致，
    // 否则「查看流程」等按 flowVersionId 拉 XML 的接口会 404。
    deployedVersionId: 10,
    deployedVersionName: 'v1',
  },
];

let nextInstanceId = 1000;
let nextTaskId = 2000;

/** 内存中的任务池（assignee 默认 admin=1） */
const tasks: Map<string, Runtime.TaskItem> = new Map();

/**
 * 演示用的节点表单 schema。
 *
 * 结构与表单设计器（qiankun-form-designer）产出一致 —— **formily** 结构：
 * `{ form: 布局属性, schema: { type: 'object', properties: {...} } }`，
 * 每个字段靠 `x-decorator` / `x-component` 决定渲染成什么控件。
 */
const LEAVE_REQUEST_SCHEMA = {
  form: { labelCol: 6, wrapperCol: 12 },
  schema: {
    type: 'object',
    properties: {
      applicant: {
        type: 'string',
        title: '申请人',
        required: true,
        'x-decorator': 'FormItem',
        'x-component': 'Input',
        'x-component-props': { placeholder: '请输入申请人姓名' },
      },
      days: {
        type: 'number',
        title: '请假天数',
        required: true,
        'x-decorator': 'FormItem',
        'x-component': 'NumberPicker',
      },
      reason: {
        type: 'string',
        title: '请假事由',
        required: true,
        'x-decorator': 'FormItem',
        'x-component': 'Input.TextArea',
        'x-component-props': { rows: 3, placeholder: '请输入请假事由' },
      },
    },
  },
};

/** 审批节点的表单：只有一条审批意见，不强制填写 */
const LEAVE_ADVICE_SCHEMA = {
  form: { labelCol: 6, wrapperCol: 12 },
  schema: {
    type: 'object',
    properties: {
      director_advice: {
        type: 'string',
        title: '直接主管意见',
        'x-decorator': 'FormItem',
        'x-component': 'Input.TextArea',
        'x-component-props': { rows: 3, placeholder: '请输入审批意见' },
      },
    },
  },
};

/** 按节点取表单：提交申请节点用请假单，其余审批节点用审批意见单 */
const formSchemaOf = (taskKey: string): string =>
  JSON.stringify(
    taskKey === 'Task_apply' ? LEAVE_REQUEST_SCHEMA : LEAVE_ADVICE_SCHEMA,
  );


/**
 * 系统支持的操作目录（code → 按钮元数据）。
 * 真实实现里这层映射应该后端做：根据 userTask 的 `flowable.operations` 字段查表。
 */
const OPERATION_CATALOG: Record<string, Runtime.Operation> = {
  pass: {
    code: 'pass',
    name: '通过',
    buttonType: 'primary',
    icon: 'CheckCircleOutlined',
  },
  reject: {
    code: 'reject',
    name: '拒绝',
    buttonType: 'danger',
    icon: 'CloseCircleOutlined',
  },
  return: {
    code: 'return',
    name: '退回',
    buttonType: 'default',
    icon: 'RollbackOutlined',
  },
};

/**
 * 演示场景下不同 taskKey 对应的「flowable.operations」配置：
 * - Task_approve：直接主管（演示流程的第一个审批节点）→ 通过 / 拒绝
 * - 其它：兜底「通过 / 退回」
 *
 * taskKey 取自演示流程 XML（mock/flows.ts 的 LEAVE_APPROVAL_XML）：
 * Task_apply（提交申请）→ Task_approve（直接主管）→ Task_subsidiary（子公司行政）
 * → Task_hq（总公司行政）。
 */
const TASK_KEY_OPERATIONS: Record<string, string[]> = {
  Task_approve: ['pass', 'reject'],
};
const defaultOperationsFor = (taskKey: string): string[] =>
  TASK_KEY_OPERATIONS[taskKey] ?? ['pass', 'return'];

/** 从流程 XML 里解析出的审批节点 */
type ApprovalNode = {
  /** 节点 id（流程里 userTask 的 id） */
  id: string;
  /** 节点名称 */
  name: string;
  /** 节点上配置的可执行操作；没配置时为 undefined（走兜底逻辑） */
  operations?: Runtime.Operation[];
  /** 审核结果变量名：审批完成后把操作编码写进这个流程变量 */
  resultVariable?: string;
};

/**
 * 从流程 XML 里解析审批节点（最后一个 userTask）及其可执行操作。
 *
 * 节点上：
 *   flowable:operations="pass,cc" —— 按钮编码集合，顺序即展示顺序
 *   flowable:resultVariable="Task_approve_approveResult" —— 审核结果变量名
 *   <flowable:operation name=".." code=".." buttonType=".." icon=".." /> —— 按钮定义
 *
 * 编码在节点上没有对应定义时，回退到系统操作目录。
 */
const parseApprovalNode = (xml: string): ApprovalNode | undefined => {
  const chunks = xml.split('<bpmn:userTask').slice(1);
  const last = chunks[chunks.length - 1];
  if (!last) return undefined;

  const end = last.indexOf('</bpmn:userTask>');
  const body = end === -1 ? last : last.slice(0, end);
  const tagEnd = body.indexOf('>');
  const tag = body.slice(0, tagEnd);
  const id = /\bid="([^"]*)"/.exec(tag)?.[1];
  if (!id) return undefined;

  const name = /\bname="([^"]*)"/.exec(tag)?.[1] ?? id;
  const resultVariable =
    /flowable:resultVariable="([^"]*)"/.exec(tag)?.[1] || undefined;
  const codes =
    /flowable:operations="([^"]*)"/.exec(tag)?.[1]?.split(',').filter(Boolean) ??
    [];
  if (!codes.length) return { id, name, resultVariable };

  // 自定义模式：节点上带按钮定义
  const inner = tag.trimEnd().endsWith('/') ? '' : body.slice(tagEnd + 1);
  const definitions = new Map<string, Runtime.Operation>();
  for (const match of inner.matchAll(/<flowable:operation\b([^>]*?)\/?>/g)) {
    const attrs = match[1];
    const attr = (key: string) =>
      new RegExp(`\\b${key}="([^"]*)"`).exec(attrs)?.[1];
    const code = attr('code');
    if (!code) continue;
    definitions.set(code, {
      code,
      name: attr('name') ?? code,
      buttonType: attr('buttonType') as Runtime.Operation['buttonType'],
      icon: attr('icon'),
    });
  }

  const operations = codes.map(
    (code) =>
      definitions.get(code) ?? {
        code,
        name: OPERATION_CATALOG[code]?.name ?? code,
        buttonType: OPERATION_CATALOG[code]?.buttonType,
        icon: OPERATION_CATALOG[code]?.icon,
      },
  );
  return { id, name, operations, resultVariable };
};

/** 取任务所属节点配置的审核结果变量名 */
const resultVariableOf = (task: Runtime.TaskItem): string | undefined => {
  const xml = getVersionXml(task.flowVersionId);
  if (!xml) return undefined;
  return parseApprovalNode(xml)?.resultVariable;
};

/** 取标签上的属性值 */
const attrOf = (tag: string, name: string): string | undefined =>
  new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1];

/** 流程里参与「走到哪一步」的节点类型 */
const NODE_RE =
  /<bpmn:(startEvent|userTask|endEvent|serviceTask|exclusiveGateway|parallelGateway)\b([^>]*)>/g;
/** 连线 */
const FLOW_RE = /<bpmn:sequenceFlow\b([^>]*)>/g;

/**
 * 已经走过的节点（BPMN element id）。
 *
 * 演示用的简易实现：从开始事件沿着 sequenceFlow 往后走，
 * 走到当前待办节点（currentTaskKey）之前经过的节点就是已完成的节点。
 * currentTaskKey 在 XML 里找不到时，退回到「最后一个 userTask 之前」。
 */
const completedNodeIdsOf = (
  flowVersionId: number,
  currentTaskKey: string,
): string[] => {
  const xml = getVersionXml(flowVersionId);
  if (!xml) return [];

  const nodes: Array<{ id: string; type: string }> = [];
  for (const m of xml.matchAll(NODE_RE)) {
    const id = attrOf(m[2], 'id');
    if (id) nodes.push({ id, type: m[1] });
  }

  const nextOf = new Map<string, string[]>();
  for (const m of xml.matchAll(FLOW_RE)) {
    const source = attrOf(m[1], 'sourceRef');
    const target = attrOf(m[1], 'targetRef');
    if (!source || !target) continue;
    nextOf.set(source, [...(nextOf.get(source) ?? []), target]);
  }

  const start = nodes.find((n) => n.type === 'startEvent');
  if (!start) return [];

  // 从开始事件出发，按连线顺序把节点排成一列
  const order: string[] = [];
  const visited = new Set<string>();
  const queue = [start.id];
  while (queue.length) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    order.push(id);
    queue.push(...(nextOf.get(id) ?? []));
  }

  // 停止点：当前待办节点；XML 里找不到时用最后一个 userTask
  const stopId = order.includes(currentTaskKey)
    ? currentTaskKey
    : [...order]
        .reverse()
        .find((id) => nodes.find((n) => n.id === id)?.type === 'userTask');

  const index = stopId ? order.indexOf(stopId) : -1;
  return index <= 0 ? [] : order.slice(0, index);
};

/** 启动 seed：给 admin 用户两条示例任务 */
const seedTask = (
  id: string,
  procId: string,
  flowName: string,
  taskName: string,
  taskKey: string,
  variables: Record<string, unknown>,
  minutesAgo: number,
  options?: {
    assignee?: number;
    assigneeName?: string;
    startBy?: number;
    startByName?: string;
    /** 显式指定该任务的 flowable.operations（code 集合）；不传则按 taskKey 兜底 */
    operations?: string[];
    /** 节点上直接给出的按钮定义（自定义模式）；优先于 operations */
    operationItems?: Runtime.Operation[];
  },
): Runtime.TaskItem => {
  const codes = options?.operations ?? defaultOperationsFor(taskKey);
  // 演示场景：与 proc 一致使用 startable 第 1 条的 deployedVersionId
  return {
    id,
    processInstanceId: procId,
    flowDefinitionId: 1,
    flowVersionId: startable[0]?.deployedVersionId ?? 10,
    flowDefinitionName: flowName,
    flowKey: 'leave',
    taskName,
    taskKey,
    startBy: options?.startBy ?? 1,
    startByName: options?.startByName ?? 'admin',
    assignee: options?.assignee ?? 1,
    assigneeName: options?.assigneeName ?? 'admin',
    // 当前各任务的处理人（多个当前任务时用逗号拼起来）—— 待认领任务为空
    taskAssignee: options?.assigneeName ?? 'admin',
    createTime: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
    variables,
    // 当前任务要填的表单（由节点上配置的 formKey 决定，这里按 taskKey 模拟）
    formSchema: formSchemaOf(taskKey),
    operations:
      options?.operationItems ?? codes.map((code) => OPERATION_CATALOG[code]),
    nodeHistories: [
      {
        taskKey: '__start__',
        taskName: '启动',
        formSchema: JSON.stringify(LEAVE_REQUEST_SCHEMA),
        variables,
        completedAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
        completedBy: options?.startBy ?? 1,
        completedByName: options?.startByName ?? 'admin',
      },
    ],
  };
};

tasks.set(
  'TASK-2001',
  seedTask(
    'TASK-2001',
    'PROC-900',
    '请假审批',
    '提交申请',
    'Task_apply',
    { applicant: '张三', days: 1, reason: '家中有事' },
    60,
  ),
);
tasks.set(
  'TASK-2002',
  seedTask(
    'TASK-2002',
    'PROC-901',
    '请假审批',
    '子公司行政',
    'Task_subsidiary',
    { applicant: '李四', days: 3, reason: '出差' },
    30,
  ),
);

/**
 * PROC-901 补一段「直接主管已批」的历史。
 *
 * 用来演示「节点信息」里已提交节点的审批意见 —— 后端把 `ApprovalParams.comment`
 * 写进流程变量 `comment`，随 `biz_task.variables` 存在 `formData[].variables` 里，
 * 前端从 `variables.comment` 读，不需要额外字段。
 */
{
  const demo = tasks.get('TASK-2002');
  demo?.nodeHistories?.push({
    taskKey: 'Task_approve',
    taskName: '直接主管',
    formSchema: formSchemaOf('Task_approve'),
    variables: {
      director_advice: '材料齐全，同意出差',
      comment: '同意，请按计划出差并注意安全',
      action: 'pass',
    },
    completedAt: new Date(Date.now() - 20 * 60_000).toISOString(),
    completedBy: 'zhaoliu',
    completedByName: 'zhaoliu',
  });
}
/** 「待认领」示例：assignee=0，未分配处理人 */
tasks.set(
  'TASK-2003',
  seedTask(
    'TASK-2003',
    'PROC-902',
    '请假审批',
    '直接主管',
    'Task_approve',
    { applicant: '王五', days: 2, reason: '体检' },
    10,
    { assignee: 0, assigneeName: '' },
  ),
);

/**
 * 已完成的流程实例（演示数据）—— 用于流程查询页 status=completed 筛选有结果。
 * 流程 ID 与 startable 保持一致（请假审批 = 1）。
 */
const COMPLETED_INSTANCES: Runtime.ProcessInstanceItem[] = [
  {
    id: 'PROC-801',
    flowDefinitionId: 1,
    flowVersionId: startable[0]?.deployedVersionId ?? 10,
    flowKey: 'leave',
    flowDefinitionName: '请假审批',
    startBy: 1,
    startByName: 'admin',
    startTime: new Date(Date.now() - 5 * 24 * 60 * 60_000).toISOString(),
    endTime: new Date(Date.now() - 4 * 24 * 60 * 60_000).toISOString(),
    status: 'completed',
  },
  {
    id: 'PROC-802',
    flowDefinitionId: 1,
    flowVersionId: startable[0]?.deployedVersionId ?? 10,
    flowKey: 'leave',
    flowDefinitionName: '请假审批',
    startBy: 2,
    startByName: 'user',
    startTime: new Date(Date.now() - 3 * 24 * 60 * 60_000).toISOString(),
    endTime: new Date(Date.now() - 2 * 24 * 60 * 60_000).toISOString(),
    status: 'completed',
  },
];

/** 已拒绝（驳回）的流程实例（演示数据） */
const REJECTED_INSTANCES: Runtime.ProcessInstanceItem[] = [
  {
    id: 'PROC-701',
    flowDefinitionId: 1,
    flowVersionId: startable[0]?.deployedVersionId ?? 10,
    flowKey: 'leave',
    flowDefinitionName: '请假审批',
    startBy: 1,
    startByName: 'admin',
    startTime: new Date(Date.now() - 6 * 24 * 60 * 60_000).toISOString(),
    endTime: new Date(Date.now() - 5 * 24 * 60 * 60_000 - 30 * 60_000).toISOString(),
    status: 'rejected',
  },
];

// =====================================================================
// 审批页（/process/instance）演示数据
// =====================================================================

/**
 * 附件（演示用）：模拟后端的 sys_file 表。
 *
 * 流程与真实后端一致：POST /files 先落一条「未绑定」的记录拿到 id，
 * 审批提交时把 id 放进 attachmentIds，这里再把实例 / 任务绑定上去。
 * - 只绑 instanceId：发起时上传的附件（category=start）
 * - 绑了 taskId + nodeName：审批过程中上传的附件（category=approval）
 */
type MockFile = {
  id: number;
  name: string;
  size: number;
  contentType?: string;
  uploaderName: string;
  createTime: string;
  /** 绑定到哪个流程实例 */
  instanceId?: string;
  /** 绑定到哪个任务（审批附件） */
  taskId?: string;
  /** 上传所在节点名；发起附件为空 */
  nodeName?: string;
};

const files: MockFile[] = [];
let nextFileId = 5001;

/** 演示附件：实例铺 2 个发起附件，当前待办铺 1 个审批附件（各只铺一次） */
const ensureDemoFiles = (task: Runtime.TaskItem) => {
  const created = Date.parse(task.createTime);
  if (!files.some((f) => f.instanceId === task.processInstanceId)) {
    files.push(
      {
        id: nextFileId++,
        name: '申请单.pdf',
        size: 182_000,
        contentType: 'application/pdf',
        uploaderName: task.startByName,
        createTime: new Date(created).toISOString(),
        instanceId: task.processInstanceId,
      },
      {
        id: nextFileId++,
        name: '证明材料.jpg',
        size: 1_248_000,
        contentType: 'image/jpeg',
        uploaderName: task.startByName,
        createTime: new Date(created + 60_000).toISOString(),
        instanceId: task.processInstanceId,
      },
    );
  }
  if (!files.some((f) => f.taskId === task.id)) {
    files.push({
      id: nextFileId++,
      name: '交接说明.pdf',
      size: 96_000,
      contentType: 'application/pdf',
      uploaderName: task.assigneeName || 'admin',
      createTime: new Date(created + 5 * 60_000).toISOString(),
      instanceId: task.processInstanceId,
      taskId: task.id,
      nodeName: task.taskName,
    });
  }
};

// =====================================================================
// 审批页聚合接口（14.x）的数据组装
//
// 真实后端直接查 process_instance / node_record / attachment 三张表；
// mock 这边把任务池里的 TaskItem 摊平后组装成同样的形状。
// =====================================================================

/** 流程图里开始事件的 id 与名称（演示流程固定） */
const START_NODE = { id: 'StartEvent_1', name: '开始' };

/** 取某实例下的全部待办任务 */
const tasksOfInstance = (instanceId: string) =>
  Array.from(tasks.values()).filter((t) => t.processInstanceId === instanceId);

/** 四个聚合接口共用的实例头部信息 */
const processBaseOf = (task: Runtime.TaskItem): Runtime.ProcessBase => ({
  processInstanceId: task.processInstanceId,
  processName: task.flowDefinitionName,
  processVersion: 1,
  startBy: task.startBy,
  startByName: task.startByName,
});

/**
 * 把「节点历史 + 当前待办」拍平成经过的 activity 序列。
 *
 * diagram 接口用它给流程图上色：status 0 进行中 / 1 已完成。
 * 真实后端这份数据来自 biz_activity 表（引擎事件驱动落库）。
 */
const activitiesOf = (
  task: Runtime.TaskItem,
  current: Runtime.TaskItem[],
): Runtime.ProcessActivity[] => {
  const histories = task.nodeHistories ?? [];
  const start = histories.find((h) => h.taskKey === '__start__');
  const list: Runtime.ProcessActivity[] = [
    {
      actType: 'startEvent',
      actId: START_NODE.id,
      actName: START_NODE.name,
      assignee: start?.completedByName ?? task.startByName,
      startTime: start?.completedAt ?? task.createTime,
      endTime: start?.completedAt ?? task.createTime,
      status: 1,
    },
  ];

  for (const h of histories) {
    if (h.taskKey === '__start__') continue;
    list.push({
      actType: 'userTask',
      actId: h.taskKey,
      actName: h.taskName,
      assignee: h.completedByName,
      startTime: h.completedAt,
      endTime: h.completedAt,
      status: 1,
    });
  }

  // 当前待办：endTime 为空，前端据此标「处理中」并在流程图上高亮
  // 同一个节点若有多个待办（会签），只保留一条表示节点已到达
  const seen = new Set<string>();
  for (const t of current) {
    if (seen.has(t.taskKey)) continue;
    seen.add(t.taskKey);
    list.push({
      actType: 'userTask',
      actId: t.taskKey,
      actName: t.taskName,
      assignee: t.assigneeName || undefined,
      startTime: t.createTime,
      endTime: null,
      status: 0,
    });
  }
  return list;
};

/** 已结束的演示实例（running 之外的终态，列表里能筛出来的那两个集合） */
const endedInstanceOf = (instanceId: string) =>
  [...COMPLETED_INSTANCES, ...REJECTED_INSTANCES].find(
    (i) => i.id === instanceId,
  );

/**
 * 实例状态：与后端 `resolveInstanceStatus` 同口径。
 *
 * 有待办就是 running；没有待办再看是否落在已完成 / 已拒绝的演示集合里。
 */
const instanceStatusOf = (
  instanceId: string,
  current: Runtime.TaskItem[],
): string => {
  if (current.length > 0) return 'running';
  return endedInstanceOf(instanceId)?.status ?? 'running';
};

/** 13.12 审批页主数据：抬头 + 已提交节点表单 + 当前待办 */
const detailOf = (
  task: Runtime.TaskItem,
  current: Runtime.TaskItem[],
): Runtime.ProcessDetail => ({
  processData: processBaseOf(task),
  processInstanceStatus: instanceStatusOf(task.processInstanceId, current),
  // 后端读 sys_flow_instance.attachment_count：发起 + 审批的随附附件数（不含表单字段里的）
  attachmentCount: attachmentsOf(task.processInstanceId).length,
  // formData 只放**已提交**的节点快照，当前待办单独在 currentTask 里
  formData: (task.nodeHistories ?? []).map((h) => ({
    nodeType: h.taskKey === '__start__' ? 'start' : 'approval',
    nodeName: h.taskKey === '__start__' ? START_NODE.name : h.taskName,
    nodeId: h.taskKey === '__start__' ? START_NODE.id : h.taskKey,
    formSchema: h.formSchema ?? null,
    variables: h.variables ?? {},
  })),
  // 后端只下发处理人登录名（前端拿它跟当前登录用户比对判断能否审批）
  currentTask: current.map((t) => ({
    taskId: t.id,
    taskAssignee: t.assigneeName || null,
    formSchema: t.formSchema ?? null,
    operations: t.operations ?? [],
  })),
});

/**
 * 已结束实例的详情：后端 detail 不会因为流程结束而 404，
 * 只是 `currentTask` 为空、`processInstanceStatus` 是终态。
 *
 * 演示数据里这些实例只有列表字段、没有节点快照，所以把列表项摊平成
 * 一个「没有待办」的 TaskItem 复用后面几个构造器 —— 时间线 / 流程图
 * 只会出现开始节点，这是数据缺失，不是渲染问题。
 */
const endedTaskOf = (inst: Runtime.ProcessInstanceItem): Runtime.TaskItem => ({
  id: `TASK-${inst.id}`,
  processInstanceId: inst.id,
  flowDefinitionId: inst.flowDefinitionId ?? 1,
  flowVersionId: inst.flowVersionId,
  flowDefinitionName: inst.flowDefinitionName,
  flowKey: inst.flowKey ?? '',
  taskName: '',
  taskKey: '',
  startBy: inst.startBy,
  startByName: inst.startByName,
  assignee: '',
  assigneeName: '',
  createTime: inst.startTime,
  variables: {},
  nodeHistories: [],
});

/** 13.13 节点轨迹：开始事件 + 各 userTask */
const nodesOf = (
  task: Runtime.TaskItem,
  current: Runtime.TaskItem[],
): Runtime.ProcessNodeTrace => {
  const histories = task.nodeHistories ?? [];
  const start = histories.find((h) => h.taskKey === '__start__');
  const nodeData: Runtime.ProcessNodeRecord[] = [
    {
      nodeType: 'startEvent',
      nodeName: START_NODE.name,
      assignee: start?.completedByName ?? task.startByName,
      startTime: start?.completedAt ?? task.createTime,
      endTime: start?.completedAt ?? task.createTime,
    },
  ];

  for (const h of histories) {
    if (h.taskKey === '__start__') continue;
    nodeData.push({
      nodeType: 'userTask',
      nodeName: h.taskName,
      assignee: h.completedByName,
      startTime: h.completedAt,
      endTime: h.completedAt,
    });
  }

  // 同一节点多个待办（会签）在轨迹里按签核人拆行，这里不去重
  for (const t of current) {
    nodeData.push({
      nodeType: 'userTask',
      bizTaskId: t.id,
      nodeName: t.taskName,
      assignee: t.assigneeName || null,
      startTime: t.createTime,
      endTime: null,
    });
  }

  return { ...processBaseOf(task), nodeData };
};

/** 13.14 流程图渲染数据：BPMN XML + 各 activity 状态 */
const diagramOf = (
  task: Runtime.TaskItem,
  current: Runtime.TaskItem[],
): Runtime.ProcessDiagram => ({
  ...processBaseOf(task),
  processId: String(task.flowDefinitionId),
  processDefKey: task.flowKey,
  processData: { bpmnXml: getVersionXml(task.flowVersionId) ?? '' },
  activityData: activitiesOf(task, current),
});

/**
 * 13.15 附件：按实例聚合（发起附件在前，审批附件按节点先后）。
 *
 * 真实实现读 `sys_flow_instance.attachment_ids` 与各任务上的附件 id。
 */
const attachmentsOf = (instanceId: string): Runtime.ProcessAttachmentItem[] => {
  const current = tasksOfInstance(instanceId);
  current.forEach(ensureDemoFiles);

  return files
    .filter((file) => file.instanceId === instanceId)
    .sort((a, b) => Date.parse(a.createTime) - Date.parse(b.createTime))
    .map((file) => ({
      // 后端约定附件 id 形如 ATT-<fileId>
      id: `ATT-${file.id}`,
      name: file.name,
      size: file.size,
      category: file.nodeName ? ('approval' as const) : ('start' as const),
      uploaderId: 1,
      uploaderName: file.uploaderName,
      nodeId: '',
      nodeName: file.nodeName ?? '发起申请',
      uploadedAt: file.createTime,
    }));
};

export default {
  /** 1. GET /api/bpm-server/runtime/process/startable — 可发起的流程列表 */  'GET /api/bpm-server/runtime/process/startable': async (req: Request, res: Response) => {
    await waitTime(200);
    const { flowKey, name, category } = req.query as Record<string, string>;
    const filtered = startable.filter((p) => {
      if (flowKey && !p.flowKey.toLowerCase().includes(flowKey.toLowerCase())) {
        return false;
      }
      if (name && !p.name.toLowerCase().includes(name.toLowerCase())) {
        return false;
      }
      if (category && p.category !== category) {
        return false;
      }
      return true;
    });
    const { page = '1', size = '10' } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);
    const total = filtered.length;
    const start = (p - 1) * s;
    res.send({
      success: true,
      data: {
        list: filtered.slice(start, start + s),
        total,
        page: p,
        size: s,
      },
    });
  },

  /** 1.1 GET /api/bpm-server/runtime/process/:flowKey/start-form — 拉取流程的启动表单（含 schema） */
  'GET /api/bpm-server/runtime/process/:flowKey/start-form': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(180);
    const { flowKey } = req.params as { flowKey: string };
    const proc = startable.find((p) => p.flowKey === flowKey);
    if (!proc) {
      return error(res, 'RUNTIME-404', `流程 ${flowKey} 不存在或未部署`);
    }
    // 演示用：固定返回「请假申请单」（formId=1）
    res.send({
      success: true,
      data: {
        flowDefinitionId: proc.id,
        flowVersionId: proc.deployedVersionId,
        formId: 1,
        formName: '请假申请单',
        flowName: proc.name,
        category: proc.category,
        versionName: proc.deployedVersionName,
        formSchema: JSON.stringify(LEAVE_REQUEST_SCHEMA),
      },
    });
  },

  /** 2. POST /api/bpm-server/runtime/process/start — 启动流程实例 */
  'POST /api/bpm-server/runtime/process/start': async (req: Request, res: Response) => {
    await waitTime(300);
    const { flowDefinitionId, flowVersionId, formId, variables } =
      req.body as Runtime.StartProcessParams;
    if (!flowDefinitionId || !flowVersionId) {
      return error(res, 'RUNTIME-400', '缺少必要参数');
    }
    // 演示场景：申请人从会话中取，固定为 admin=1
    const startBy = 1;
    const procId = `PROC-${nextInstanceId++}`;
    const taskId = `TASK-${nextTaskId++}`;
    // 启动后立刻给申请人本人一条审批任务（演示用）
    // 审批节点与它的可执行操作都取自已部署版本的流程 XML
    const versionXml = getVersionXml(flowVersionId);
    const approvalNode = versionXml
      ? parseApprovalNode(versionXml)
      : undefined;
    tasks.set(
      taskId,
      seedTask(
        taskId,
        procId,
        '请假审批',
        approvalNode?.name ?? '部门经理审批',
        approvalNode?.id ?? 'Task_approve',
        variables ?? {},
        0,
        { operationItems: approvalNode?.operations },
      ),
    );
    res.send({
      success: true,
      data: {
        id: procId,
        flowDefinitionId,
        flowVersionId,
        startBy,
        startByName: 'admin',
        startTime: new Date().toISOString(),
        status: 'running',
        currentTaskName: '部门经理审批',
      },
    });
  },

  /** 3. GET /api/bpm-server/runtime/tasks
 *  Query: type=todo|started|unassigned
 *  后端从会话取当前用户（演示场景固定为 admin=1）。
 */
  'GET /api/bpm-server/runtime/tasks': async (req: Request, res: Response) => {
    await waitTime(220);
    const { type } = req.query as { type?: Runtime.TaskListType };
    const { page = '1', size = '10' } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);
    // 演示场景：当前用户固定 admin=1
    const currentUserId = 1;
    const filtered = Array.from(tasks.values()).filter((t) => {
      if (type === 'todo') return t.assignee === currentUserId;
      if (type === 'started') return t.startBy === currentUserId;
      if (type === 'unassigned') return !t.assignee;
      return true;
    });
    const total = filtered.length;
    const start = (p - 1) * s;
    res.send({
      success: true,
      data: { list: filtered.slice(start, start + s), total, page: p, size: s },
    });
  },

  /** 4. GET /api/bpm-server/runtime/tasks/:id — 任务详情 */
  'GET /api/bpm-server/runtime/tasks/:id': async (req: Request, res: Response) => {
    await waitTime(150);
    const { id } = req.params as { id: string };
    const found = tasks.get(id);
    if (!found) {
      return error(res, 'TASK-404', '任务不存在');
    }
    res.send({ success: true, data: found });
  },

  /** 4.1 GET /api/bpm-server/runtime/process/:instanceId/current-task — 按 processInstanceId 拉取当前 userTask
   *  （用于「发起流程」后的填单页：发起人拿到自己刚被分到的下一个 userTask） */
  'GET /api/bpm-server/runtime/process/:instanceId/current-task': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(150);
    const { instanceId } = req.params as { instanceId: string };
    const found = Array.from(tasks.values()).find(
      (t) => t.processInstanceId === instanceId,
    );
    if (!found) {
      return error(res, 'TASK-404', '实例当前无 userTask（可能已结束）');
    }
    res.send({ success: true, data: { task: found } });
  },

  /** 4.2 GET /api/bpm-server/runtime/process/:instanceId/status — 实例当前状态
   *  （「我的任务」页点「查看」时用：返回当前待办节点、已经走过的节点 + 版本 id，
   *   供前端渲染流程图并按状态着色） */
  'GET /api/bpm-server/runtime/process/:instanceId/status': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(150);
    const { instanceId } = req.params as { instanceId: string };
    const found = Array.from(tasks.values()).filter(
      (t) => t.processInstanceId === instanceId,
    );
    if (found.length === 0) {
      return error(res, 'TASK-404', '实例不存在或已结束');
    }
    const first = found[0];
    res.send({
      success: true,
      data: {
        processInstanceId: instanceId,
        flowDefinitionId: first.flowDefinitionId,
        flowVersionId: first.flowVersionId,
        status: 'running',
        currentTasks: found.map((t) => ({
          taskKey: t.taskKey,
          taskName: t.taskName,
          assignee: t.assigneeName || undefined,
          assigneeName: t.assigneeName || undefined,
        })),
        // 已经走过的节点：前端在流程图上标成绿色
        completedNodeIds: Array.from(
          new Set(
            found.flatMap((t) => completedNodeIdsOf(t.flowVersionId, t.taskKey)),
          ),
        ),
      },
    });
  },

  /** 4.3 POST /api/bpm-server/runtime/tasks/:id/claim — 签收（认领）待认领任务 */
  'POST /api/bpm-server/runtime/tasks/:id/claim': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(220);
    const { id } = req.params as { id: string };
    const found = tasks.get(id);
    if (!found) {
      return error(res, 'TASK-404', '任务不存在');
    }
    if (found.assignee) {
      return error(res, 'TASK-409', '任务已被认领');
    }
    // 演示场景：当前用户固定 admin
    const assignee = 'admin';
    // 演示场景里 assignee 存的是用户 id（数字），与 Runtime.TaskItem 的类型声明不一致
    // @ts-ignore
    found.assignee = 1;
    found.assigneeName = assignee;
    found.taskAssignee = assignee;
    tasks.set(id, found);
    res.send({
      success: true,
      data: {
        taskId: id,
        processInstanceId: found.processInstanceId,
        assignee,
        assigneeName: assignee,
      },
    });
  },

  /** 5. POST /api/bpm-server/runtime/tasks/:id/approval — 审批通过 / 退回 */
  'POST /api/bpm-server/runtime/tasks/:id/approval': async (req: Request, res: Response) => {
    await waitTime(300);
    const { id } = req.params as { id: string };
    const { action, comment, variables, attachmentIds } =
      req.body as Runtime.ApprovalParams;
    const found = tasks.get(id);
    if (!found) {
      return error(res, 'TASK-404', '任务不存在');
    }
    // 绑定本次提交的附件（真实后端在同一个事务里做，绑定失败整单回滚）
    for (const fileId of attachmentIds ?? []) {
      const file = files.find(
        (item) =>
          String(item.id) === String(fileId) || `ATT-${item.id}` === String(fileId),
      );
      if (!file) {
        return error(res, 'FILE-404', `附件 ${fileId} 不存在或已被删除`);
      }
      if (file.instanceId) {
        return error(res, 'FILE-409', `附件「${file.name}」已被使用`);
      }
      file.instanceId = found.processInstanceId;
      file.taskId = found.id;
      file.nodeName = found.taskName;
    }
    // 处理完后从任务池移除
    tasks.delete(id);
    // 审核结果变量：把操作编码写进节点配置的流程变量
    const resultVariable = resultVariableOf(found);
    const merged = { ...(variables ?? {}) };
    if (resultVariable) {
      merged[resultVariable] = action;
    }
    // approve 时：若当前 task 是「总公司行政」（演示流程的最后一个 userTask），
    // 标记流程完结；否则视为流转到下一步
    const finished =
      action === 'approve' && found.taskKey === 'Task_hq';
    res.send({
      success: true,
      data: {
        taskId: id,
        processInstanceId: found.processInstanceId,
        action,
        finished,
        variables: merged,
      },
    });
  },

  /**
   * 5.1 GET /api/bpm-server/runtime/operations — 设计器目录：系统**全部**支持的 Operation 列表
   *
   * 用于流程设计器 Setting 面板「可执行操作」多选框的可选项。
   * 当前任务运行时可执行的操作不在此接口返回，
   * 而是由 13.5 / 13.8 详情接口的 `task.operations` 字段给出。
   */
  'GET /api/bpm-server/runtime/operations': async (_req: Request, res: Response) => {
    await waitTime(100);
    res.send({
      success: true,
      data: {
        operations: [
          OPERATION_CATALOG.pass,
          OPERATION_CATALOG.reject,
          OPERATION_CATALOG.return,
        ],
      },
    });
  },

  /**
   * 6. GET /api/bpm-server/runtime/process/instances — 流程实例查询列表（流程查询页）
   *
   * Query: flowDefinitionId / processInstanceId / startByName / assigneeName /
   *        status / startTimeStart / startTimeEnd / page / size
   *
   * 演示场景：从内存 tasks 池里聚合出 ProcessInstanceItem：
   *   - running：tasks 里仍存在的实例
   *   - completed / rejected：演示专用 seed 实例
   */
  'GET /api/bpm-server/runtime/process/instances': async (req: Request, res: Response) => {
    await waitTime(220);
    const {
      flowDefinitionId,
      processInstanceId,
      startByName,
      assigneeName,
      status,
      startTimeStart,
      startTimeEnd,
      page = '1',
      size = '10',
    } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);

    // 聚合：把同一个 processInstanceId 的多个任务合并为 1 个实例
    const runningByProc = new Map<string, Runtime.TaskItem>();
    for (const t of tasks.values()) {
      const prev = runningByProc.get(t.processInstanceId);
      if (!prev || t.createTime > prev.createTime) {
        runningByProc.set(t.processInstanceId, t);
      }
    }
    const runningInstances: Runtime.ProcessInstanceItem[] = Array.from(
      runningByProc.values(),
    ).map((t) => ({
      id: t.processInstanceId,
      flowDefinitionId: t.flowDefinitionId,
      flowVersionId: t.flowVersionId,
      flowKey: t.flowKey,
      flowDefinitionName: t.flowDefinitionName,
      startBy: t.startBy,
      startByName: t.startByName,
      startTime: t.createTime,
      status: 'running',
      currentAssignee: t.assignee,
      currentAssigneeName: t.assigneeName || undefined,
      currentTaskName: t.taskName,
    }));

    const allInstances: Runtime.ProcessInstanceItem[] = [
      ...runningInstances,
      ...COMPLETED_INSTANCES,
      ...REJECTED_INSTANCES,
    ];

    const filtered = allInstances.filter((i) => {
      if (
        flowDefinitionId &&
        String(i.flowDefinitionId) !== String(flowDefinitionId)
      ) {
        return false;
      }
      if (
        processInstanceId &&
        !i.id.toLowerCase().includes(processInstanceId.toLowerCase())
      ) {
        return false;
      }
      if (
        startByName &&
        !i.startByName.toLowerCase().includes(startByName.toLowerCase())
      ) {
        return false;
      }
      if (
        assigneeName &&
        !(i.currentAssigneeName ?? '')
          .toLowerCase()
          .includes(assigneeName.toLowerCase())
      ) {
        return false;
      }
      if (status && i.status !== status) {
        return false;
      }
      if (startTimeStart && i.startTime < startTimeStart) {
        return false;
      }
      if (startTimeEnd && i.startTime > startTimeEnd) {
        return false;
      }
      return true;
    });

    filtered.sort((a, b) => (a.startTime < b.startTime ? 1 : -1));
    const total = filtered.length;
    const start = (p - 1) * s;
    res.send({
      success: true,
      data: {
        list: filtered.slice(start, start + s),
        total,
        page: p,
        size: s,
      },
    });
  },

  /** 7. GET /api/bpm-server/runtime/process/:instanceId/detail — 审批页主数据（首屏唯一请求） */
  'GET /api/bpm-server/runtime/process/:instanceId/detail': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(220);
    const { instanceId } = req.params as { instanceId: string };
    const current = tasksOfInstance(instanceId);
    if (current.length === 0) {
      // 流程已结束：状态是终态，待办为空（后端同样不会 404）
      const ended = endedInstanceOf(instanceId);
      if (!ended) {
        return error(res, 'TASK-404', '实例不存在或已结束');
      }
      return res.send({
        success: true,
        data: detailOf(endedTaskOf(ended), []),
      });
    }
    res.send({ success: true, data: detailOf(current[0], current) });
  },

  /** 8. GET /api/bpm-server/runtime/process/:instanceId/nodes — 节点轨迹（切到「审批记录」时才调） */
  'GET /api/bpm-server/runtime/process/:instanceId/nodes': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(180);
    const { instanceId } = req.params as { instanceId: string };
    const current = tasksOfInstance(instanceId);
    if (current.length === 0) {
      const ended = endedInstanceOf(instanceId);
      if (!ended) {
        return error(res, 'TASK-404', '实例不存在或已结束');
      }
      return res.send({
        success: true,
        data: nodesOf(endedTaskOf(ended), []),
      });
    }
    res.send({ success: true, data: nodesOf(current[0], current) });
  },

  /** 9. GET /api/bpm-server/runtime/process/:instanceId/attachments — 附件（切到「附件」时才调） */
  'GET /api/bpm-server/runtime/process/:instanceId/attachments': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(180);
    const { instanceId } = req.params as { instanceId: string };
    const task: Runtime.TaskItem | undefined =
      tasksOfInstance(instanceId)[0] ??
      (endedInstanceOf(instanceId)
        ? endedTaskOf(endedInstanceOf(instanceId)!)
        : undefined);
    if (!task) {
      return error(res, 'TASK-404', '实例不存在或已结束');
    }
    res.send({
      success: true,
      data: {
        ...processBaseOf(task),
        attachementData: attachmentsOf(instanceId),
      },
    });
  },

  /** 10. GET /api/bpm-server/runtime/process/:instanceId/diagram — 流程图 + activity 状态（切到「流程」时才调） */
  'GET /api/bpm-server/runtime/process/:instanceId/diagram': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(320);
    const { instanceId } = req.params as { instanceId: string };
    const current = tasksOfInstance(instanceId);
    if (current.length === 0) {
      const ended = endedInstanceOf(instanceId);
      if (!ended) {
        return error(res, 'TASK-404', '实例不存在或已结束');
      }
      return res.send({
        success: true,
        data: diagramOf(endedTaskOf(ended), []),
      });
    }
    res.send({ success: true, data: diagramOf(current[0], current) });
  },

  /** 11. POST /api/bpm-server/files — 上传附件（临时态，返回 id 供审批提交时回传） */
  'POST /api/bpm-server/files': async (req: Request, res: Response) => {
    await waitTime(300);
    // umi mock 不解析 multipart，文件名从 query 兜底取；真实后端从 multipart 解析
    const { fileName, fileSize } = req.query as {
      fileName?: string;
      fileSize?: string;
    };
    const file: MockFile = {
      id: nextFileId++,
      name: fileName || '未命名附件.pdf',
      size: Number(fileSize) || 0,
      contentType: 'application/octet-stream',
      uploaderName: 'admin',
      createTime: new Date().toISOString(),
    };
    files.push(file);
    res.send({
      success: true,
      data: {
        id: file.id,
        name: file.name,
        size: file.size,
        contentType: file.contentType,
        ext: file.name.split('.').pop()?.toLowerCase(),
        url: `/api/bpm-server/files/${file.id}/content`,
        uploaderName: file.uploaderName,
        createTime: file.createTime,
      },
    });
  },

  /** 12. GET /api/bpm-server/files/:id/content — 附件内容（mock 只回占位文本） */
  'GET /api/bpm-server/files/:id/content': async (
    req: Request,
    res: Response,
  ) => {
    const { id } = req.params as { id: string };
    const file = files.find((item) => String(item.id) === id);
    if (!file) {
      return error(res, 'FILE-404', '附件不存在或已被删除');
    }
    res.send(`mock 附件内容：${file.name}（${file.size} 字节）`);
  },

  /** 13. DELETE /api/bpm-server/files/:id — 删除临时附件（已绑定的不能删） */
  'DELETE /api/bpm-server/files/:id': async (req: Request, res: Response) => {
    await waitTime(120);
    const { id } = req.params as { id: string };
    const index = files.findIndex((item) => String(item.id) === id);
    if (index < 0) {
      return error(res, 'FILE-404', '附件不存在或已被删除');
    }
    if (files[index].instanceId) {
      return error(res, 'FILE-409', '附件已被使用，不能删除');
    }
    files.splice(index, 1);
    res.send({ success: true });
  },
};
