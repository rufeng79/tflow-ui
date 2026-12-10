/**
 * 自定义调色板（Palette）—— 只保留业务需要的 5 种节点。
 *
 * bpmn-js 自带的调色板包含任务、子流程、事件等十几个条目，
 * 这里替换成业务节点集合；其它交互（连线、context pad 追加节点）仍走 bpmn-js 默认实现。
 */

export type PaletteNode = {
  /** i18n key 后缀，同时作为调色板条目 id 的一部分 */
  key: string;
  /** bpmn 元素类型 */
  type: string;
  /** bpmn-font 图标类名 */
  className: string;
  /** 调色板分组：event / gateway / activity */
  group: string;
  /** 缺省文案（未配置 i18n 时兜底） */
  defaultTitle: string;
};

export const PALETTE_NODES: PaletteNode[] = [
  {
    key: 'startEvent',
    type: 'bpmn:StartEvent',
    className: 'bpmn-icon-start-event-none',
    group: 'event',
    defaultTitle: '开始节点',
  },
  {
    key: 'endEvent',
    type: 'bpmn:EndEvent',
    className: 'bpmn-icon-end-event-none',
    group: 'event',
    defaultTitle: '结束节点',
  },
  {
    key: 'exclusiveGateway',
    type: 'bpmn:ExclusiveGateway',
    className: 'bpmn-icon-gateway-none',
    group: 'gateway',
    defaultTitle: '排他网关',
  },
  {
    key: 'userTask',
    type: 'bpmn:UserTask',
    className: 'bpmn-icon-user-task',
    group: 'activity',
    defaultTitle: '用户任务',
  },
  {
    key: 'serviceTask',
    type: 'bpmn:ServiceTask',
    className: 'bpmn-icon-service-task',
    group: 'activity',
    defaultTitle: 'Service Task',
  },
];

/** 调色板节点标题的 i18n id 前缀 */
export const PALETTE_MESSAGE_ID_PREFIX =
  'pages.admin.flows.bpmnDesigner.palette.';

/**
 * 生成调色板 provider（bpmn-js 的 additionalModules 覆盖 `paletteProvider`）。
 *
 * @param translate 节点标题翻译函数，入参是 PaletteNode.key
 */
export function createPaletteProvider(translate: (key: string) => string) {
  function CustomPalette(
    this: any,
    palette: any,
    create: any,
    elementFactory: any,
  ) {
    palette.registerProvider(this);

    this._create = create;
    this._elementFactory = elementFactory;
  }

  CustomPalette.$inject = ['palette', 'create', 'elementFactory'];

  CustomPalette.prototype.getPaletteEntries = function () {
    const create = this._create;
    const elementFactory = this._elementFactory;

    const entries: Record<string, any> = {};

    PALETTE_NODES.forEach((node) => {
      const createNode = (event: any) => {
        const shape = elementFactory.createShape({ type: node.type });
        create.start(event, shape);
      };

      entries[`create.${node.key}`] = {
        group: node.group,
        className: node.className,
        title: translate(node.key),
        action: {
          dragstart: createNode,
          click: createNode,
        },
      };
    });

    return entries;
  };

  return CustomPalette;
}
