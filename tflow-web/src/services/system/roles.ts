// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

type ListParams = {
  page?: number;
  size?: number;
  roleName?: string;
  roleCode?: string;
};

type ListResponse = {
  success: boolean;
  data: {
    list: Sys.Role[];
    page: number;
    size: number;
    total: number;
  };
};

/** GET /api/sys-server/roles — 列表（分页 + 过滤） */
export async function listRoles(
  params: ListParams,
  options?: { [key: string]: any },
): Promise<ListResponse> {
  return request('/api/sys-server/roles', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** GET /api/sys-server/roles/all — 全量角色（用于下拉选择） */
export async function listAllRoles(options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Sys.Role[] }>(
    '/api/sys-server/roles/all',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/role — 新建角色 */
export async function createRole(
  body: { roleName: string; roleCode: string; remark?: string },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Role }>('/api/sys-server/role', {
    method: 'POST',
    data: body,
    ...(options || {}),
  });
}

/** PUT /api/sys-server/role/:id — 更新角色 */
export async function updateRole(
  id: number,
  body: { roleName?: string; roleCode?: string; remark?: string },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Role }>(
    `/api/sys-server/role/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/role/:id — 删除角色 */
export async function deleteRole(id: number, options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Sys.Role }>(
    `/api/sys-server/role/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}
