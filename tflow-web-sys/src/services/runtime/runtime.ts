// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

type ListResponse<T> = {
  success: boolean;
  data: {
    list: T[];
    page: number;
    size: number;
    total: number;
  };
};

// =====================================================================
// 发起流程（runtime/process）
// =====================================================================

/** GET /api/bpm-server/runtime/process/startable — 列出当前可发起的流程（已部署版本） */
export async function listStartableProcesses(
  params?: {
    page?: number;
    size?: number;
    flowKey?: string;
    name?: string;
    category?: string;
  },
  options?: { [key: string]: any },
) {
  return request<ListResponse<Runtime.StartableProcess>>(
    '/api/bpm-server/runtime/process/startable',
    {
      method: 'GET',
      params: { ...(params || {}) },
      ...(options || {}),
    },
  );
}

/** GET /api/bpm-server/runtime/process/:flowKey/start-form — 拉取流程的启动表单（含 schema） */
export async function getProcessStartForm(
  flowKey: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.StartFormPayload }>(
    `/api/bpm-server/runtime/process/${encodeURIComponent(flowKey)}/start-form`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/bpm-server/runtime/process/start — 启动一个流程实例 */
export async function startProcess(
  body: Runtime.StartProcessParams,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.ProcessInstance }>(
    '/api/bpm-server/runtime/process/start',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** GET /api/bpm-server/runtime/process/:instanceId/current-task — 拉取实例当前 userTask（填单页专用） */
export async function getProcessCurrentTask(
  instanceId: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.CurrentTaskPayload }>(
    `/api/bpm-server/runtime/process/${encodeURIComponent(instanceId)}/current-task`,
    { method: 'GET', ...(options || {}) },
  );
}

// =====================================================================
// 我的任务与审批（runtime/tasks）
// =====================================================================

/** GET /api/bpm-server/runtime/tasks — 当前用户的任务（按 type 切换：待办/我发起/待认领） */
export async function listMyTasks(
  params: {
    type: Runtime.TaskListType;
    page?: number;
    size?: number;
  },
  options?: { [key: string]: any },
) {
  return request<ListResponse<Runtime.TaskItem>>('/api/bpm-server/runtime/tasks', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** GET /api/bpm-server/runtime/tasks/:id — 任务详情（含流程变量快照） */
export async function getTaskDetail(
  taskId: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.TaskItem }>(
    `/api/bpm-server/runtime/tasks/${taskId}`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/bpm-server/runtime/tasks/:id/approval — 审批通过 / 退回 */
export async function approveTask(
  taskId: string,
  body: Runtime.ApprovalParams,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.ApprovalResult }>(
    `/api/bpm-server/runtime/tasks/${taskId}/approval`,
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/**
 * POST /api/bpm-server/runtime/tasks/:id/claim — 签收（认领）待认领任务。
 *
 * 后端把任务处理人置为当前登录用户；任务已被他人认领时返回 409。
 */
export async function claimTask(
  taskId: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.ClaimResult }>(
    `/api/bpm-server/runtime/tasks/${taskId}/claim`,
    {
      method: 'POST',
      ...(options || {}),
    },
  );
}

/**
 * GET /api/bpm-server/runtime/process/:instanceId/status — 实例当前状态。
 *
 * 「我的任务」页点「查看」时用：返回实例当前待办节点（`currentTasks[].taskKey`）
 * 与版本 id，前端据此渲染 BPMN 图并高亮当前节点。
 */
export async function getProcessInstanceStatus(
  instanceId: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.ProcessInstanceStatus }>(
    `/api/bpm-server/runtime/process/${encodeURIComponent(instanceId)}/status`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/**
 * GET /api/bpm-server/runtime/operations — 设计器目录：列出系统**全部**支持的 Operation
 *
 * 用于流程设计器 `/process/flows/designer` 选中 userTask 后，Setting 面板
 * 「可执行操作」多选框的可选项。后端返回全量 Operation[]（如 pass/reject/return），
 * 用户勾选的 code 集合存到 userTask 节点的 `flowable.operations` 字段。
 *
 * 注意：当前任务运行时可执行的操作（用户配置的子集）不在此接口返回，
 * 而是由 13.5 / 13.8 详情接口的 `task.operations` 字段给出。
 */
/**
 * GET /api/bpm-server/runtime/process/instances — 流程实例查询列表
 *
 * 按多条件分页查询所有流程实例（不限于当前用户）。用于流程查询页
 * /process/query —— 查询条件覆盖流程 ID、实例 ID、发起人、经办人、
 * 状态、创建时间、结束时间。
 *
 * 状态必选且可多选（逗号串，如 `running,completed`）：`running` 与其它三个互斥。
 * 后端按状态选表 —— 进行中查热表，已结束的查历史表；所以查已结束的状态
 * 必须带 `endTimeStart` / `endTimeEnd`（且只能查最近两个月）。
 */
export async function listProcessInstances(
  params?: {
    page?: number;
    size?: number;
    flowDefinitionId?: number;
    processInstanceId?: string;
    startByName?: string;
    assigneeName?: string;
    /** 逗号串：running / completed / rejected / cancelled（running 与其它互斥） */
    status?: string;
    startTimeStart?: string;
    startTimeEnd?: string;
    endTimeStart?: string;
    endTimeEnd?: string;
  },
  options?: { [key: string]: any },
) {
  return request<ListResponse<Runtime.ProcessInstanceItem>>(
    '/api/bpm-server/runtime/process/instances',
    {
      method: 'GET',
      params: { ...(params || {}) },
      ...(options || {}),
    },
  );
}

export async function listOperationsCatalog(
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: { operations: Runtime.Operation[] } }>(
    '/api/bpm-server/runtime/operations',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

// =====================================================================
// 审批页聚合接口（全部按 processInstanceId 查询，一个 tab 一个）
//
// 进入页面只调 detail；切到「审批记录」调 nodes、「附件」调 attachments、
// 「流程」调 diagram。三个 tab 接口都懒加载，首屏不请求。
// =====================================================================

/**
 * GET /api/bpm-server/runtime/process/:instanceId/detail — 审批页主数据
 *
 * 首屏唯一请求：流程抬头、各节点表单快照、当前待办（含审批按钮）。
 */
export async function getProcessDetail(
  instanceId: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.ProcessDetail }>(
    `/api/bpm-server/runtime/process/${encodeURIComponent(instanceId)}/detail`,
    { method: 'GET', ...(options || {}) },
  );
}

/** GET /api/bpm-server/runtime/process/:instanceId/nodes — 节点轨迹（开始事件 + 各用户任务） */
export async function getProcessNodes(
  instanceId: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.ProcessNodeTrace }>(
    `/api/bpm-server/runtime/process/${encodeURIComponent(instanceId)}/nodes`,
    { method: 'GET', ...(options || {}) },
  );
}

/**
 * GET /api/bpm-server/runtime/process/:instanceId/return-targets — 驳回目标节点
 *
 * 该实例已经走过的 userTask（同一节点只保留最近一次，按完成时间倒序），
 * 不含当前待办节点。驳回弹窗的选项来源。
 */
export async function getReturnTargets(
  instanceId: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.ReturnTarget[] }>(
    `/api/bpm-server/runtime/process/${encodeURIComponent(instanceId)}/return-targets`,
    { method: 'GET', ...(options || {}) },
  );
}

/**
 * POST /api/bpm-server/runtime/process/:instanceId/cancel — 撤销流程（仅发起人）
 *
 * 实例置「已撤销」，未办任务全部收尾。已结束的实例后端返回 TASK-412。
 */
export async function cancelProcessInstance(
  instanceId: string,
  comment?: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.ApprovalResult }>(
    `/api/bpm-server/runtime/process/${encodeURIComponent(instanceId)}/cancel`,
    { method: 'POST', data: { comment }, ...(options || {}) },
  );
}

/** GET /api/bpm-server/runtime/process/:instanceId/attachments — 实例全部附件（发起 + 各审批节点） */
export async function getProcessAttachments(
  instanceId: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.ProcessAttachmentPayload }>(
    `/api/bpm-server/runtime/process/${encodeURIComponent(instanceId)}/attachments`,
    { method: 'GET', ...(options || {}) },
  );
}

/** GET /api/bpm-server/runtime/process/:instanceId/diagram — 流程图 XML + 各 activity 状态 */
export async function getProcessDiagram(
  instanceId: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Runtime.ProcessDiagram }>(
    `/api/bpm-server/runtime/process/${encodeURIComponent(instanceId)}/diagram`,
    { method: 'GET', ...(options || {}) },
  );
}

// =====================================================================
// 附件文件接口（/api/bpm-server/files）
//
// 上传与审批解耦：先 POST 拿 id（临时态），审批提交时把 id 放进
// ApprovalParams.attachmentIds；绑定失败整单回滚，不会出现「批了但附件没绑上」。
// =====================================================================

/**
 * POST /api/bpm-server/files — 上传附件（临时态，未绑定业务）
 *
 * 返回的 `data.id` 就是审批提交时要用的附件 id。
 */
export async function uploadFile(file: File, options?: { [key: string]: any }) {
  const form = new FormData();
  form.append('file', file);
  return request<{ success: boolean; data?: Runtime.FileInfo }>(
    '/api/bpm-server/files',
    {
      method: 'POST',
      data: form,
      // 传 FormData 时强制 'form'，由浏览器补 multipart boundary
      requestType: 'form',
      ...(options || {}),
    },
  );
}

/** DELETE /api/bpm-server/files/:id — 删除尚未绑定的临时附件（已绑定的会返回 FILE-409） */
export async function deleteFile(
  fileId: string | number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean }>(
    `/api/bpm-server/files/${encodeURIComponent(String(fileId))}`,
    { method: 'DELETE', ...(options || {}) },
  );
}

/**
 * GET /api/bpm-server/files/:id/content — 附件内容地址
 *
 * 只拼 URL 不发请求，直接给 `<a href>` / `window.open` 用；
 * `inline=true` 时后端按内联返回（图片 / PDF 可直接在浏览器预览）。
 */
export function fileContentUrl(
  fileId: string | number,
  inline = false,
): string {
  return `/api/bpm-server/files/${encodeURIComponent(String(fileId))}/content${
    inline ? '?inline=true' : ''
  }`;
}
