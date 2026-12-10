// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

type ListParams = {
  page?: number;
  size?: number;
  clientId?: string;
  status?: number;
  /** 所属商户；只有平台视角能跨商户查，不传表示不限 */
  tenantId?: number;
};

type ListResponse = {
  success: boolean;
  data: {
    list: Client.Client[];
    page: number;
    size: number;
    total: number;
  };
};

/** GET /api/sys-server/clients — 列表（分页 + 过滤） */
export async function listClients(
  params: ListParams,
  options?: { [key: string]: any },
): Promise<ListResponse> {
  return request('/api/sys-server/clients', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/**
 * GET /api/sys-server/clients/all — 全量客户端（用于下拉选择）。
 *
 * 扁平数组、不分页，字段同列表接口。
 */
export async function listAllClients(options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Client.Client[] }>(
    '/api/sys-server/clients/all',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

export async function listSelfClients(options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Client.Client[] }>(
    '/api/sys-server/clients/self',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** GET /api/sys-server/client/:id — 详情 */
export async function getClient(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Client.Client }>(
    `/api/sys-server/client/${id}`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/client — 新建 */
export async function createClient(
  body: Partial<Client.Client>,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Client.Client }>(
    '/api/sys-server/client',
    { method: 'POST', data: body, ...(options || {}) },
  );
}

/** PUT /api/sys-server/client/:id — 更新 */
export async function updateClient(
  id: number,
  body: Partial<Client.Client>,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Client.Client }>(
    `/api/sys-server/client/${id}`,
    { method: 'PUT', data: body, ...(options || {}) },
  );
}

/** DELETE /api/sys-server/client/:id — 删除 */
export async function deleteClient(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Client.Client }>(
    `/api/sys-server/client/${id}`,
    { method: 'DELETE', ...(options || {}) },
  );
}