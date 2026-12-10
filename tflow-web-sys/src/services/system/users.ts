// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';
import { downloadXlsx, importExcel } from './importExport';

type ListParams = {
  page?: number;
  size?: number;
  username?: string;
  displayName?: string;
  email?: string;
  status?: number;
  deptId?: number;
  leaderId?: number;
  /** 岗位 id（精确），命中该岗位上的在职用户 */
  postId?: number;
};

type ListResponse = {
  success: boolean;
  data: {
    list: Sys.User[];
    page: number;
    size: number;
    total: number;
  };
};

/** GET /api/sys-server/users — 列表（分页 + 过滤） */
export async function listUsers(
  params: ListParams,
  options?: { [key: string]: any },
): Promise<ListResponse> {
  return request('/api/sys-server/users', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** GET /api/sys-server/users/all — 全量用户（用于下拉选择） */
export async function listAllUsers(options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Sys.User[] }>(
    '/api/sys-server/users/all',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** GET /api/sys-server/user/:id — 详情 */
export async function getUser(id: number, options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Sys.User }>(`/api/sys-server/user/${id}`, {
    method: 'GET',
    ...(options || {}),
  });
}

/** POST /api/sys-server/user — 新建用户 */
export async function createUser(
  body: {
    username: string;
    displayName: string;
    email?: string;
    deptId?: number | null;
    leaderId?: number | null;
    status?: number;
  },
  options?: { [key: string]: any },
) {
  return request<{
    success: boolean;
    /** 创建成功时 data.password 是本次生成的初始密码明文 */
    data?: Sys.User & { password?: string };
  }>('/api/sys-server/user', {
    method: 'POST',
    data: body,
    ...(options || {}),
  });
}

/** PUT /api/sys-server/user/:id — 更新用户 */
export async function updateUser(
  id: number,
  body: {
    username?: string;
    displayName?: string;
    email?: string;
    deptId?: number | null;
    leaderId?: number | null;
    status?: number;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.User }>(
    `/api/sys-server/user/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/user/:id — 删除用户 */
export async function deleteUser(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.User }>(
    `/api/sys-server/user/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

/** PUT /api/sys-server/user/:id/password — 重置密码 */
export async function resetUserPassword(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{
    success: boolean;
    data?: { id: number; username: string; password: string };
  }>(`/api/sys-server/user/${id}/password`, {
    method: 'PUT',
    ...(options || {}),
  });
}

/** GET /api/sys-server/user/export — 导出用户为 xlsx（列与导入模板一致） */
export async function exportUsers(options?: { [key: string]: any }) {
  return downloadXlsx('/api/sys-server/user/export', options);
}

/** GET /api/sys-server/user/import-template — 下载导入模板 */
export async function downloadUserImportTemplate(
  options?: { [key: string]: any },
) {
  return downloadXlsx('/api/sys-server/user/import-template', options);
}

/**
 * POST /api/sys-server/user/import — 批量导入用户。
 * 前端不解析 Excel，整个 .xlsx 以 multipart 推给后端解析入库。
 */
export async function importUsers(
  payload: { file: File; overwriteExisting: boolean },
  options?: { [key: string]: any },
) {
  return importExcel('/api/sys-server/user/import', payload, options);
}
