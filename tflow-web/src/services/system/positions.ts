// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';
import { downloadXlsx, importExcel } from './importExport';

type ListParams = {
  page?: number;
  size?: number;
  posName?: string;
  posCode?: string;
};

type ListResponse = {
  success: boolean;
  data: {
    list: Sys.Position[];
    page: number;
    size: number;
    total: number;
  };
};

/** GET /api/sys-server/positions — 列表（分页 + 过滤） */
export async function listPositions(
  params: ListParams,
  options?: { [key: string]: any },
): Promise<ListResponse> {
  return request('/api/sys-server/positions', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** GET /api/sys-server/positions/all — 全量职务（用于下拉选择） */
export async function listAllPositions(options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Sys.Position[] }>(
    '/api/sys-server/positions/all',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/**
 * GET /api/sys-server/positions/levels — 所有职务等级
 *
 * 后端按 posLevel 分组、名称取同级最大值，按等级升序返回；
 * 设计器「候选职级」的下拉用它。
 */
export async function listPositionLevels(options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Sys.PositionLevel[] }>(
    '/api/sys-server/positions/levels',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/position — 新建职务 */
export async function createPosition(
  body: {
    posName: string;
    posCode: string;
    /** 职务等级，数字越小等级越高；不传后端按 100 处理 */
    posLevel?: number;
    /** 职务等级名称，同一等级共用 */
    posLevelName?: string;
    description?: string;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Position }>(
    '/api/sys-server/position',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** PUT /api/sys-server/position/:id — 更新职务 */
export async function updatePosition(
  id: number,
  body: {
    posName?: string;
    posCode?: string;
    /** 职务等级，数字越小等级越高；不传保持原值 */
    posLevel?: number;
    /** 职务等级名称；不传保持原值 */
    posLevelName?: string;
    description?: string;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Position }>(
    `/api/sys-server/position/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/position/:id — 删除职务 */
export async function deletePosition(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.Position }>(
    `/api/sys-server/position/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

/** GET /api/sys-server/position/export — 导出职务为 xlsx（列与导入模板一致） */
export async function exportPositions(options?: { [key: string]: any }) {
  return downloadXlsx('/api/sys-server/position/export', options);
}

/** GET /api/sys-server/position/import-template — 下载导入模板 */
export async function downloadPositionImportTemplate(
  options?: { [key: string]: any },
) {
  return downloadXlsx('/api/sys-server/position/import-template', options);
}

/**
 * POST /api/sys-server/position/import — 批量导入职务。
 * 前端不解析 Excel，整个 .xlsx 以 multipart 推给后端解析入库。
 */
export async function importPositions(
  payload: { file: File; overwriteExisting: boolean },
  options?: { [key: string]: any },
) {
  return importExcel('/api/sys-server/position/import', payload, options);
}
