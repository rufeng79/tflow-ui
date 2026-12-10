import type Modeler from 'bpmn-js/lib/Modeler';
import type { Element } from 'bpmn-js/lib/model/Types';
import type { BpmnServiceMap } from './types';

/**
 * 流程编码 → 合法的 BPMN id（XML NCName）。
 *
 * BPMN 的 id 不能以数字、连字符或点开头，其余非法字符换成下划线。
 * 流程编码一般本身就是合法 id，这里只做兜底。
 */
export const toBpmnId = (raw?: string): string | undefined => {
  const value = (raw ?? '').trim();
  if (!value) return undefined;

  const cleaned = value.replace(/[^\p{L}\p{N}_.-]/gu, '_');
  if (!cleaned) return undefined;

  return /^[\p{N}.-]/u.test(cleaned) ? `_${cleaned}` : cleaned;
};

/**
 * 把画布里的流程（bpmn:Process）的 id / name 改成流程编码 / 流程名称。
 *
 * BPMN 里流程的 id 就是流程的 key、name 是流程名，
 * 与流程主记录的 flowKey / name 保持一致，部署到 Flowable 时不用再转换。
 */
export const applyProcessIdentity = (
  modeler: Modeler<BpmnServiceMap>,
  identity: { id?: string; name?: string },
) => {
  const elementRegistry = modeler.get('elementRegistry');
  const modeling = modeler.get('modeling');

  const process = elementRegistry.find(
    (element) => element.type === 'bpmn:Process',
  ) as Element | undefined;
  if (!process) return;

  const businessObject = process.businessObject;
  const properties: Record<string, string> = {};

  if (identity.id && identity.id !== businessObject.get('id')) {
    properties.id = identity.id;
  }
  if (identity.name && identity.name !== businessObject.get('name')) {
    properties.name = identity.name;
  }
  if (Object.keys(properties).length === 0) return;

  modeling.updateProperties(process, properties);
};
