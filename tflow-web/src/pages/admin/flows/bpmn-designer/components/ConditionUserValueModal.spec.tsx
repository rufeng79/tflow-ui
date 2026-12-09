import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ConditionUserValueModal from './ConditionUserValueModal';

const listDeptTree = vi.fn();
const listAllPositions = vi.fn();
const listPositionLevels = vi.fn();
const listAllPosts = vi.fn();

vi.mock('@/services/system/depts', () => ({
  listDeptTree: (...args: unknown[]) => listDeptTree(...args),
}));
vi.mock('@/services/system/positions', () => ({
  listAllPositions: (...args: unknown[]) => listAllPositions(...args),
  listPositionLevels: (...args: unknown[]) => listPositionLevels(...args),
}));
vi.mock('@/services/system/posts', () => ({
  listAllPosts: (...args: unknown[]) => listAllPosts(...args),
}));
vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage?: string }) =>
      defaultMessage ?? '',
  }),
}));

beforeEach(() => {
  listDeptTree.mockReset();
  listAllPositions.mockReset();
  listPositionLevels.mockReset();
  listAllPosts.mockReset();
  listDeptTree.mockResolvedValue({
    data: [
      {
        id: 38,
        deptName: '财务部',
        deptCode: 'FIN',
        children: [
          { id: 39, deptName: '会计组', deptCode: 'ACC', children: [] },
          { id: 40, deptName: '出纳组', deptCode: 'CASH', children: [] },
        ],
      },
    ],
  });
  listAllPositions.mockResolvedValue({
    data: [{ id: 7, posName: '经理', posCode: 'MGR' }],
  });
  listPositionLevels.mockResolvedValue({
    data: [{ posLevel: 3, posLevelName: '三级' }],
  });
  listAllPosts.mockResolvedValue({
    data: [{ id: 5, postName: '会计', postCode: 'ACC' }],
  });
});

describe('ConditionUserValueModal', () => {
  it('按维度加载数据，回传 id 与展示名', async () => {
    const onOk = vi.fn();
    render(
      <ConditionUserValueModal
        open
        dimension="dept"
        value=""
        onOk={onOk}
        onCancel={vi.fn()}
      />,
    );

    await act(async () => {
      await Promise.resolve();
    });
    expect(listDeptTree).toHaveBeenCalled();
    expect(await screen.findByText('财务部')).toBeTruthy();

    const checkbox = screen
      .getByText('会计组')
      .closest('.ant-tree-treenode')
      ?.querySelector('.ant-tree-checkbox');
    expect(checkbox).toBeTruthy();
    fireEvent.click(checkbox as Element);
    fireEvent.click(
      screen.getByRole('button', {
        name: (name) => name.includes('确认') || name.includes('确 认'),
      }),
    );
    expect(onOk).toHaveBeenCalledWith({
      value: '39',
      valueLabel: '会计组',
    });
  });

  it('回显已选值，确认时用当前勾选替换原值而不是追加', async () => {
    const onOk = vi.fn();
    render(
      <ConditionUserValueModal
        open
        dimension="dept"
        value="39,40"
        onOk={onOk}
        onCancel={vi.fn()}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    // 两个已选项都应回显成勾选状态
    for (const name of ['会计组', '出纳组']) {
      const item = screen.getByText(name).closest('[role="treeitem"]');
      expect(item?.className).toContain('checkbox-checked');
    }

    // 取消一个、再勾一个，确认后 value 只有当前勾选
    const checkbox = (name: string) =>
      screen
        .getByText(name)
        .closest('.ant-tree-treenode')
        ?.querySelector('.ant-tree-checkbox');
    fireEvent.click(checkbox('会计组') as Element);
    fireEvent.click(checkbox('财务部') as Element);
    fireEvent.click(
      screen.getByRole('button', {
        name: (name) => name.includes('确认') || name.includes('确 认'),
      }),
    );
    expect(onOk).toHaveBeenCalledWith({
      value: '40,38',
      valueLabel: '出纳组,财务部',
    });
  });

  it('重复 id 只回显一次，确认结果去重', async () => {
    const onOk = vi.fn();
    render(
      <ConditionUserValueModal
        open
        dimension="dept"
        value="39,38,39,40"
        onOk={onOk}
        onCancel={vi.fn()}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.click(
      screen.getByRole('button', {
        name: (name) => name.includes('确认') || name.includes('确 认'),
      }),
    );
    expect(onOk).toHaveBeenCalledWith({
      value: '39,38,40',
      valueLabel: '会计组,财务部,出纳组',
    });
  });

  it('其它维度的旧 id 不会回显，也不会被带进新的选择结果', async () => {
    const onOk = vi.fn();
    listAllPosts.mockResolvedValue({
      data: [
        { id: 16, postName: '研发主管', postCode: 'RD' },
        { id: 17, postName: '研发人员', postCode: 'DEV' },
      ],
    });
    render(
      <ConditionUserValueModal
        open
        dimension="post"
        value="11,12,13,16,17"
        onOk={onOk}
        onCancel={vi.fn()}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      screen.getByText('研发主管').closest('[role="treeitem"]')?.className,
    ).toContain('checkbox-checked');
    fireEvent.click(
      screen.getByRole('button', {
        name: (name) => name.includes('确认') || name.includes('确 认'),
      }),
    );
    expect(onOk).toHaveBeenCalledWith({
      value: '16,17',
      valueLabel: '研发主管,研发人员',
    });
  });

  it.each([
    {
      dimension: 'position' as const,
      value: '7',
      selected: '经理',
      other: '总监',
      label: '职务',
    },
    {
      dimension: 'post' as const,
      value: '5',
      selected: '会计',
      other: '出纳',
      label: '岗位',
    },
  ])('$label 维度回显已选值，重选时覆盖旧值', async ({
    dimension,
    value,
    selected,
    other,
  }) => {
    const onOk = vi.fn();
    if (dimension === 'position') {
      listAllPositions.mockResolvedValue({
        data: [
          { id: 7, posName: '经理', posCode: 'MGR' },
          { id: 8, posName: '总监', posCode: 'DIR' },
        ],
      });
    } else {
      listAllPosts.mockResolvedValue({
        data: [
          { id: 5, postName: '会计', postCode: 'ACC' },
          { id: 6, postName: '出纳', postCode: 'CAS' },
        ],
      });
    }
    render(
      <ConditionUserValueModal
        open
        dimension={dimension}
        value={value}
        onOk={onOk}
        onCancel={vi.fn()}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      screen.getByText(selected).closest('[role="treeitem"]')?.className,
    ).toContain('checkbox-checked');

    const checkbox = (name: string) =>
      screen
        .getByText(name)
        .closest('.ant-tree-treenode')
        ?.querySelector('.ant-tree-checkbox');
    fireEvent.click(checkbox(selected) as Element);
    fireEvent.click(checkbox(other) as Element);
    fireEvent.click(
      screen.getByRole('button', {
        name: (name) => name.includes('确认') || name.includes('确 认'),
      }),
    );
    const payload = onOk.mock.calls[0][0];
    expect(payload.value.split(',')).not.toContain(value);
    expect(payload.value).toContain(String(dimension === 'position' ? 8 : 6));
  });

  it('接口把 Long 序列化成字符串时仍能回显已选值', async () => {
    // 后端 LongModule 用 ToStringSerializer，id 是字符串；配置里存的是数字，两者要能对上
    listDeptTree.mockResolvedValue({
      data: [
        {
          id: '35',
          deptName: '五一科技',
          deptCode: 'WY',
          children: [
            { id: '36', deptName: '经理办公室', deptCode: 'MGR', children: [] },
            { id: '37', deptName: '行政部', deptCode: 'ADM', children: [] },
          ],
        },
      ],
    });
    const onOk = vi.fn();
    render(
      <ConditionUserValueModal
        open
        dimension="dept"
        value="36,37"
        onOk={onOk}
        onCancel={vi.fn()}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    for (const name of ['经理办公室', '行政部']) {
      expect(
        screen.getByText(name).closest('[role="treeitem"]')?.className,
      ).toContain('checkbox-checked');
    }
    fireEvent.click(
      screen.getByRole('button', {
        name: (name) => name.includes('确认') || name.includes('确 认'),
      }),
    );
    expect(onOk).toHaveBeenCalledWith({
      value: '36,37',
      valueLabel: '经理办公室,行政部',
    });
  });

  it('公司 / 子公司节点置灰不可选，也不参与回显', async () => {
    // 条件里的部门只匹配用户所属部门，机构节点勾了也命中不了
    listDeptTree.mockResolvedValue({
      data: [
        {
          id: 1,
          deptName: '五一科技',
          deptCode: 'WY',
          deptType: 'company',
          children: [
            {
              id: 2,
              deptName: '五一子公司',
              deptCode: 'WY-SUB',
              deptType: 'subsidiary',
              children: [
                {
                  id: 3,
                  deptName: '财务部',
                  deptCode: 'FIN',
                  deptType: 'dept',
                  children: [],
                },
              ],
            },
          ],
        },
      ],
    });
    const onOk = vi.fn();
    render(
      <ConditionUserValueModal
        open
        dimension="dept"
        value="1,2,3"
        onOk={onOk}
        onCancel={vi.fn()}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });

    for (const name of ['五一科技', '五一子公司']) {
      expect(
        screen.getByText(name).closest('.ant-tree-treenode')?.className,
      ).toContain('disabled');
    }
    // 只有真实部门回显成勾选；老的机构节点 id 被丢掉
    expect(
      screen.getByText('财务部').closest('[role="treeitem"]')?.className,
    ).toContain('checkbox-checked');

    fireEvent.click(
      screen.getByRole('button', {
        name: (name) => name.includes('确认') || name.includes('确 认'),
      }),
    );
    expect(onOk).toHaveBeenCalledWith({ value: '3', valueLabel: '财务部' });
  });

  it('职级维度加载职级列表', async () => {
    render(
      <ConditionUserValueModal
        open
        dimension="level"
        value="3"
        onOk={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(listPositionLevels).toHaveBeenCalled();
    expect(await screen.findByText('三级 (3)')).toBeTruthy();
  });
});
