import type Modeler from 'bpmn-js/lib/Modeler';
import type { Element } from 'bpmn-js/lib/model/Types';
import type { BpmnServiceMap } from '../types';
import { getFlowSource } from './defaultFlow';

/** 按当前设计器口径：只有排他网关发出的连线才允许配流转条件 */
const CONDITION_GATEWAY_TYPE = 'bpmn:ExclusiveGateway';

/** 这条连线的来源是否允许配置流转条件 */
export const canHaveFlowCondition = (element: Element): boolean => {
  if (element.type !== 'bpmn:SequenceFlow') return false;
  return getFlowSource(element)?.type === CONDITION_GATEWAY_TYPE;
};

/**
 * 洗掉非法流转条件。
 *
 * 并行网关等发出的连线不能有 conditionExpression，但老 XML 里可能残留；
 * 打开草稿 / 导入文件时清一遍，保存出去的图才不会带着引擎不认的条件。
 *
 * @returns 被清理的连线数
 */
export const stripInvalidFlowConditions = (
  modeler: Modeler<BpmnServiceMap>,
): number => {
  const modeling = modeler.get('modeling');

  return modeler
    .get('elementRegistry')
    .filter((element) => element.type === 'bpmn:SequenceFlow')
    .reduce((count, element) => {
      if (canHaveFlowCondition(element as Element)) return count;
      if (!element.businessObject?.get?.('conditionExpression')) return count;

      modeling.updateProperties(element as Element, {
        conditionExpression: undefined,
      });
      return count + 1;
    }, 0);
};
