import type { PaletteEntries } from 'bpmn-js/lib/features/palette/PaletteProvider';
import PaletteProvider from 'bpmn-js/lib/features/palette/PaletteProvider';
import { assign, omit } from 'min-dash';

// bpmn-js 的 PaletteProvider 是函数式实现，没有实例字段的类型声明
export default class CustomPaletteProvider extends (PaletteProvider as any) {
  getPaletteEntries(): PaletteEntries {
    let entries = super.getPaletteEntries();

    const { _create: create, _elementFactory: elementFactory } = this;

    const createUserTask = (event: any) => {
      const shape = elementFactory.createShape({ type: 'bpmn:UserTask' });
      create.start(event, shape);
    };

    const createServiceTask = (event: any) => {
      const shape = elementFactory.createShape({ type: 'bpmn:ServiceTask' });
      create.start(event, shape);
    };

    const createParallelGateway = (event: any) => {
      const shape = elementFactory.createShape({
        type: 'bpmn:ParallelGateway',
      });
      create.start(event, shape);
    };

    console.log('entries', entries);

    assign(entries, {
      'create.user-task': {
        group: 'activity',
        className: 'bpmn-icon-user-task',
        title: '用户任务(UserTask)',
        action: {
          dragstart: createUserTask,
          click: createUserTask,
        },
      },
      'create.service-task': {
        group: 'activity',
        className: 'bpmn-icon-service-task',
        title: '服务任务(ServiceTask)',
        action: {
          dragstart: createServiceTask,
          click: createServiceTask,
        },
      },
      'create.parallel-gateway': {
        group: 'gateway',
        className: 'bpmn-icon-gateway-parallel',
        title: 'Create parallel gateway',
        action: {
          dragstart: createParallelGateway,
          click: createParallelGateway,
        },
      },
    });

    entries = omit(entries, [
      'create.data-object',
      'create.data-store',
      'create.group',
      'create.intermediate-event',
      'create.participant-expanded',
      'create.subprocess-expanded',
      'create.task',
    ]);

    return entries;
  }
}

CustomPaletteProvider.$inject = [
  'palette',
  'create',
  'elementFactory',
  'spaceTool',
  'lassoTool',
  'handTool',
  'globalConnect',
  'translate',
];
