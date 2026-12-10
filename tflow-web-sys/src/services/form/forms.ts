// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

type ListFormsParams = {
  page?: number;
  size?: number;
};

type ListFormsResponse = {
  success: boolean;
  data: {
    list: Form.FormItem[];
    page: number;
    size: number;
    total: number;
  };
};

type CreateFormParams = {
  formKey: string;
  name: string;
  description?: string;
};

type UpdateFormParams = {
  formKey?: string;
  name?: string;
  description?: string;
};

/** GET /api/bpm-server/flow/:flowId/version/:versionId/forms — 指定版本下的表单列表（分页） */
export async function listForms(
  flowId: number,
  versionId: number,
  params?: ListFormsParams,
  options?: { [key: string]: any },
): Promise<ListFormsResponse> {
  return request(`/api/bpm-server/flow/${flowId}/version/${versionId}/forms`, {
    method: 'GET',
    params: { ...(params || {}) },
    ...(options || {}),
  });
}

/**
 * GET /api/bpm-server/flow/:flowId/version/:versionId/forms/all —— 指定版本下的全部表单（不分页）
 * 用于「表单 Key」下拉选择 —— 节点配置场景下表单量很小，
 * 全量返回避免前端处理分页/搜索边界
 */
export async function listAllForms(
  flowId: number,
  versionId: number,
  options?: { [key: string]: any },
): Promise<{ success: boolean; data?: Form.FormItem[] }> {
  return request(`/api/bpm-server/flow/${flowId}/version/${versionId}/forms/all`, {
    method: 'GET',
    ...(options || {}),
  });
}

/** GET /api/form/:id — 表单详情 */
export async function getForm(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Form.FormItem }>(
    `/api/bpm-server/form/${id}`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/bpm-server/flow/:flowId/version/:versionId/form — 在指定版本下创建表单 */
export async function createForm(
  flowId: number,
  versionId: number,
  body: CreateFormParams,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Form.FormItem }>(
    `/api/bpm-server/flow/${flowId}/version/${versionId}/form`,
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** PUT /api/form/:id — 更新表单元数据（key/name/description） */
export async function updateForm(
  id: number,
  body: UpdateFormParams,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Form.FormItem }>(
    `/api/bpm-server/form/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/form/:id — 删除表单 */
export async function deleteForm(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Form.FormItem }>(
    `/api/bpm-server/form/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

/** PUT /api/form/:id/schema — 保存表单设计器产出的设计属性（不包含 key/name/description，这些走表单元数据接口） */
export type FormSchemaPayload = {
  /** 表单主键，与 URL :id 一致 */
  id: string;
  type: 'normal' | 'stepped';
  fields: FormDesigner.FormField[];
  steps: FormDesigner.Step[];
  layout: 'vertical' | 'horizontal' | 'inline';
  column: 1 | 2 | 3;
};

export async function saveFormSchema(
  id: number,
  body: FormSchemaPayload,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean }>(`/api/bpm-server/form/${id}/schema`, {
    method: 'PUT',
    data: body,
    ...(options || {}),
  });
}