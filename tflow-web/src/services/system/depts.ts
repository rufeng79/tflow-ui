// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';
import { downloadXlsx, importExcel } from './importExport';

/** GET /api/sys-server/depts — 部门树（不分页） */
export async function listDeptTree(options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Sys.DeptNode[] }>(
    '/api/sys-server/depts',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/dept — 新建部门 */
export async function createDept(
  body: {
    parentId?: number;
    deptName: string;
    deptCode: string;
    shortName?: string;
    deptType?: 'company' | 'subsidiary' | 'dept';
    phone?: string;
    fax?: string;
    address?: string;
    remark?: string;
    sort?: number;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Dept }>('/api/sys-server/dept', {
    method: 'POST',
    data: body,
    ...(options || {}),
  });
}

/** PUT /api/sys-server/dept/:id — 更新部门 */
export async function updateDept(
  id: number,
  body: {
    parentId?: number;
    deptName?: string;
    deptCode?: string;
    shortName?: string;
    deptType?: 'company' | 'subsidiary' | 'dept';
    phone?: string;
    fax?: string;
    address?: string;
    remark?: string;
    sort?: number;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Dept }>(
    `/api/sys-server/dept/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/dept/:id — 删除部门 */
export async function deleteDept(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Dept }>(
    `/api/sys-server/dept/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

/**
 * GET /api/sys-server/dept/export — 导出部门树为 xlsx。
 *
 * 导出的列与导入模板一致（`上级部门编码 | 部门名称 | 部门编码 | …`），
 * 所以导出的文件可以直接改完再导回来。
 */
export async function exportDepts(options?: { [key: string]: any }) {
  return downloadXlsx('/api/sys-server/dept/export', options);
}

/** GET /api/sys-server/dept/import-template — 下载导入模板 */
export async function downloadDeptImportTemplate(
  options?: { [key: string]: any },
) {
  return downloadXlsx('/api/sys-server/dept/import-template', options);
}

/**
 * POST /api/sys-server/dept/import — 批量导入部门。
 *
 * 前端不解析 Excel：把整个 .xlsx 放进 FormData 以 multipart 上传到后端，
 * 由后端解析、校验、入库，返回 `{ imported, skipped, overwritten, failed }`。
 */
export async function importDepts(
  payload: { file: File; overwriteExisting: boolean },
  options?: { [key: string]: any },
) {
  return importExcel('/api/sys-server/dept/import', payload, options);
}
