import { request } from './request';
import type { ApprovalParams, PageData, TaskItem, TaskListType } from './types';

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
