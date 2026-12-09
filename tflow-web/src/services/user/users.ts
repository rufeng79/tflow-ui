// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

type ListParams = {
  page?: number;
  size?: number;
  username?: string;
  email?: string;
  phone?: string;
  status?: number;
  deptId?: number;
  leaderUserId?: number;
};

type CreateUserParams = {
  username: string;
  email: string;
  phone?: string;
  password: string;
  deptId?: number;
  deptName?: string;
  leaderUserId?: number;
  leaderUserName?: string;
};

type ListResponse = {
  success: boolean;
  data: {
    list: User.User[];
    page: number;
    size: number;
    total: number;
  };
};

/** GET /api/users — 列表（分页 + 过滤） */
export async function listUsers(
  params: ListParams,
  options?: { [key: string]: any },
): Promise<ListResponse> {
  return request('/api/users', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** GET /api/users/search — 按 username 做左模糊匹配，用于下拉搜索 */
export async function searchUsersByUsername(
  username: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: User.User[] }>(
    '/api/users/search',
    {
      method: 'GET',
      params: { username },
      ...(options || {}),
    },
  );
}

/** GET /api/user/:id — 详情 */
export async function getUser(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: User.User }>(
    `/api/user/${id}`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/user — 新建 */
export async function createUser(
  body: CreateUserParams,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: User.User }>('/api/user', {
    method: 'POST',
    data: body,
    ...(options || {}),
  });
}

/** PUT /api/user/:id — 更新 */
export async function updateUser(
  id: number,
  body: Partial<User.User>,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: User.User }>(
    `/api/user/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/user/:id — 删除 */
export async function deleteUser(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: User.User }>(
    `/api/user/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}