import type BpmnFactory from 'bpmn-js/lib/features/modeling/BpmnFactory';
import type Modeling from 'bpmn-js/lib/features/modeling/Modeling';
import type { Moddle } from 'bpmn-js/lib/model/Types';
import type CommandStack from 'diagram-js/lib/command/CommandStack';
import type Canvas from 'diagram-js/lib/core/Canvas';
import type ElementRegistry from 'diagram-js/lib/core/ElementRegistry';
import type EventBus from 'diagram-js/lib/core/EventBus';

/**
 * 本页面用到的 bpmn-js 服务。
 * `Modeler<ServiceMap>` 的泛型决定了 `modeler.get('modeling')` 的返回类型。
 */
export type BpmnServiceMap = {
  canvas: Canvas;
  commandStack: CommandStack;
  elementRegistry: ElementRegistry;
  eventBus: EventBus;
  modeling: Modeling;
  moddle: Moddle;
  bpmnFactory: BpmnFactory;
};
