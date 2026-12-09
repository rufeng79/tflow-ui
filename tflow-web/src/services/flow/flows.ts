// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

// =====================================================================
// 主记录 (FlowDefinition) 相关接口
// =====================================================================

type ListDefinitionParams = {
  page?: number;
  size?: number;
  name?: string;
  flowKey?: string;
  category?: string;
};

type ListDefinitionResponse = {
  success: boolean;
  data: {
    list: Flow.FlowDefinition[];
    page: number;
    size: number;
    total: number;
  };
};

type CreateDefinitionParams = {
  flowKey: string;
  name: string;
  category: string;
  description?: string;
};

type UpdateDefinitionParams = {
  name?: string;
  category?: string;
  description?: string;
};

/** GET /api/bpm-server/flow/definitions — 主记录列表（分页 + 过滤） */
export async function listFlowDefinitions(
  params: ListDefinitionParams,
  options?: { [key: string]: any },
): Promise<ListDefinitionResponse> {
  return request('/api/bpm-server/flow/definitions', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** GET /api/bpm-server/flow/definition/:id — 主记录详情 */
export async function getFlowDefinition(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowDefinition }>(
    `/api/bpm-server/flow/definition/${id}`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/bpm-server/flow/definition — 新建主记录（自动创建 v1 草稿版本） */
export async function createFlowDefinition(
  body: CreateDefinitionParams,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowDefinition }>(
    '/api/bpm-server/flow/definition',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** PUT /api/bpm-server/flow/definition/:id — 更新主记录元数据 */
export async function updateFlowDefinition(
  id: number,
  body: UpdateDefinitionParams,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowDefinition }>(
    `/api/bpm-server/flow/definition/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/bpm-server/flow/definition/:id — 删除主记录（级联删除所有版本） */
export async function deleteFlowDefinition(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowDefinition }>(
    `/api/bpm-server/flow/definition/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

// =====================================================================
// 版本记录 (FlowVersion) 相关接口
// =====================================================================

type UpdateVersionParams = {
  /** 版本描述；传 undefined 等于清空 */
  description?: string;
  /** 初始表单 id（该版本下的表单）；传 null 等于清空 */
  initialFormId?: number | null;
};

/** GET /api/bpm-server/flow/definition/:id/versions — 主记录下的所有版本（version desc） */
export async function listFlowVersions(
  definitionId: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersion[] }>(
    `/api/bpm-server/flow/definition/${definitionId}/versions`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/bpm-server/flow/definition/:id/version — 基于最新版本创建新草稿 */
export async function createFlowVersion(
  definitionId: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersion }>(
    `/api/bpm-server/flow/definition/${definitionId}/version`,
    {
      method: 'POST',
      ...(options || {}),
    },
  );
}

/** POST /api/bpm-server/flow/version/:id/copy — 基于指定版本创建新草稿 */
export async function copyFlowVersion(
  versionId: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersion }>(
    `/api/bpm-server/flow/version/${versionId}/copy`,
    {
      method: 'POST',
      ...(options || {}),
    },
  );
}

/** GET /api/bpm-server/flow/version/:id — 版本详情 */
export async function getFlowVersion(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersion }>(
    `/api/bpm-server/flow/version/${id}`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** PUT /api/bpm-server/flow/version/:id — 更新版本描述 */
export async function updateFlowVersion(
  id: number,
  body: UpdateVersionParams,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersion }>(
    `/api/bpm-server/flow/version/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** GET /api/bpm-server/flow/version/:id/xml — 拉取版本 BPMN XML */
export async function getFlowVersionXml(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersionXml }>(
    `/api/bpm-server/flow/version/${id}/xml`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** PUT /api/bpm-server/flow/version/:id/xml — 保存草稿版本的 BPMN XML */
export async function saveFlowVersionXml(
  id: number,
  body: { bpmnXml: string },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersion }>(
    `/api/bpm-server/flow/version/${id}/xml`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/bpm-server/flow/version/:id — 仅草稿版本可删除 */
export async function deleteFlowVersion(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersion }>(
    `/api/bpm-server/flow/version/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

/** POST /api/bpm-server/flow/version/:id/deploy — 草稿 → 已部署 (0→1) */
export async function deployFlowVersion(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersion }>(
    `/api/bpm-server/flow/version/${id}/deploy`,
    {
      method: 'POST',
      ...(options || {}),
    },
  );
}

/** POST /api/bpm-server/flow/version/:id/suspend — 已部署 → 挂起 (1→2) 仅最新已部署可挂起 */
export async function suspendFlowVersion(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersion }>(
    `/api/bpm-server/flow/version/${id}/suspend`,
    {
      method: 'POST',
      ...(options || {}),
    },
  );
}

/** POST /api/bpm-server/flow/version/:id/activate — 挂起 → 已部署 (2→1) */
export async function activateFlowVersion(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Flow.FlowVersion }>(
    `/api/bpm-server/flow/version/${id}/activate`,
    {
      method: 'POST',
      ...(options || {}),
    },
  );
}