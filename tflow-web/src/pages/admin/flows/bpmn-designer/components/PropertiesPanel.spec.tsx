import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PropertiesPanel from './PropertiesPanel';

vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage?: string }) =>
      defaultMessage ?? '',
  }),
}));

vi.mock('@/services/form/forms', () => ({
  listAllForms: () => Promise.resolve({ data: [] }),
}));

vi.mock('@/services/flow/flows', () => ({
  getFlowVersion: () => Promise.resolve({ data: {} }),
}));

vi.mock('./AssigneePicker', () => ({ default: () => null }));

// 只验证属性面板的写回链路，配置弹窗内部交互由 ConditionConfigModal.spec 覆盖
vi.mock('./ConditionConfigModal', () => ({
  default: ({ open, onOk }: any) =>
    open ? (
      <button
        type="button"
        onClick={() =>
          onOk({
            expression:
              // biome-ignore lint/suspicious/noTemplateCurlyInString: 设计器信封字面量
              '${\'{\\"expressionType\\":\\"sequenceFlowCondition\\",\\"params\\":{}}\'}',
            configJson: '{}',
          })
        }
      >
        应用配置
      </button>
    ) : null,
}));

describe('PropertiesPanel 流转条件写回', () => {
  it('配置弹窗确认后同时更新展示和 businessObject', async () => {
    const updateProperties = vi.fn();
    const businessObject = {
      $type: 'bpmn:SequenceFlow',
      get: () => undefined,
      extensionElements: undefined,
    };
    const element = {
      type: 'bpmn:SequenceFlow',
      id: 'Flow_1',
      businessObject,
      source: {
        type: 'bpmn:ExclusiveGateway',
        businessObject: { default: undefined },
      },
      incoming: [],
      outgoing: [],
    };
    let selectionHandler: (event: any) => void = () => undefined;
    const modeler = {
      get: (name: string) => {
        if (name === 'eventBus') {
          return {
            on: (_: string, handler: (event: any) => void) => {
              selectionHandler = handler;
            },
            off: vi.fn(),
          };
        }
        if (name === 'elementRegistry') return { filter: () => [] };
        if (name === 'modeling') return { updateProperties };
        if (name === 'bpmnFactory') {
          return {
            create: (type: string, props: Record<string, unknown>) => ({
              $type: type,
              ...props,
            }),
          };
        }
        return {};
      },
    };

    render(
      <PropertiesPanel modeler={modeler as any} flowId={1} versionId={1} />,
    );
    await act(async () => {
      selectionHandler({ newSelection: [element] });
    });

    expect(await screen.findByText('未配置')).toBeTruthy();
    fireEvent.click(
      await screen.findByRole('button', {
        name: (name) => name.replace(/\s/g, '') === '配置',
      }),
    );
    fireEvent.click(screen.getByText('应用配置'));

    expect(updateProperties).toHaveBeenCalledWith(
      element,
      expect.objectContaining({
        conditionExpression: expect.objectContaining({
          body: expect.stringContaining('sequenceFlowCondition'),
        }),
        extensionElements: expect.any(Object),
      }),
    );
    expect(await screen.findByText(/sequenceFlowCondition/)).toBeTruthy();
  });
});

describe('PropertiesPanel 服务任务写回', () => {
  it('选了服务后写回 JSON 信封，并清掉手写的实现类 / 表达式', async () => {
    const updateProperties = vi.fn();
    const businessObject = {
      $type: 'bpmn:ServiceTask',
      get: (prop: string) => (prop === 'name' ? '发送通知' : undefined),
      extensionElements: undefined,
    };
    const element = {
      type: 'bpmn:ServiceTask',
      id: 'Activity_1',
      businessObject,
    };
    let selectionHandler: (event: any) => void = () => undefined;
    const modeler = {
      get: (name: string) => {
        if (name === 'eventBus') {
          return {
            on: (_: string, handler: (event: any) => void) => {
              selectionHandler = handler;
            },
            off: vi.fn(),
          };
        }
        if (name === 'elementRegistry') return { filter: () => [] };
        if (name === 'modeling') return { updateProperties };
        if (name === 'bpmnFactory') {
          return {
            create: (type: string, props: Record<string, unknown>) => ({
              $type: type,
              ...props,
            }),
          };
        }
        return {};
      },
    };

    render(
      <PropertiesPanel modeler={modeler as any} flowId={1} versionId={1} />,
    );
    await act(async () => {
      selectionHandler({ newSelection: [element] });
    });

    // 展开服务配置，从服务列表里选一个
    fireEvent.click(await screen.findByText('服务配置'));
    fireEvent.mouseDown(await screen.findByRole('combobox'));
    fireEvent.click(await screen.findByTitle('Hello World'));

    expect(updateProperties).toHaveBeenCalledWith(
      element,
      expect.objectContaining({
        'flowable:delegateExpression': expect.stringContaining(
          'serviceTask:helloWorld',
        ),
        // 手填的两种实现方式不再支持，一起清掉
        'flowable:class': undefined,
        'flowable:expression': undefined,
      }),
    );
    // 下拉里显示已选中的服务
    expect((await screen.findAllByTitle('Hello World')).length).toBeGreaterThan(
      0,
    );
  });
});
