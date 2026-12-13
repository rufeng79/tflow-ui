import { request } from './request';

/**
 * 数据字典
 *
 * GET /api/sys-server/dict/options/{dictCode} —— 只返回启用项，
 * 结构是 [{ label, value }]，value 是业务表里实际存的值。
 */
export interface DictOption {
  label: string;
  value: string;
}

/** 流程分类字典：待办列表筛选用 */
export const FLOW_CATEGORY_DICT = 'flow_category';

export function listDictOptions(dictCode: string): Promise<DictOption[]> {
  return request<DictOption[]>({
    url: `/api/sys-server/dict/options/${dictCode}`,
  });
}
