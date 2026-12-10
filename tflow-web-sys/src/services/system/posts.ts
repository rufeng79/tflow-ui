// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';
import { downloadXlsx, importExcel } from './importExport';

type ListParams = {
  page?: number;
  size?: number;
  postName?: string;
  postCode?: string;
  deptId?: number;
  positionId?: number;
  status?: number;
};

type ListResponse = {
  success: boolean;
  data: {
    list: Sys.Post[];
    page: number;
    size: number;
    total: number;
  };
};

/** GET /api/sys-server/posts — 岗位列表（分页 + 过滤） */
export async function listPosts(
  params: ListParams,
  options?: { [key: string]: any },
): Promise<ListResponse> {
  return request('/api/sys-server/posts', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** GET /api/sys-server/posts/all — 全量岗位（用于下拉 / 分配岗位） */
export async function listAllPosts(
  params?: { deptId?: number; positionId?: number },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Post[] }>(
    '/api/sys-server/posts/all',
    {
      method: 'GET',
      params: { ...(params || {}) },
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/post — 新建岗位 */
export async function createPost(
  body: {
    deptId: number;
    positionId: number;
    postName: string;
    postCode: string;
    sort?: number;
    status?: number;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Post }>(
    '/api/sys-server/post',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** PUT /api/sys-server/post/:id — 更新岗位 */
export async function updatePost(
  id: number,
  body: {
    deptId?: number;
    positionId?: number;
    postName?: string;
    postCode?: string;
    sort?: number;
    status?: number;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Post }>(
    `/api/sys-server/post/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/post/:id — 删除岗位 */
export async function deletePost(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Post }>(
    `/api/sys-server/post/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

/** GET /api/sys-server/post/export — 导出岗位为 xlsx（列与导入模板一致） */
export async function exportPosts(options?: { [key: string]: any }) {
  return downloadXlsx('/api/sys-server/post/export', options);
}

/** GET /api/sys-server/post/import-template — 下载导入模板 */
export async function downloadPostImportTemplate(options?: {
  [key: string]: any;
}) {
  return downloadXlsx('/api/sys-server/post/import-template', options);
}

/**
 * POST /api/sys-server/post/import — 批量导入岗位。
 * 前端不解析 Excel，整个 .xlsx 以 multipart 推给后端解析入库。
 */
export async function importPosts(
  payload: { file: File; overwriteExisting: boolean },
  options?: { [key: string]: any },
) {
  return importExcel('/api/sys-server/post/import', payload, options);
}
