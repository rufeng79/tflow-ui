// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

type ListParams = {
  page?: number;
  size?: number;
  permissionName?: string;
  permissionCode?: string;
  resourceType?: string;
  clientId?: number;
  bizFunctionId?: number;
  parentId?: number;
  status?: string;
};

type ListResponse = {
  success: boolean;
  data: {
    list: Permission.PermissionItem[];
    page: number;
    size: number;
    total: number;
  };
};

/** GET /api/permissions — 列表（分页 + 过滤） */
export async function listPermissions(
  params: ListParams,
  options?: { [key: string]: any },
): Promise<ListResponse> {
  return request('/api/permissions', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** GET /api/permission/:id — 详情 */
export async function getPermission(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Permission.PermissionItem }>(
    `/api/permission/${id}`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/permission — 新建 */
export async function createPermission(
  body: Partial<Permission.PermissionItem>,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Permission.PermissionItem }>(
    '/api/permission',
    { method: 'POST', data: body, ...(options || {}) },
  );
}

/** PUT /api/permission/:id — 更新 */
export async function updatePermission(
  id: number,
  body: Partial<Permission.PermissionItem>,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Permission.PermissionItem }>(
    `/api/permission/${id}`,
    { method: 'PUT', data: body, ...(options || {}) },
  );
}

/** DELETE /api/permission/:id — 删除 */
export async function deletePermission(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean }>(`/api/permission/${id}`, {
    method: 'DELETE',
    ...(options || {}),
  });
}

/**
 * 导入响应里的失败明细。每一行对应 Excel 文件里的一行（含表头）。
 */
export type ImportPermissionFailure = {
  row: number;
  permissionCode: string;
  reason: string;
};

/**
 * 批量导入结果。`imported` / `overwritten` 是写入成功的计数，
 * `skipped` 是因为权限编码已存在且未勾选「覆盖」时跳过的，
 * `failed` 是行级错误（如表头不符、必填项缺失、重复等）。
 */
export type ImportPermissionResult = {
  imported: number;
  skipped: number;
  overwritten: number;
  failed: ImportPermissionFailure[];
};

/**
 * 批量导入请求参数。
 *
 * 调 `importPermissions({file, overwriteExisting})` 即可，service 会把 xlsx
 * 放进 `FormData` 里以 `multipart/form-data` 上传。后端通过 `file` 字段
 * 接收文件本身，`overwriteExisting` 走普通表单字段。
 */
export type ImportPermissionPayload = {
  file: File;
  overwriteExisting: boolean;
};

/**
 * POST /api/permissions/import — 批量导入。
 * 前端不解析 Excel：把整个 .xlsx 放进 FormData 以 multipart 上传到后端，
 * 由后端解析、校验、入库，返回 `{ imported, skipped, overwritten, failed }`。
 */
export async function importPermissions(
  payload: ImportPermissionPayload,
  options?: { [key: string]: any },
): Promise<{ success: boolean; data?: ImportPermissionResult }> {
  const form = new FormData();
  form.append('file', payload.file);
  form.append('overwriteExisting', String(payload.overwriteExisting));
  return request('/api/permissions/import', {
    method: 'POST',
    data: form,
    // umijs/max 默认 axios 会嗅探 content-type；传 FormData 时强制 'form'
    // 让 axios 不要主动设置 Content-Type，由浏览器补上正确的 multipart boundary
    requestType: 'form',
    ...(options || {}),
  });
}

/**
 * GET /api/permissions/import-template — 下载导入模板。
 * 返回 xlsx 的 Blob，调用方负责落地为文件并触发浏览器下载。
 */
export async function downloadImportTemplate(
  options?: { [key: string]: any },
): Promise<Blob> {
  const res = await request<Blob>('/api/permissions/import-template', {
    method: 'GET',
    responseType: 'blob',
    getResponse: true,
    ...(options || {}),
  });
  // request getResponse 模式下 res = { data, response }；取 Blob
  // 这里直接返回 res.data，由调用方处理
  return (res as { data: Blob }).data;
}

/**
 * POST /api/sys-server/permissions/check — 批量校验当前登录用户持有的权限码。
 *
 * 调用方把页面上关心的 menu/button 码列出来一次性 POST，
 * 后端按当前用户角色返回 `code → boolean` 的 map。
 *
 * 返回的 map 一定包含请求里的所有 key，未知码默认 false。
 */
export async function checkPermissions(
  codes: string[],
  options?: { [key: string]: any },
) {
  return request<{
    success: boolean;
    data?: Record<string, boolean>;
  }>('/api/sys-server/permissions/check', {
    method: 'POST',
    data: { codes },
    ...(options || {}),
  });
}
