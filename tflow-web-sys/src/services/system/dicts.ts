// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

type ListDictTypeParams = {
  page?: number;
  size?: number;
  dictCode?: string;
  dictName?: string;
  status?: number;
};

type ListDictTypeResponse = {
  success: boolean;
  data: {
    list: Sys.DictType[];
    page: number;
    size: number;
    total: number;
  };
};

/** GET /api/sys-server/dict/types — 字典类型列表（分页 + 过滤） */
export async function listDictTypes(
  params: ListDictTypeParams,
  options?: { [key: string]: any },
): Promise<ListDictTypeResponse> {
  return request('/api/sys-server/dict/types', {
    method: 'GET',
    params: { ...params },
    ...(options || {}),
  });
}

/** POST /api/sys-server/dict/type — 新增字典类型 */
export async function createDictType(
  body: { dictCode: string; dictName: string; remark?: string; status?: number },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.DictType }>(
    '/api/sys-server/dict/type',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** PUT /api/sys-server/dict/type/:id — 修改字典类型（编码不可改） */
export async function updateDictType(
  id: number,
  body: { dictName?: string; remark?: string; status?: number },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.DictType }>(
    `/api/sys-server/dict/type/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/dict/type/:id — 删除字典类型（连同字典项） */
export async function deleteDictType(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.DictType }>(
    `/api/sys-server/dict/type/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

/** GET /api/sys-server/dict/items — 某个字典下的全部字典项 */
export async function listDictItems(
  dictCode: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.DictItem[] }>(
    '/api/sys-server/dict/items',
    {
      method: 'GET',
      params: { dictCode },
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/dict/item — 新增字典项 */
export async function createDictItem(
  body: {
    dictCode: string;
    itemLabel: string;
    itemValue: string;
    sort?: number;
    status?: number;
    remark?: string;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.DictItem }>(
    '/api/sys-server/dict/item',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** PUT /api/sys-server/dict/item/:id — 修改字典项 */
export async function updateDictItem(
  id: number,
  body: {
    itemLabel?: string;
    itemValue?: string;
    sort?: number;
    status?: number;
    remark?: string;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.DictItem }>(
    `/api/sys-server/dict/item/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/dict/item/:id — 删除字典项 */
export async function deleteDictItem(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.DictItem }>(
    `/api/sys-server/dict/item/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

/** GET /api/sys-server/dict/options/:dictCode — 业务下拉选项（只返回启用项） */
export async function listDictOptions(
  dictCode: string,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.DictOption[] }>(
    `/api/sys-server/dict/options/${encodeURIComponent(dictCode)}`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}
