import { describe, expect, it } from 'vitest';
import {
  applyDefaultFlow,
  canBeDefaultFlow,
  isDefaultFlow,
} from './defaultFlow';

type Props = Record<string, any>;
/** 极简 businessObject：属性直接挂在对象上，另带一个 get() 读取器 */
type FakeBusinessObject = Props & { get: (key: string) => any };

const createBusinessObject = (props: Props = {}): FakeBusinessObject => ({
  ...props,
  get: (key: string): any => props[key],
});

/** 一条连线 + 它的源节点（网关） */
const createFlow = (
  gatewayType = 'bpmn:ExclusiveGateway',
  gatewayProps: Props = {},
  flowProps: Props = {},
) => {
  const gateway = {
    id: 'Gateway_1',
    type: gatewayType,
    businessObject: createBusinessObject(gatewayProps),
  };
  const flow = {
    id: 'Flow_1',
    type: 'bpmn:SequenceFlow',
    businessObject: createBusinessObject(flowProps),
    source: gateway,
  };
  return { gateway, flow };
};

/** 假 modeling：记录 updateProperties 调用，并像 bpmn-js 一样落到 businessObject 上 */
const createModeling = () => {
  const updates: { element: any; properties: any }[] = [];
  return {
    updates,
    modeling: {
      updateProperties: (element: any, properties: any) => {
        updates.push({ element, properties });
        for (const [key, value] of Object.entries(properties)) {
          // undefined = 删掉该属性（bpmn-js 里就是不写这个属性）
          if (value === undefined) delete element.businessObject[key];
          else element.businessObject[key] = value;
        }
      },
    },
  };
};

describe('canBeDefaultFlow', () => {
  it('排他网关发出的连线可以配默认分支', () => {
    const { flow } = createFlow();
    expect(canBeDefaultFlow(flow as any)).toBe(true);
  });

  it('包容网关发出的连线也可以', () => {
    const { flow } = createFlow('bpmn:InclusiveGateway');
    expect(canBeDefaultFlow(flow as any)).toBe(true);
  });

  it('并行网关 / 普通节点发出的连线不行', () => {
    expect(
      canBeDefaultFlow(createFlow('bpmn:ParallelGateway').flow as any),
    ).toBe(false);
    expect(canBeDefaultFlow(createFlow('bpmn:UserTask').flow as any)).toBe(
      false,
    );
  });

  it('不是连线就不行', () => {
    const { gateway } = createFlow();
    expect(canBeDefaultFlow(gateway as any)).toBe(false);
  });
});

describe('isDefaultFlow', () => {
  it('网关的 default 指向这条连线时为 true', () => {
    const { gateway, flow } = createFlow();
    gateway.businessObject.default = flow.businessObject;
    expect(isDefaultFlow(flow as any)).toBe(true);
  });

  it('网关的 default 指向别的连线时为 false', () => {
    const { gateway, flow } = createFlow();
    gateway.businessObject.default = createBusinessObject();
    expect(isDefaultFlow(flow as any)).toBe(false);
  });

  it('还没配过默认分支时为 false', () => {
    const { flow } = createFlow();
    expect(isDefaultFlow(flow as any)).toBe(false);
  });
});

describe('applyDefaultFlow', () => {
  it('勾选：把网关的 default 指向这条连线', () => {
    const { gateway, flow } = createFlow();
    const { modeling, updates } = createModeling();

    expect(applyDefaultFlow(modeling, flow as any, true)).toBe(true);
    expect(updates).toHaveLength(1);
    expect(updates[0].element).toBe(gateway);
    expect(updates[0].properties.default).toBe(flow.businessObject);
  });

  it('勾选：顺带清掉这条连线上的条件表达式', () => {
    const { flow } = createFlow(
      'bpmn:ExclusiveGateway',
      {},
      { conditionExpression: { body: 'start_days < 5' } },
    );
    const { modeling, updates } = createModeling();

    applyDefaultFlow(modeling, flow as any, true);
    const conditionUpdate = updates.find((item) => item.element === flow);
    expect(conditionUpdate?.properties.conditionExpression).toBeUndefined();
  });

  it('勾选：本来没有表达式时不多写一次属性', () => {
    const { flow } = createFlow();
    const { modeling, updates } = createModeling();

    applyDefaultFlow(modeling, flow as any, true);
    expect(updates.some((item) => item.element === flow)).toBe(false);
  });

  it('勾选另一个分支时，网关的 default 被顶掉（只有一个生效）', () => {
    const { gateway, flow } = createFlow();
    const other = {
      id: 'Flow_2',
      type: 'bpmn:SequenceFlow',
      businessObject: createBusinessObject(),
      source: gateway,
    };
    // 先勾 flow 再勾 other
    gateway.businessObject.default = flow.businessObject;

    const { modeling } = createModeling();
    applyDefaultFlow(modeling, other as any, true);
    expect(gateway.businessObject.default).toBe(other.businessObject);
    expect(isDefaultFlow(flow as any)).toBe(false);
  });

  it('取消：网关的 default 指着这条连线时清空', () => {
    const { gateway, flow } = createFlow();
    gateway.businessObject.default = flow.businessObject;
    const { modeling, updates } = createModeling();

    expect(applyDefaultFlow(modeling, flow as any, false)).toBe(true);
    expect(updates[0].element).toBe(gateway);
    expect(updates[0].properties.default).toBeUndefined();
  });

  it('取消：默认分支已经是别的连线时不动它', () => {
    const { gateway, flow } = createFlow();
    const other = createBusinessObject();
    gateway.businessObject.default = other;
    const { modeling, updates } = createModeling();

    expect(applyDefaultFlow(modeling, flow as any, false)).toBe(false);
    expect(updates).toHaveLength(0);
    expect(gateway.businessObject.default).toBe(other);
  });

  it('非网关发出的连线什么都不做', () => {
    const { flow } = createFlow('bpmn:ParallelGateway');
    const { modeling, updates } = createModeling();

    expect(applyDefaultFlow(modeling, flow as any, true)).toBe(false);
    expect(updates).toHaveLength(0);
  });
});
