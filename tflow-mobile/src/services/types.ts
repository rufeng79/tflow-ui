/**
 * 移动端用到的接口类型
 *
 * 从主工程 src/services/runtime/typings.d.ts 裁剪而来 —— 只保留移动端会渲染的字段。
 * 完整定义以主工程为准，这里不做重复维护，加字段时两边对一下。
 */

/** 后端统一响应包装 com.tjava.function.common.struct.Result */
export interface ApiResult<T> {
  success: boolean;
  data?: T;
  errorCode?: string;
  errorMessage?: string;
}

export interface PageData<T> {
  list: T[];
  page: number;
  size: number;
  total: number;
}

/** 任务列表类型：待办 / 我发起 / 待认领 */
export type TaskListType = 'todo' | 'started' | 'unassigned';

/** 审批动作，后端按节点配置的 flowable.operations 下发 */
export interface Operation {
  code: string;
  name: string;
  buttonType?: 'primary' | 'default' | 'danger' | 'dashed' | 'link';
  icon?: string;
  /**
   * 系统按任务状态自动附加的按钮（驳回 / 转办 / 代办），
   * 不是流程设计时配在节点上的。底部操作栏据此决定先放谁。
   */
  builtin?: boolean;
  /** @deprecated 后端字段是 builtin，旧命名保留只为过渡期兜底 */
  system?: boolean;
}

/** 驳回目标节点（GET /runtime/process/:instanceId/return-targets） */
export interface ReturnTarget {
  /** 节点定义 key，驳回时回传为 targetTaskKey */
  taskKey: string;
  taskName: string;
  /** 该节点最近一次的处理人 */
  assignee?: string | null;
  /** 该节点最近一次的完成时间 */
  completeTime?: string | null;
}

export interface NodeHistoryItem {
  taskKey: string;
  taskName: string;
  formSchema: string;
  variables: Record<string, unknown>;
  completedAt?: string;
  completedBy?: string;
}

export interface TaskItem {
  id: string;
  processInstanceId: string;
  /** 流程名称，如「采购申请」 */
  flow_name: string;
  /** 流程分类，如「采购管理」「财务」，用于待办列表筛选 */
  category?: string;
  flowKey: string;
  taskName: string;
  taskKey: string;
  taskAssignee?: string;
  startBy: number;
  /** 发起人姓名 */
  start_by_name: string;
  assignee: string;
  assigneeName: string;
  /** 处理人是否就是发起人：0 否 / 1 是 */
  sameAsStarter?: number;
  createTime: string;
  variables: Record<string, unknown>;
  formSchema?: string;
  /** 只有详情接口返回；空数组表示该任务不允许审批操作 */
  operations?: Operation[];
  nodeHistories?: NodeHistoryItem[];
  /**
   * @deprecated 后端已改用 flow_name，保留只为过渡期兜底，
   * 业务代码统一走 utils/task.ts 的 flowNameOf()。
   */
  flowDefinitionName?: string;
  /** @deprecated 同上，改用 start_by_name / starterOf() */
  startByName?: string;
}

export interface ApprovalParams {
  action: string;
  comment?: string;
  /** 驳回目标节点（userTask 的 taskDefKey）；不传退回上一节点 */
  targetTaskKey?: string;
  /** 转办 / 代办的目标用户登录名（后端字段名 targetAssignee） */
  targetAssignee?: string;
  /** 本节点表单填写的值：只有「通过」会带着往下流转 */
  variables?: Record<string, unknown>;
  /** 随本次审批上传的附件 id（POST /files 返回的 id） */
  attachmentIds?: Array<string | number>;
  /** 节点表单里 Upload 字段上传的附件 id，只绑到当前任务 */
  extAttachmentIds?: Array<string | number>;
}

/** 附件：POST /files 的返回，也是表单 Upload 字段值的形状 */
export interface FileInfo {
  id: string | number;
  name: string;
  size?: string | number | null;
  contentType?: string;
  ext?: string;
  url?: string;
}

/**
 * 流程节点轨迹（GET /runtime/process/:instanceId/nodes）
 *
 * 只有「已经发生过」的节点，还没走到的节点后端不下发 —— 审批详情的时间线
 * 因此只画已发生 + 当前，不虚构后续节点。
 */
export interface ProcessNodeRecord {
  /** startEvent / userTask；自动节点是 BPMN 原值（serviceTask / scriptTask…） */
  nodeType: string;
  bizTaskId?: string | number | null;
  nodeName: string;
  /** 处理人登录名；待认领为空 */
  assignee?: string | null;
  startTime?: string | null;
  /** 为空表示仍在处理中 */
  endTime?: string | null;
  /** 0 待认领 / 1 处理中 / 2 已完成 / 3 驳回 / 5 终止 / 6 跳过 */
  taskStatus?: number | null;
  /** 审批意见；跳过时是跳过原因 */
  remark?: string | null;
  /** pass / reject / return / skip */
  approveResult?: string | null;
}

export interface ProcessNodeTrace {
  processInstanceId: string;
  processName: string;
  startBy?: string | number;
  startByName?: string;
  nodeData: ProcessNodeRecord[];
}

/**
 * 流程详情里的节点表单快照（GET /runtime/process/:instanceId/detail → formData[]）
 *
 * `nodeType=start` 是发起时填的内容（页面的「申请内容」），
 * 其余是已经提交过的审批节点（「节点信息」）。当前待办不在这里。
 */
export interface ProcessFormData {
  nodeType: string;
  nodeName: string;
  nodeId?: string;
  bizTaskId?: string | number | null;
  /** 处理人登录名；发起节点是发起人，待认领为空 */
  assignee?: string | null;
  /** 该节点表单 schema（formily JSON 字符串），没配表单时为 null */
  formSchema?: string | null;
  /** 该节点提交的变量快照 */
  variables?: string | Record<string, unknown> | null;
  /** pass / return / reject / skip */
  approveResult?: string | null;
  /** 审批备注（拒绝 / 驳回不走引擎，意见只在这里） */
  remark?: string | null;
}

/** 当前待办任务（详情接口下发，含本节点表单和可执行操作） */
export interface ProcessCurrentTask {
  taskId: string;
  /** 处理人登录名；候选池未认领时为空 */
  taskAssignee?: string | null;
  /** 代办时是原处理人 */
  taskOwner?: string | null;
  delegated?: boolean;
  formSchema?: string | null;
  operations?: Operation[];
}

export interface ProcessDetail {
  processData: {
    processInstanceId: string;
    processName: string;
    startBy?: string | number;
    startByName?: string;
  };
  processInstanceStatus?: string;
  formData: ProcessFormData[];
  currentTask: ProcessCurrentTask[];
  attachmentCount?: number;
}

/** 附件来源：发起时上传 / 审批过程中补充 */
export type AttachmentCategory = 'start' | 'approval';

/** 流程附件（GET /runtime/process/:instanceId/attachments） */
export interface ProcessAttachmentItem {
  /** 形如 ATT-12，后缀就是 sys_file.id，取内容前要去掉前缀 */
  id: string;
  name: string;
  /** 字节数（Long 会转成字符串下发） */
  size?: string | number | null;
  category: AttachmentCategory;
  uploaderId?: string | number | null;
  uploaderName?: string;
  /** 上传所在节点的 BPMN id；发起附件为空串 */
  nodeId?: string;
  /** 上传所在节点名；发起附件为「发起申请」 */
  nodeName?: string;
  uploadedAt?: string | null;
}

export interface ProcessAttachmentPayload {
  processInstanceId?: string;
  processName?: string;
  /**
   * 注意字段名是后端的拼写 `attachementData`（少一个 h 之后又多个 t），
   * 不要「修正」成 attachmentData，否则线上永远取不到值。
   */
  attachementData?: ProcessAttachmentItem[];
}

/** 系统用户（GET /api/sys-server/users 列表项，只保留移动端选人要用的字段） */
export interface SysUser {
  id: number;
  username: string;
  displayName: string;
  deptId?: number | null;
  deptName?: string;
  postNames?: string;
  status: number;
}

/** 部门树（GET /api/sys-server/depts） */
export interface SysDeptNode {
  id: number;
  deptName: string;
  children?: SysDeptNode[];
}

export interface CurrentUser {
  id: number;
  username: string;
  displayName: string;
  email: string;
  phone?: string | null;
  tenantId?: string | number;
}

/* ==========================================================================
   发起流程 / 流程查询
   ========================================================================== */

/**
 * 可发起的流程（流程定义 + 已部署版本）
 *
 * GET /api/bpm-server/runtime/process/startable
 * 只下发已部署（status=1）的版本，deployedVersionId 是发起时要带上的版本 id。
 */
export interface StartableProcess {
  id: number;
  flowKey: string;
  name: string;
  category?: string;
  description?: string;
  deployedVersionId: number;
  deployedVersionName: string;
}

/**
 * 启动表单（含 schema）
 *
 * GET /api/bpm-server/runtime/process/:flowKey/start-form
 * 一次拿齐「流程基本信息 + 初始表单 schema」，不用像 Web 端那样
 * 先查版本再查表单两跳。
 */
export interface StartFormPayload {
  flowDefinitionId: number;
  flowVersionId: number;
  /** 启动了初始表单时才有；没配表单时后端不给这个字段 */
  formId?: number;
  formName?: string;
  flowName: string;
  category?: string;
  versionName?: string;
  /** 表单设计器产出的 formily schema（JSON 字符串） */
  formSchema?: string;
}

/** 发起流程请求体 POST /api/bpm-server/runtime/process/start */
export interface StartProcessParams {
  flowDefinitionId: number;
  flowVersionId: number;
  /** 没配初始表单时传 null */
  formId: number | null;
  variables: Record<string, unknown> | null;
  /** 「添加附件」上传的附件 id：后端写进实例附件列表 */
  attachmentIds?: Array<string | number>;
  /** 表单 Upload 字段里的附件 id：只绑到实例上，不进附件列表 */
  extAttachmentIds?: Array<string | number>;
  /** 发起备注（选填），后端以 start_remark 写进流程变量 */
  remark?: string;
}

export type ProcessStatus = 'running' | 'completed' | 'rejected' | 'cancelled';

/**
 * 流程实例列表项
 *
 * GET /api/bpm-server/runtime/process/instances
 * 只带列表需要的字段：当前处理人 / 当前节点只有 running 才有值；
 * endTime 只有 completed / rejected / cancelled 才有值。
 */
export interface ProcessInstanceItem {
  id: string;
  flowDefinitionId: number;
  flowVersionId: number;
  flowKey: string;
  flowDefinitionName: string;
  startBy: number;
  startByName: string;
  startTime: string;
  status: ProcessStatus;
  currentAssignee?: number;
  currentAssigneeName?: string;
  currentTaskName?: string;
  endTime?: string;
}
