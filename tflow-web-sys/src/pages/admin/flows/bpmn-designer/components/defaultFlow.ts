import type { Element } from 'bpmn-js/lib/model/Types';

/**
 * 支持「默认分支」的网关：排他网关 / 包容网关。
 *
 * BPMN 里默认分支不是一个独立的属性，而是记在网关的 `default` 上
 * （`<exclusiveGateway default="Flow_xxx" />` 指向那条连线）。
 * 一个网关只有这一个位置，所以「只能有一个默认分支」是天然的：
 * 勾了新分支，旧分支自动落选，不需要额外清理。
 */
export const DEFAULT_FLOW_GATEWAY_TYPES = [
  'bpmn:ExclusiveGateway',
  'bpmn:InclusiveGateway',
];

/** 连线（SequenceFlow）的源节点 */
export const getFlowSource = (element: Element): Element | undefined =>
  (element as any).source as Element | undefined;

/** 这条连线能不能配「默认分支」：只有网关发出的连线可以 */
export const canBeDefaultFlow = (element: Element): boolean => {
  if (element.type !== 'bpmn:SequenceFlow') return false;
  const source = getFlowSource(element);
  return !!source && DEFAULT_FLOW_GATEWAY_TYPES.includes(source.type);
};

/** 这条连线当前是不是所在网关的默认分支 */
export const isDefaultFlow = (element: Element): boolean => {
  if (!canBeDefaultFlow(element)) return false;
  const source = getFlowSource(element);
  return (
    !!source?.businessObject &&
    source.businessObject.default === element.businessObject
  );
};

/** 只用到 modeling.updateProperties，抽出来便于单测 */
export type ModelingLike = {
  updateProperties: (element: any, properties: Record<string, unknown>) => void;
};

/**
 * 勾选 / 取消「默认分支」。
 *
 * - 勾选：把网关的 `default` 指向这条连线，并清掉连线上的条件表达式 ——
 *   默认分支不参与条件求值（其它分支都不满足时才走它），留着表达式只会误导人
 * - 取消：网关的 `default` 还指着这条连线时才清；已经被别的分支顶掉时什么都不做，
 *   避免把别人的默认分支误删
 *
 * @returns 是否真的改动了 XML
 */
export const applyDefaultFlow = (
  modeling: ModelingLike,
  element: Element,
  checked: boolean,
): boolean => {
  const source = getFlowSource(element);
  if (!source || !canBeDefaultFlow(element)) return false;
  const gateway = source.businessObject;

  if (!checked) {
    if (!gateway || gateway.default !== element.businessObject) return false;
    modeling.updateProperties(source, { default: undefined });
    return true;
  }

  modeling.updateProperties(source, { default: element.businessObject });
  if (element.businessObject?.conditionExpression) {
    modeling.updateProperties(element, { conditionExpression: undefined });
  }
  return true;
};
