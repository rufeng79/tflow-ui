import { describe, expect, it } from 'vitest';
import {
  canHaveFlowCondition,
  stripInvalidFlowConditions,
} from './flowConditions';

type Props = Record<string, any>;
type FakeBusinessObject = Props & { get: (key: string) => any };

const createBusinessObject = (props: Props = {}): FakeBusinessObject => ({
  ...props,
  get: (key: string): any => props[key],
});

const createFlow = (gatewayType: string, flowProps: Props = {}) => {
  const gateway = {
    type: gatewayType,
    businessObject: createBusinessObject(),
  };
  const flow = {
    type: 'bpmn:SequenceFlow',
    businessObject: createBusinessObject(flowProps),
    source: gateway,
  };
  return flow;
};

const createModeler = (elements: any[]) => {
  const updates: { element: any; properties: any }[] = [];
  const modeling = {
    updateProperties: (element: any, properties: any) => {
      updates.push({ element, properties });
      for (const [key, value] of Object.entries(properties)) {
        if (value === undefined) delete element.businessObject[key];
        else element.businessObject[key] = value;
      }
    },
  };
  return {
    updates,
    modeler: {
      get: (name: string) =>
        name === 'modeling'
          ? modeling
          : { filter: (fn: (element: any) => boolean) => elements.filter(fn) },
    },
  };
};

describe('canHaveFlowCondition', () => {
  it('只有排他网关发出的连线可以配条件', () => {
    expect(
      canHaveFlowCondition(createFlow('bpmn:ExclusiveGateway') as any),
    ).toBe(true);
    expect(
      canHaveFlowCondition(createFlow('bpmn:ParallelGateway') as any),
    ).toBe(false);
    expect(canHaveFlowCondition(createFlow('bpmn:UserTask') as any)).toBe(
      false,
    );
  });

  it('非连线节点不参与判断', () => {
    expect(canHaveFlowCondition({ type: 'bpmn:ExclusiveGateway' } as any)).toBe(
      false,
    );
  });
});

describe('stripInvalidFlowConditions', () => {
  const condition = { body: 'days > 3' };

  it('清掉并行网关连线上的条件，保留排他网关连线上的条件', () => {
    const exclusive = createFlow('bpmn:ExclusiveGateway', {
      conditionExpression: condition,
    });
    const parallel = createFlow('bpmn:ParallelGateway', {
      conditionExpression: condition,
    });
    const { modeler, updates } = createModeler([exclusive, parallel]);

    expect(stripInvalidFlowConditions(modeler as any)).toBe(1);
    expect(updates).toHaveLength(1);
    expect(updates[0].element).toBe(parallel);
    expect(updates[0].properties.conditionExpression).toBeUndefined();
    expect(exclusive.businessObject.conditionExpression).toBe(condition);
  });

  it('没有条件时不写多余的属性', () => {
    const parallel = createFlow('bpmn:ParallelGateway');
    const { modeler, updates } = createModeler([parallel]);

    expect(stripInvalidFlowConditions(modeler as any)).toBe(0);
    expect(updates).toHaveLength(0);
  });
});
