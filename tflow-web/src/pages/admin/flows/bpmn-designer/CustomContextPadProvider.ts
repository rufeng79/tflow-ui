import ContextPadProvider from 'bpmn-js/lib/features/context-pad/ContextPadProvider';
import { isEventSubProcess } from 'bpmn-js/lib/util/DiUtil';
import { is } from 'bpmn-js/lib/util/ModelUtil';
import { assign, forEach, omit } from 'min-dash';

// bpmn-js 的 ContextPadProvider 是函数式实现，没有实例字段的类型声明
export default class CustomContextPadProvider extends (ContextPadProvider as any) {
  getContextPadEntries(element: any) {
    var elementFactory = this._elementFactory,
      create = this._create,
      autoPlace = this._autoPlace,
      translate = this._translate,
      appendPreview = this._appendPreview;

    var businessObject = element.businessObject;

    function appendAction(
      type: string,
      className: string,
      title: string,
      options?: any,
    ) {
      const appendStart = (event: any, element: any) => {
        var shape = elementFactory.createShape(assign({ type: type }, options));

        create.start(event, shape, {
          source: element,
        });
      };

      var append = autoPlace
        ? (_: any, element: any) => {
            var shape = elementFactory.createShape(
              assign({ type: type }, options),
            );

            autoPlace.append(element, shape);
          }
        : appendStart;

      var previewAppend = autoPlace
        ? (_: any, element: any) => {
            // mouseover
            appendPreview.create(element, type, options);

            return () => {
              // mouseout
              appendPreview.cleanUp();
            };
          }
        : null;

      return {
        group: 'model',
        className: className,
        title: title,
        action: {
          dragstart: appendStart,
          click: append,
          hover: previewAppend,
        },
      };
    }

    let actions = super.getContextPadEntries(element);

    if (
      !is(businessObject, 'bpmn:EndEvent') &&
      !is(businessObject, 'bpmn:SequenceFlow') &&
      !businessObject.isForCompensation &&
      !isEventType(
        businessObject,
        'bpmn:IntermediateThrowEvent',
        'bpmn:LinkEventDefinition',
      ) &&
      !isEventSubProcess(businessObject)
    ) {
      assign(actions, {
        'append.append-user-task': appendAction(
          'bpmn:UserTask',
          'bpmn-icon-user-task',
          translate('Append User task'),
        ),
        'append.append-service-task': appendAction(
          'bpmn:ServiceTask',
          'bpmn-icon-service-task',
          translate('Append Service task'),
        ),
        'append.append-parallel-gateway': appendAction(
          'bpmn:ParallelGateway',
          'bpmn-icon-gateway-parallel',
          translate('Append Parallel Gateway'),
        ),
      });
    }

    console.log(actions);

    actions = omit(actions, [
      'append.append-task',
      'append.intermediate-event',
    ]);

    return actions;
  }
}

CustomContextPadProvider.$inject = [
  'config.contextPad',
  'injector',
  'eventBus',
  'contextPad',
  'modeling',
  'elementFactory',
  'connect',
  'create',
  'popupMenu',
  'canvas',
  'rules',
  'translate',
  'appendPreview',
];

const isEventType = (
  businessObject: any,
  type: string,
  eventDefinitionType: string,
) => {
  var isType = businessObject.$instanceOf(type);
  var isDefinition = false;

  var definitions = businessObject.eventDefinitions || [];
  forEach(definitions, (def: any) => {
    if (def.$type === eventDefinitionType) {
      isDefinition = true;
    }
  });

  return isType && isDefinition;
};
