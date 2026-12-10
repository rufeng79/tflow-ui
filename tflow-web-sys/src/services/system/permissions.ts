// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';
import { downloadXlsx, importExcel } from './importExport';

type ListParams = {
  page?: number;
  size?: number;
  permName?: string;
  permCode?: string;
  permType?: 'menu' | 'api' | 'button' | 'data';
  /** 只看某个 client 的权限；省略 = 全部 */
  clientId?: number;
};

type ListResponse = {
  success: boolean;
  data: {
    list: Sys.Permission[];
    page: number;
    size: number;
    total: number;
  };
};

/** GET /api/sys-server/permissions — 列表（分页 + 过滤） */
export async function listPermissions(
  params: ListParams,
  options?: { [key: string]: any },
): Promise<ListResponse> {
  return request('/api/sys-server/permissions', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** GET /api/sys-server/permissions/all — 全量权限（用于下拉选择） */
export async function listAllPermissions(
  params?: { clientId?: number },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Permission[] }>(
    '/api/sys-server/permissions/all',
    {
      method: 'GET',
      params: { ...params },
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/permission — 新建权限 */
export async function createPermission(
  body: {
    clientId: number;
    permCode: string;
    permName: string;
    permType: 'menu' | 'api' | 'button' | 'data';
    parentId?: number | null;
    icon?: string;
    component?: string;
    path?: string;
    httpMethod?: string;
    /** 是否只能平台使用：1 是 0 否 */
    isPlatformOnly?: number;
    sort?: number;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Permission }>(
    '/api/sys-server/permission',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** PUT /api/sys-server/permission/:id — 更新权限 */
export async function updatePermission(
  id: number,
  body: {
    clientId?: number;
    permCode?: string;
    permName?: string;
    permType?: 'menu' | 'api' | 'button' | 'data';
    parentId?: number | null;
    icon?: string;
    component?: string;
    path?: string;
    httpMethod?: string;
    /** 是否只能平台使用：1 是 0 否 */
    isPlatformOnly?: number;
    sort?: number;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Permission }>(
    `/api/sys-server/permission/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/permission — 删除权限（支持批量） */
export async function deletePermissions(
  body: {
    /** 要删除的权限 id 列表 */
    ids: number[];
    /** 是否级联删除下级权限 */
    cascade?: boolean;
    /** 是否解除这些权限与角色的关联关系 */
    unbindRoles?: boolean;
  },
  options?: { [key: string]: any },
) {
  return request<{
    success: boolean;
    data?: { requested: number; deleted: number; ids: number[] };
  }>('/api/sys-server/permission', {
    method: 'DELETE',
    data: body,
    ...(options || {}),
  });
}

/**
 * GET /api/sys-server/permission/export — 导出菜单 / 按钮 / 接口权限为 xlsx。
 *
 * 列与导入模板一致，所以导出的文件可以直接改完再导回来。
 * `clientId` 为空时导出全部 client 的权限。
 */
export async function exportPermissions(
  params?: { clientId?: number },
  options?: { [key: string]: any },
) {
  return downloadXlsx('/api/sys-server/permission/export', {
    params,
    ...(options || {}),
  });
}

/** GET /api/sys-server/permission/import-template — 下载导入模板 */
export async function downloadPermissionImportTemplate(
  options?: { [key: string]: any },
) {
  return downloadXlsx('/api/sys-server/permission/import-template', options);
}

/**
 * POST /api/sys-server/permission/import — 批量导入菜单 / 按钮 / 接口权限。
 * 前端不解析 Excel，整个 .xlsx 以 multipart 推给后端解析入库。
 */
export async function importPermissions(
  payload: { file: File; overwriteExisting: boolean },
  options?: { [key: string]: any },
) {
  return importExcel('/api/sys-server/permission/import', payload, options);
}
