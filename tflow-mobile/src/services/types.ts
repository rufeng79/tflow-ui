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
  /** 系统自动附加的按钮（驳回 / 转办 / 代办），不是流程设计时配的 */
  system?: boolean;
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
  targetTaskKey?: string;
  targetUser?: string;
}

export interface CurrentUser {
  id: number;
  username: string;
  displayName: string;
  email: string;
  phone?: string | null;
  tenantId?: string | number;
}
