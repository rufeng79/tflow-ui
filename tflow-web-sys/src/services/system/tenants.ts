// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';
import { downloadXlsx, importExcel } from './importExport';

type ListParams = {
  page?: number;
  size?: number;
  /** 商户名称（模糊匹配） */
  tenantName?: string;
  /** 商户编码（模糊匹配） */
  tenantCode?: string;
  /** 状态：1 正常 0 禁用 -1 注销 */
  status?: number;
};

type ListResponse = {
  success: boolean;
  data: {
    list: Sys.Tenant[];
    page: number;
    size: number;
    total: number;
  };
};

/** 商户新增/更新的请求体 */
export type TenantPayload = {
  tenantName?: string;
  tenantCode?: string;
  contactName?: string;
  contactPhone?: string;
  email?: string;
  logo?: string;
  address?: string;
  businessLicense?: string;
  status?: number;
  /** 到期时间，null 表示长期有效 */
  expireTime?: string | null;
  remark?: string;
};

/** GET /api/sys-server/tenants — 商户列表（分页 + 过滤） */
export async function listTenants(
  params: ListParams,
  options?: { [key: string]: any },
): Promise<ListResponse> {
  return request('/api/sys-server/tenants', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/**
 * GET /api/sys-server/tenants/all — 全量商户（用于下拉选择）。
 *
 * 扁平数组、不分页，字段同列表接口。
 */
export async function listAllTenants(options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Sys.Tenant[] }>(
    '/api/sys-server/tenants/all',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/tenant — 新建商户 */
export async function createTenant(
  body: TenantPayload,
  options?: { [key: string]: any },
) {
  return request<{
    success: boolean;
    /** 创建成功时带回自动创建的管理员账号与初始密码明文 */
    data?: Sys.Tenant & { adminUsername?: string; adminPassword?: string };
  }>('/api/sys-server/tenant', {
    method: 'POST',
    data: body,
    ...(options || {}),
  });
}

/** PUT /api/sys-server/tenant/:id — 更新商户 */
export async function updateTenant(
  id: number,
  body: TenantPayload,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Tenant }>(
    `/api/sys-server/tenant/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/tenant/:id — 删除商户 */
export async function deleteTenant(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Tenant }>(
    `/api/sys-server/tenant/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

/** GET /api/sys-server/tenant/export — 导出商户为 xlsx（列与导入模板一致） */
export async function exportTenants(options?: { [key: string]: any }) {
  return downloadXlsx('/api/sys-server/tenant/export', options);
}

/** GET /api/sys-server/tenant/import-template — 下载导入模板 */
export async function downloadTenantImportTemplate(
  options?: { [key: string]: any },
) {
  return downloadXlsx('/api/sys-server/tenant/import-template', options);
}

/**
 * POST /api/sys-server/tenant/import — 批量导入商户。
 * 前端不解析 Excel，整个 .xlsx 以 multipart 推给后端解析入库。
 */
export async function importTenants(
  payload: { file: File; overwriteExisting: boolean },
  options?: { [key: string]: any },
) {
  return importExcel('/api/sys-server/tenant/import', payload, options);
}
