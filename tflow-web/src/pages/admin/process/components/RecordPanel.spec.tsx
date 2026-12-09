import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import RecordPanel, { colorOfLog, colorOfNode, tagOfNode } from './RecordPanel';

// dayjs 的 utc/timezone 插件在应用入口注册，测试里没跑；时间格式化不是本用例的关注点
vi.mock('./format', () => ({
  formatDateTime: (value?: string | null) => value ?? '-',
  formatDuration: () => '',
}));

type NodeRecord = Runtime.ProcessNodeRecord;

const nodes: NodeRecord[] = [
  {
    nodeType: 'startEvent',
    nodeName: '开始',
    assignee: 'wangwu',
    startTime: '2026-11-25T14:29:15+08:00',
    endTime: '2026-11-25T14:29:15+08:00',
  },
  {
    nodeType: 'userTask',
    bizTaskId: '136',
    nodeName: '直接主管',
    assignee: 'lisi',
    startTime: '2026-11-25T14:29:15+08:00',
    endTime: '2026-11-25T14:29:15+08:00',
    taskStatus: 2,
    remark: '同意，请财务复核',
  },
  {
    nodeType: 'userTask',
    bizTaskId: '138',
    nodeName: '子公司 HR',
    assignee: null,
    startTime: '2026-11-25T14:29:34+08:00',
    endTime: '2026-11-25T14:29:34+08:00',
    taskStatus: 6,
    remark: '无匹配处理人，自动跳过',
  },
  {
    nodeType: 'userTask',
    bizTaskId: '139',
    nodeName: '总公司 HR',
    assignee: null,
    startTime: '2026-11-25T14:30:00+08:00',
    endTime: null,
    taskStatus: 0,
  },
];

describe('RecordPanel', () => {
  it('展示审批备注', () => {
    render(<RecordPanel nodes={nodes} />);

    expect(screen.getByText(/同意，请财务复核/)).toBeTruthy();
    expect(screen.getByText(/无匹配处理人，自动跳过/)).toBeTruthy();
  });

  it('跳过的任务处理人展示为 -，未认领的仍展示待认领', () => {
    render(<RecordPanel nodes={nodes} />);

    // 跳过的节点：没有处理人，也不能显示「处理中」
    const skippedRow = screen
      .getByText('子公司 HR')
      .closest('div')?.parentElement;
    expect(skippedRow?.textContent).not.toContain('待认领');
    expect(skippedRow?.textContent).not.toContain('处理中');
    // 整页只有真正待认领的那个节点显示「待认领」
    expect(screen.getAllByText('待认领')).toHaveLength(1);

    // 真正待认领的节点照旧
    const pendingRow = screen
      .getByText('总公司 HR')
      .closest('div')?.parentElement;
    expect(pendingRow?.textContent).toContain('待认领');
    expect(pendingRow?.textContent).toContain('处理中');
  });

  it('展示流转日志：转办接收人 / 驳回目标 / 备注', () => {
    const logs: Runtime.ProcessTaskLog[] = [
      {
        action: 'transfer',
        actionName: '转办',
        taskName: '直属主管',
        fromUser: 'lisi',
        toUser: 'zhaoliu',
        createTime: '2026-11-25T15:00:00+08:00',
      },
      {
        action: 'return',
        actionName: '驳回',
        taskName: '财务复核',
        fromUser: 'zhaoliu',
        targetNodeName: '直属主管',
        comment: '发票不全',
        createTime: '2026-11-25T15:10:00+08:00',
      },
    ];

    render(<RecordPanel nodes={nodes} logs={logs} />);

    expect(screen.getByText('流转日志')).toBeTruthy();
    expect(screen.getByText(/转办给 zhaoliu/)).toBeTruthy();
    expect(screen.getByText(/驳回至 直属主管/)).toBeTruthy();
    expect(screen.getByText(/发票不全/)).toBeTruthy();
  });
});

describe('非成功节点的标签', () => {
  const node = (patch: Partial<NodeRecord>): NodeRecord => ({
    nodeType: 'userTask',
    nodeName: '子公司 HR',
    assignee: 'lisi',
    startTime: '2026-11-25T14:29:15+08:00',
    endTime: '2026-11-25T14:30:15+08:00',
    taskStatus: 2,
    ...patch,
  });

  it('发起 / 驳回 / 拒绝 / 跳过 各有一个标签', () => {
    expect(tagOfNode(node({ nodeType: 'startEvent' }))).toEqual({
      text: '发起',
      color: 'default',
    });
    expect(tagOfNode(node({ taskStatus: 3, approveResult: 'return' }))).toEqual(
      { text: '驳回', color: 'warning' },
    );
    expect(tagOfNode(node({ taskStatus: 3, approveResult: 'reject' }))).toEqual(
      { text: '拒绝', color: 'error' },
    );
    expect(tagOfNode(node({ taskStatus: 6, approveResult: 'skip' }))).toEqual({
      text: '跳过',
      color: 'default',
    });
  });

  it('通过 / 处理中不加标签（颜色已经说明，避免每条都挂一串）', () => {
    expect(tagOfNode(node({ approveResult: 'pass' }))).toBeNull();
    expect(tagOfNode(node({ endTime: null, taskStatus: 1 }))).toBeNull();
  });

  it('服务任务这类自动节点：标「自动执行」，处理人不显示待认领', () => {
    expect(tagOfNode(node({ nodeType: 'serviceTask' }))).toEqual({
      text: '自动执行',
      color: 'default',
    });

    render(
      <RecordPanel
        nodes={[
          node({
            nodeType: 'serviceTask',
            nodeName: 'Hello Service',
            assignee: null,
          }),
        ]}
      />,
    );

    expect(screen.getByText('自动执行')).toBeTruthy();
    expect(screen.queryByText('待认领')).toBeNull();
  });

  it('自动节点带 context 时给出「执行上下文」入口', () => {
    render(
      <RecordPanel
        nodes={[
          node({
            nodeType: 'serviceTask',
            nodeName: 'Hello Service',
            assignee: null,
            context: { input: { days: 2 }, output: { approved: true } },
          }),
        ]}
      />,
    );

    expect(screen.getByText('执行上下文')).toBeTruthy();
  });

  it('驳回节点在时间轴上打出「驳回」标签', () => {
    render(
      <RecordPanel
        nodes={[
          node({
            taskStatus: 3,
            approveResult: 'return',
            remark: '请补充说明',
          }),
        ]}
      />,
    );

    expect(screen.getByText('驳回')).toBeTruthy();
  });
});

describe('节点 / 流转日志配色', () => {
  const node = (patch: Partial<NodeRecord>): NodeRecord => ({
    nodeType: 'userTask',
    nodeName: '直接主管',
    assignee: 'lisi',
    startTime: '2026-11-25T14:29:15+08:00',
    endTime: '2026-11-25T14:30:15+08:00',
    taskStatus: 2,
    ...patch,
  });

  it('通过绿 / 驳回黄 / 拒绝红', () => {
    const pass = colorOfNode(node({ approveResult: 'pass' }));
    const back = colorOfNode(node({ taskStatus: 3, approveResult: 'return' }));
    const reject = colorOfNode(
      node({ taskStatus: 3, approveResult: 'reject' }),
    );

    expect(pass.dot).not.toBe(back.dot);
    expect(back.dot).toBe('#faad14');
    expect(reject.dot).toBe('#ff4d4f');
  });

  it('驳回与拒绝都靠 approveResult 区分（taskStatus 都是 3）', () => {
    const back = colorOfNode(node({ taskStatus: 3, approveResult: 'return' }));
    const reject = colorOfNode(
      node({ taskStatus: 3, approveResult: 'reject' }),
    );

    expect(back).not.toEqual(reject);
  });

  it('处理中蓝、跳过灰', () => {
    expect(colorOfNode(node({ endTime: null, taskStatus: 1 })).dot).toBe(
      '#1677ff',
    );
    expect(colorOfNode(node({ taskStatus: 6 })).dot).toBe('#bfbfbf');
  });

  it('流转日志：转办 / 代办蓝，驳回黄，拒绝红', () => {
    const log = (action: string) =>
      colorOfLog({ action, actionName: action } as Runtime.ProcessTaskLog);

    expect(log('transfer').dot).toBe('#1677ff');
    expect(log('delegate').dot).toBe('#1677ff');
    expect(log('return').dot).toBe('#faad14');
    expect(log('reject').dot).toBe('#ff4d4f');
  });
});
