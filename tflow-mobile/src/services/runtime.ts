import { devMockFileBlob } from '@/utils/devPreview';
import { request, requestBlob } from './request';
import type {
  ApprovalParams,
  FileInfo,
  PageData,
  ProcessAttachmentPayload,
  ProcessDetail,
  ProcessInstanceItem,
  ProcessNodeTrace,
  ReturnTarget,
  StartableProcess,
  StartFormPayload,
  StartProcessParams,
  TaskItem,
  TaskListType,
} from './types';

/**
 * 我的任务列表
 *
 * GET /api/bpm-server/runtime/tasks?type=todo|started|unassigned
 * 列表接口不返回 operations 和 nodeHistories，只有详情接口返回。
 *
 * keyword 同时匹配流程名称和发起人；category 取字典 flow_category 的 value。
 */
export function listMyTasks(params: {
  type: TaskListType;
  page?: number;
  size?: number;
  keyword?: string;
  category?: string | null;
}): Promise<PageData<TaskItem>> {
  return request<PageData<TaskItem>>({
    url: '/api/bpm-server/runtime/tasks',
    params: { ...params },
  });
}

/** 任务详情：含流程变量快照、各节点表单 schema、可执行操作 */
export function getTaskDetail(taskId: string): Promise<TaskItem> {
  return request<TaskItem>({ url: `/api/bpm-server/runtime/tasks/${taskId}` });
}

/** 审批：action 取自任务下发的 operations[].code */
export function approveTask(
  taskId: string,
  body: ApprovalParams,
): Promise<unknown> {
  return request<unknown>({
    url: `/api/bpm-server/runtime/tasks/${taskId}/approval`,
    method: 'POST',
    data: body,
  });
}

/** 签收待认领任务；已被他人认领时后端返回 409 */
export function claimTask(taskId: string): Promise<unknown> {
  return request<unknown>({
    url: `/api/bpm-server/runtime/tasks/${taskId}/claim`,
    method: 'POST',
  });
}

/**
 * 节点轨迹：审批详情的时间线用
 *
 * GET /api/bpm-server/runtime/process/:processInstanceId/nodes
 * 只返回已经发生过的节点（含发起），未到达的节点拿不到。
 */
export function getProcessNodes(
  processInstanceId: string,
): Promise<ProcessNodeTrace> {
  return request<ProcessNodeTrace>({
    url: `/api/bpm-server/runtime/process/${processInstanceId}/nodes`,
  });
}

/**
 * 流程详情：申请内容 + 各节点表单快照 + 当前待办
 *
 * GET /api/bpm-server/runtime/process/:processInstanceId/detail
 * 权限是 instance-detail，和任务详情分开；移动端取不到时页面回退用任务数据。
 */
export function getProcessDetail(
  processInstanceId: string,
): Promise<ProcessDetail> {
  return request<ProcessDetail>({
    url: `/api/bpm-server/runtime/process/${encodeURIComponent(
      processInstanceId,
    )}/detail`,
  });
}

/**
 * 流程附件：发起时上传的 + 各审批节点补充的，一次拿全
 *
 * GET /api/bpm-server/runtime/process/:processInstanceId/attachments
 * 返回体字段名是后端的 `attachementData`（拼写如此），见 types.ts 注释。
 */
export function getProcessAttachments(
  processInstanceId: string,
): Promise<ProcessAttachmentPayload> {
  return request<ProcessAttachmentPayload>({
    url: `/api/bpm-server/runtime/process/${encodeURIComponent(
      processInstanceId,
    )}/attachments`,
  });
}

/**
 * 驳回目标节点
 *
 * GET /api/bpm-server/runtime/process/:processInstanceId/return-targets
 * 该实例已经走过的 userTask（同一节点只留最近一次，按完成时间倒序），
 * 第一项就是「上一节点」；驳回时把选中的 taskKey 作为 targetTaskKey 回传。
 */
export function getReturnTargets(
  processInstanceId: string,
): Promise<ReturnTarget[]> {
  return request<ReturnTarget[]>({
    url: `/api/bpm-server/runtime/process/${encodeURIComponent(
      processInstanceId,
    )}/return-targets`,
  });
}

/**
 * 撤销流程实例：只有发起人、且流程还在跑时可用
 *
 * POST /api/bpm-server/runtime/process/:processInstanceId/cancel
 * 撤销后实例置「已撤销」，未办任务全部作废且不可恢复。
 */
export function cancelProcessInstance(
  processInstanceId: string,
  comment?: string,
): Promise<unknown> {
  return request<unknown>({
    url: `/api/bpm-server/runtime/process/${encodeURIComponent(
      processInstanceId,
    )}/cancel`,
    method: 'POST',
    data: { comment },
  });
}

/**
 * 取附件内容（Blob）
 *
 * 预览和下载都走它：拿到二进制后由页面决定渲染还是存盘，
 * 不依赖浏览器的「链接打开附件」行为（移动端 / WebView 里不可靠）。
 */
export function getFileBlob(
  url: string,
  hint?: { name?: string; ext?: string },
): Promise<Blob> {
  const mocked = devMockFileBlob(url, hint);
  if (mocked) return Promise.resolve(mocked);
  return requestBlob(url);
}

/**
 * 上传附件：POST /api/bpm-server/files（multipart，字段名 file）
 *
 * 拿到 id 后随审批一起提交（`attachmentIds`），没绑定的临时文件后端会清理。
 */
export function uploadFile(file: File): Promise<FileInfo> {
  const form = new FormData();
  form.append('file', file);
  return request<FileInfo>({
    url: '/api/bpm-server/files',
    method: 'POST',
    formData: form,
  });
}

/**
 * 可发起的流程列表
 *
 * GET /api/bpm-server/runtime/process/startable
 * 只返回已部署版本；name 是流程名模糊匹配，category 是流程分类。
 */
export function listStartableProcesses(params?: {
  page?: number;
  size?: number;
  name?: string;
  category?: string;
}): Promise<PageData<StartableProcess>> {
  return request<PageData<StartableProcess>>({
    url: '/api/bpm-server/runtime/process/startable',
    params: { ...params },
  });
}

/**
 * 启动表单：流程基本信息 + 初始表单 schema
 *
 * GET /api/bpm-server/runtime/process/:flowKey/start-form
 * 流程没配初始表单时 formId / formSchema 为空，可以直接发起。
 */
export function getProcessStartForm(
  flowKey: string,
): Promise<StartFormPayload> {
  return request<StartFormPayload>({
    url: `/api/bpm-server/runtime/process/${encodeURIComponent(
      flowKey,
    )}/start-form`,
  });
}

/** 发起流程：创建实例，返回实例 id */
export function startProcess(
  body: StartProcessParams,
): Promise<{ id: string }> {
  return request<{ id: string }>({
    url: '/api/bpm-server/runtime/process/start',
    method: 'POST',
    data: body,
  });
}

/**
 * 流程实例列表（流程查询）
 *
 * GET /api/bpm-server/runtime/process/instances
 * status 支持逗号串；running 与其它状态互斥，不能混传。
 */
export function listProcessInstances(params?: {
  page?: number;
  size?: number;
  processInstanceId?: string;
  startByName?: string;
  assigneeName?: string;
  status?: string;
  startTimeStart?: string;
  startTimeEnd?: string;
  endTimeStart?: string;
  endTimeEnd?: string;
}): Promise<PageData<ProcessInstanceItem>> {
  return request<PageData<ProcessInstanceItem>>({
    url: '/api/bpm-server/runtime/process/instances',
    params: { ...params },
  });
}
