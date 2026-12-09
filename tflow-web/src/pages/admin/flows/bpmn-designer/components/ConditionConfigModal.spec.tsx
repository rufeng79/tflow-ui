import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ConditionConfigModal from './ConditionConfigModal';

vi.mock('./ConditionUserValueModal', () => ({
  default: ({
    open,
    onOk,
  }: {
    open: boolean;
    onOk: (payload: { value: string; valueLabel: string }) => void;
  }) =>
    open ? (
      <div>
        <button
          type="button"
          onClick={() => onOk({ value: '38', valueLabel: '财务部' })}
        >
          mock-pick-dept
        </button>
      </div>
    ) : null,
}));

vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage?: string }) =>
      defaultMessage ?? '',
  }),
}));

describe('ConditionConfigModal', () => {
  it('逻辑切换使用 Segmented，并可展开查看实时条件配置 JSON', () => {
    render(
      <ConditionConfigModal
        open
        existingExpression=""
        fields={[
          {
            key: 'applyUserId',
            source: 'system',
            label: '申请人',
            variable: 'applyUserId',
            valueType: 'user',
          },
        ]}
        onCancel={vi.fn()}
        onOk={vi.fn()}
      />,
    );

    expect(screen.getByText('全部条件')).toBeTruthy();
    fireEvent.click(screen.getByText('任一条件'));

    fireEvent.click(screen.getByText('条件配置 JSON'));
    expect(screen.getByText(/"logic": "any"/)).toBeTruthy();
  });

  it('复制使用紧凑 JSON，确认时只生成字符串字面量表达式', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const onOk = vi.fn();
    const fields = [
      {
        key: 'f_amount',
        source: 'form' as const,
        label: '申请金额',
        variable: 'start_amount',
        valueType: 'number' as const,
      },
    ];
    const configJson = JSON.stringify({
      id: 'root',
      kind: 'group',
      logic: 'all',
      children: [
        {
          id: 'r1',
          kind: 'rule',
          fieldKey: 'f_amount',
          operator: 'ge',
          value: '20000',
        },
      ],
    });

    render(
      <ConditionConfigModal
        open
        existingExpression=""
        configJson={configJson}
        fields={fields}
        onCancel={vi.fn()}
        onOk={onOk}
      />,
    );

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', {
          name: (name) => name.replace(/\s/g, '') === '复制',
        }),
      );
    });
    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = JSON.parse(writeText.mock.calls[0][0]);
    expect(copied.children[0]).toMatchObject({
      variable: 'start_amount',
      valueType: 'number',
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: (name) => name.replace(/\s/g, '') === '确定',
      }),
    );
    expect(onOk).toHaveBeenCalledTimes(1);
    const payload = onOk.mock.calls[0][0];
    expect(payload.configJson).toBe(writeText.mock.calls[0][0]);
    // 前端只提交 ${'<JSON>'}，可执行表达式由后端保存时生成
    expect(payload.expression).toMatch(/^\$\{'.*'\}$/);
    expect(payload.expression).not.toContain('evaluateCondition');
  });

  it('来源下拉按系统字段、审核结果、表单分割线、表单分组排列，条件行之间用分割线标注来源', async () => {
    const fields = [
      {
        key: 'system:applyUserId',
        source: 'system' as const,
        label: '申请人',
        variable: 'applyUserId',
        valueType: 'user' as const,
        groupKey: 'system',
        groupLabel: '系统字段',
      },
      {
        key: 'approval:t1',
        source: 'approval' as const,
        label: '主管',
        variable: 't1_action',
        valueType: 'string' as const,
        groupKey: 'approval',
        groupLabel: '审核结果',
      },
      {
        key: 'form:start_amount',
        source: 'form' as const,
        label: '金额',
        variable: 'start_amount',
        valueType: 'number' as const,
        groupKey: 'form:start',
        groupLabel: '发起申请',
      },
    ];
    const configJson = JSON.stringify({
      id: 'root',
      kind: 'group',
      logic: 'all',
      children: [
        {
          id: 'r1',
          kind: 'rule',
          fieldKey: 'system:applyUserId',
          operator: 'eq',
          value: '1',
          groupKey: 'system',
        },
        {
          id: 'r2',
          kind: 'rule',
          fieldKey: 'form:start_amount',
          operator: 'eq',
          value: '2',
          groupKey: 'form:start',
        },
      ],
    });
    render(
      <ConditionConfigModal
        open
        existingExpression=""
        configJson={configJson}
        fields={fields}
        onCancel={vi.fn()}
        onOk={vi.fn()}
      />,
    );

    // 条件行之间只保留「且 / 或」，不再附带来源类型
    const dividers = Array.from(
      document.querySelectorAll('.whitespace-nowrap'),
    ).map((node) => node.textContent);
    expect(dividers).toEqual(['且']);

    const sourceSelect = screen.getAllByRole('combobox')[0];
    fireEvent.mouseDown(sourceSelect);
    const labels = await waitFor(() => {
      const options = screen
        .queryAllByRole('option')
        .map((option) => option.getAttribute('aria-label'));
      expect(options).toContain('系统字段');
      expect(options).toContain('审核结果');
      return options;
    });
    // 审核结果紧跟系统字段，之后先出现「表单」分割线，再是具体表单
    expect(labels[0]).toBe('系统字段');
    expect(labels[1]).toBe('审核结果');
    expect(
      screen.getByText('表单', { selector: 'span.ant-typography' }),
    ).toBeTruthy();
  });

  it('第一级只列表单，选中后再选字段；user 字段通过按钮选择数据', async () => {
    const onOk = vi.fn();
    const fields = [
      {
        key: 'system:applyUserId',
        source: 'system' as const,
        label: '申请人',
        variable: 'applyUserId',
        valueType: 'user' as const,
        groupKey: 'system',
        groupLabel: '系统字段',
      },
      {
        key: 'form:start_amount',
        source: 'form' as const,
        label: '金额',
        variable: 'start_amount',
        valueType: 'number' as const,
        groupKey: 'form:start',
        groupLabel: '发起申请（初始表单）',
      },
      {
        key: 'form:start_dept',
        source: 'form' as const,
        label: '部门',
        variable: 'start_dept',
        valueType: 'string' as const,
        groupKey: 'form:start',
        groupLabel: '发起申请（初始表单）',
      },
    ];
    render(
      <ConditionConfigModal
        open
        existingExpression=""
        fields={fields}
        onCancel={vi.fn()}
        onOk={onOk}
      />,
    );

    // 第一级下拉只列两个可选表单分组，字段不直接出现在第一级
    expect(screen.getByText('请选择表单')).toBeTruthy();
    expect(screen.queryByText('申请人')).toBeNull();

    // 选中系统字段分组 → 字段下拉出现「申请人」，操作默认「部门」
    const selects = screen.getAllByRole('combobox');
    fireEvent.mouseDown(selects[0]);
    fireEvent.click(await screen.findByTitle('系统字段'));
    await waitFor(() => expect(screen.getByText('申请人')).toBeTruthy());

    const operatorSelect = screen.getAllByRole('combobox')[2];
    fireEvent.mouseDown(operatorSelect);
    // defaultOperatorOf 对 user 字段默认就选「部门」
    expect((await screen.findAllByTitle('部门')).length).toBeGreaterThan(0);

    // 出现选择数据按钮，点击后由弹窗回传 id 与展示名
    // antd 两字按钮的文本里会插入空格，按去空白后的名字找
    fireEvent.click(
      screen.getByRole('button', {
        name: (name) => name.replace(/\s/g, '') === '选择',
      }),
    );
    fireEvent.click(screen.getByText('mock-pick-dept'));
    expect(screen.getByDisplayValue('财务部')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', {
        name: (name) => name.replace(/\s/g, '') === '确定',
      }),
    );
    const config = JSON.parse(onOk.mock.calls[0][0].configJson);
    expect(config.children[0]).toMatchObject({
      operator: 'dept',
      value: '38',
      valueLabel: '财务部',
    });
  });
});
