// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/**
 * 导入 / 导出（Excel）的公共契约。
 *
 * 部门 / 职务 / 用户 / 菜单四个模块的导入接口遵循同一套约定：
 *   - 前端不解析 Excel，整个 .xlsx 以 multipart 推给后端；
 *   - 后端解析、校验、入库后返回统一的统计结果；
 *   - 导出文件与导入模板共用同一套列，导出文件改一改就能再导回来。
 */

/** 单行导入失败明细 */
export type ImportFailure = {
  /** Excel 行号（含表头，从 2 起） */
  row: number;
  /** 该行的业务编码（部门编码 / 职务编码 / 用户名 / 权限标识）；无值时为 `-` */
  code: string;
  /** 错误原因（多个错误以中文分号分隔） */
  reason: string;
};

/** 批量导入结果 */
export type ImportResult = {
  /** 新建的条数 */
  imported: number;
  /** 已存在且未勾选「覆盖」而跳过的条数 */
  skipped: number;
  /** 已存在且勾选了「覆盖」而被更新的条数 */
  overwritten: number;
  /** 行级错误明细 */
  failed: ImportFailure[];
};

/**
 * 下载后端生成的 xlsx（导出文件 / 导入模板）。
 * 返回 Blob，调用方负责落地为文件并触发浏览器下载。
 */
export async function downloadXlsx(
  url: string,
  options?: { [key: string]: any },
): Promise<Blob> {
  const res = await request<Blob>(url, {
    method: 'GET',
    responseType: 'blob',
    getResponse: true,
    ...(options || {}),
  });
  // request getResponse 模式下 res = { data, response }；取 Blob
  return (res as { data: Blob }).data;
}

/**
 * 把 .xlsx 整体推给后端解析入库。
 * 后端返回 `{ imported, skipped, overwritten, failed }`。
 */
export async function importExcel(
  url: string,
  payload: { file: File; overwriteExisting: boolean },
  options?: { [key: string]: any },
): Promise<{ success: boolean; data?: ImportResult }> {
  const form = new FormData();
  form.append('file', payload.file);
  form.append('overwriteExisting', String(payload.overwriteExisting));
  return request(url, {
    method: 'POST',
    data: form,
    // 传 FormData 时强制 'form'，让 axios 不要主动设置 Content-Type，
    // 由浏览器补上正确的 multipart boundary
    requestType: 'form',
    ...(options || {}),
  });
}
