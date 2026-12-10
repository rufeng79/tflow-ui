import { describe, expect, it } from 'vitest';
import { buildConditionFields } from './conditionFields';

const formSchema = (properties: Record<string, unknown>) =>
  JSON.stringify({ schema: { type: 'object', properties } });

const form = (
  id: number,
  formKey: string,
  name: string,
  properties: Record<string, unknown>,
): Form.FormItem =>
  ({ id, formKey, name, formSchema: formSchema(properties) }) as Form.FormItem;

const createContext = () => {
  const task = {
    id: 'Activity_1',
    type: 'bpmn:UserTask',
    businessObject: {
      name: '部门主管',
      get: (key: string) =>
        key === 'flowable:formKey' ? 'expense' : undefined,
    },
    incoming: [],
  };
  const gateway = {
    id: 'Gateway_1',
    type: 'bpmn:ExclusiveGateway',
    businessObject: {},
    incoming: [{ source: task }],
  };
  const flow = {
    id: 'Flow_1',
    type: 'bpmn:SequenceFlow',
    businessObject: {},
    source: gateway,
  };
  const modeler = {
    get: (name: string) =>
      name === 'elementRegistry'
        ? { filter: (fn: any) => [task].filter(fn) }
        : {},
  };
  return { modeler, flow };
};

describe('buildConditionFields', () => {
  it('系统字段、发起表单、审批表单、前序节点审核结果都可选', () => {
    const { modeler, flow } = createContext();
    const fields = buildConditionFields({
      modeler: modeler as any,
      element: flow as any,
      initialFormId: 1,
      forms: [
        form(1, 'start', '发起申请', {
          amount: { type: 'number', title: '申请金额' },
        }),
        form(2, 'expense', '审批单', {
          dept: {
            type: 'string',
            title: '申请人部门',
            enum: [
              { label: '财务部', value: '财务部' },
              { label: 'HR部', value: 'HR部' },
            ],
          },
        }),
      ],
    });

    expect(fields.find((item) => item.key === 'system:applyUserId')).toEqual({
      key: 'system:applyUserId',
      source: 'system',
      label: '申请人',
      variable: 'applyUserId',
      valueType: 'user',
      groupKey: 'system',
      groupLabel: '系统字段',
    });
    expect(
      fields.find((item) => item.variable === 'start_amount'),
    ).toBeTruthy();
    expect(
      fields.find((item) => item.variable === 'Activity_1_dept'),
    ).toMatchObject({
      valueType: 'string',
      options: [
        { label: '财务部', value: '财务部' },
        { label: 'HR部', value: 'HR部' },
      ],
    });
    expect(
      fields.find((item) => item.variable === 'Activity_1_action'),
    ).toMatchObject({
      source: 'approval',
      // 审核结果字段只用节点名，选项来自节点配置的审核按钮；没配就只有通过
      label: '部门主管',
      options: [{ label: '通过', value: 'pass' }],
    });
  });

  it('审核结果取前序节点配置的审核按钮值', () => {
    const { flow } = createContext();
    const task = {
      id: 'Activity_1',
      type: 'bpmn:UserTask',
      businessObject: {
        name: '直接主管',
        get: () => undefined,
        extensionElements: {
          values: [
            {
              $type: 'flowable:Operation',
              // 模拟 flowable:Operation 的 get('code') / get('name')
              get: (key: string) =>
                ({ code: 'zhuguan', name: '主管审批', buttonType: 'default' })[
                  key
                ],
            },
          ],
        },
      },
      incoming: [],
    };
    const gateway = {
      id: 'Gateway_1',
      type: 'bpmn:ExclusiveGateway',
      businessObject: {},
      incoming: [{ source: task }],
    };
    const withGateway = { ...flow, source: gateway };

    const fields = buildConditionFields({
      modeler: {
        get: (name: string) =>
          name === 'elementRegistry'
            ? { filter: (fn: any) => [task].filter(fn) }
            : {},
      } as any,
      element: withGateway as any,
      forms: [],
    });
    expect(
      fields.find((item) => item.variable === 'Activity_1_action'),
    ).toMatchObject({
      label: '直接主管',
      options: [{ label: '主管审批', value: 'zhuguan' }],
    });
  });

  it('扩展元素形式绑定的表单也能生成字段（直接主管节点）', () => {
    const task = {
      id: 'Activity_1',
      type: 'bpmn:UserTask',
      businessObject: {
        name: '直接主管',
        get: () => undefined,
        extensionElements: {
          values: [{ $type: 'flowable:FormKey', value: 'zhuguan' }],
        },
      },
      incoming: [],
    };
    const gateway = {
      id: 'Gateway_1',
      type: 'bpmn:ExclusiveGateway',
      businessObject: {},
      incoming: [{ source: task }],
    };
    const flow = {
      id: 'Flow_1',
      type: 'bpmn:SequenceFlow',
      businessObject: {},
      source: gateway,
    };
    const modeler = {
      get: (name: string) =>
        name === 'elementRegistry'
          ? { filter: (fn: any) => [task].filter(fn) }
          : {},
    };

    const fields = buildConditionFields({
      modeler: modeler as any,
      element: flow as any,
      forms: [
        form(3, 'zhuguan', '主管表单', {
          opinion: { type: 'string', title: '主管意见' },
        }),
      ],
    });
    expect(
      fields.find((item) => item.variable === 'Activity_1_opinion'),
    ).toBeTruthy();
  });

  it('没绑定到节点的审批表单不出现，避免生成无效变量', () => {
    const { modeler, flow } = createContext();
    const fields = buildConditionFields({
      modeler: modeler as any,
      element: flow as any,
      forms: [form(9, 'unused', '未使用表单', { foo: { title: '无关字段' } })],
    });
    expect(fields.some((item) => item.variable === 'foo')).toBe(false);
  });

  it('表单只列初始表单与前序节点表单，字段按两级下拉分组', () => {
    const { flow } = createContext();
    const laterTask = {
      id: 'Activity_2',
      type: 'bpmn:UserTask',
      businessObject: { name: '后续节点', get: () => 'later' },
      incoming: [{ source: flow }],
    };
    const fields = buildConditionFields({
      modeler: {
        get: (name: string) =>
          name === 'elementRegistry'
            ? { filter: (fn: any) => [laterTask].filter(fn) }
            : {},
      } as any,
      element: flow as any,
      initialFormId: 1,
      forms: [
        form(1, 'start', '发起申请', {
          amount: { type: 'number', title: '金额' },
        }),
        form(2, 'later', '后续表单', {
          foo: { type: 'string', title: '后字段' },
        }),
      ],
    });

    // 后续节点的表单不能出现在当前连线的前序可选范围
    expect(fields.some((item) => item.variable === 'Activity_2_foo')).toBe(
      false,
    );
    const amount = fields.find((item) => item.variable === 'start_amount');
    expect(amount).toMatchObject({
      groupKey: 'form:start',
      groupLabel: '发起申请（初始表单）',
      label: '金额',
    });
    expect(fields.find((item) => item.source === 'approval')).toMatchObject({
      groupKey: 'approval',
      groupLabel: '审核结果',
    });
  });

  it('只支持 string / number 表单字段，user 字段保留', () => {
    const { modeler, flow } = createContext();
    const fields = buildConditionFields({
      modeler: modeler as any,
      element: flow as any,
      initialFormId: 1,
      forms: [
        form(1, 'start', '发起申请', {
          amount: { type: 'number', title: '金额' },
          memo: { type: 'string', title: '备注' },
          flag: { type: 'boolean', title: '是否' },
          when: { type: 'string', format: 'date', title: '日期' },
          owner: {
            type: 'string',
            title: '负责人',
            'x-component': 'UserSelect',
          },
        }),
      ],
    });
    expect(
      fields
        .filter((item) => item.source === 'form')
        .map((item) => item.variable),
    ).toEqual(['start_amount', 'start_memo', 'start_owner']);
    expect(
      fields.find((item) => item.variable === 'start_owner')?.valueType,
    ).toBe('user');
  });
});
