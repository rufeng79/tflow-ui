import type { Element } from 'bpmn-js/lib/model/Types';

/** 扩展元素：<flowable:conditionConfig json="..." /> */
export const CONDITION_CONFIG_TYPE = 'flowable:ConditionConfig';

/** 读取上次可视化配置保存的 JSON（没有配置返回 undefined） */
export const readConditionConfigJson = (
  element: Element | null,
): string | undefined => {
  const values: any[] =
    (element?.businessObject as any)?.extensionElements?.values ?? [];
  const raw = values.find(
    (item) => item?.$type === CONDITION_CONFIG_TYPE,
  )?.json;
  return typeof raw === 'string' && raw ? raw : undefined;
};

/**
 * 重建 extensionElements：只替换 ConditionConfig，其余扩展原样保留。
 * json 为空表示删掉这个扩展元素。
 */
export const buildConditionConfigExtension = (
  bpmnFactory: any,
  businessObject: any,
  json?: string,
) => {
  const kept: any[] = (businessObject?.extensionElements?.values ?? []).filter(
    (item: any) => item?.$type !== CONDITION_CONFIG_TYPE,
  );
  if (json) {
    kept.push(bpmnFactory.create(CONDITION_CONFIG_TYPE, { json }));
  }
  return kept.length
    ? bpmnFactory.create('bpmn:ExtensionElements', { values: kept })
    : undefined;
};
