import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ApprovalPanel from './ApprovalPanel';

// 组件只用到 intl.formatMessage，直接回落到 defaultMessage（顺带做 {count} 插值）
vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: (
      { defaultMessage }: { defaultMessage?: string },
      values?: Record<string, unknown>,
    ) =>
      (defaultMessage ?? '').replace(/\{(\w+)\}/g, (_, key: string) =>
        String(values?.[key] ?? `{${key}}`),
      ),
  }),
}));

type PanelProps = Parameters<typeof ApprovalPanel>[0];

const baseProps: PanelProps = {
  assignee: 'zhaoliu',
  operations: [{ code: 'pass', name: '通过', icon: 'CheckCircleOutlined' }],
  submitting: false,
  comment: '',
  onCommentChange: vi.fn(),
  requiredMissing: 0,
  drafts: [],
  uploading: false,
  onUpload: vi.fn(),
  onRemoveDraft: vi.fn(),
  onSubmit: vi.fn(),
};

describe('ApprovalPanel', () => {
  it('设计器按钮在上、后端附加按钮在下，各带一条分组分割线', () => {
    const { container } = render(
      <ApprovalPanel
        {...baseProps}
        operations={[
          { code: 'pass', name: '通过' },
          { code: 'reject', name: '拒绝' },
          { code: 'return', name: '驳回', builtin: true },
          { code: 'transfer', name: '转办', builtin: true },
          { code: 'delegate', name: '代办', builtin: true },
        ]}
      />,
    );

    // antd 会给两个汉字的按钮文案自动加空格（「通过」→「通 过」），去掉空白再比
    const labels = screen
      .getAllByRole('button')
      .map((item) => (item.textContent ?? '').replace(/\s/g, ''));
    expect(labels.indexOf('拒绝')).toBeLessThan(labels.indexOf('驳回'));
    expect(labels.indexOf('驳回')).toBeLessThan(labels.indexOf('转办'));
    expect(labels.indexOf('转办')).toBeLessThan(labels.indexOf('代办'));

    // 每条分割线是「线 + 文字 + 线」，两条分组各一组
    expect(container.querySelectorAll('hr')).toHaveLength(4);
    expect(screen.getByText('节点操作')).toBeTruthy();
    expect(screen.getByText('系统操作')).toBeTruthy();
  });

  it('按钮样式按后端下发的 buttonType 渲染', () => {
    render(
      <ApprovalPanel
        {...baseProps}
        operations={[
          { code: 'hr', name: 'HR 审批', buttonType: 'primary' },
          { code: 'ceo', name: 'CEO 审批', buttonType: 'default' },
          { code: 'cc', name: '抄送人', buttonType: 'dashed' },
          { code: 'link', name: '查看细则', buttonType: 'link' },
          { code: 'del', name: '删除记录', buttonType: 'danger' },
        ]}
      />,
    );

    const buttonOf = (text: string) =>
      screen.getByText(text).closest('button') as HTMLButtonElement;
    expect(buttonOf('HR 审批').className).toContain('ant-btn-primary');
    expect(buttonOf('CEO 审批').className).not.toContain('ant-btn-primary');
    expect(buttonOf('抄送人').className).toContain('ant-btn-dashed');
    expect(buttonOf('查看细则').className).toContain('ant-btn-link');
    // antd 的「危险」是独立开关，不是 type
    expect(buttonOf('删除记录').className).toContain('ant-btn-dangerous');
    expect(buttonOf('删除记录').className).not.toContain('ant-btn-primary');
  });

  it('后端没下发 buttonType 时按 code 兜底', () => {
    render(
      <ApprovalPanel
        {...baseProps}
        operations={[
          { code: 'pass', name: '通过' },
          { code: 'reject', name: '拒绝' },
        ]}
      />,
    );

    const buttonOf = (text: string) =>
      screen.getByText(text).closest('button') as HTMLButtonElement;
    expect(buttonOf('通 过').className).toContain('ant-btn-primary');
    expect(buttonOf('拒 绝').className).toContain('ant-btn-dangerous');
  });

  it('提交中只让点下去的那个按钮转圈，其余置灰', () => {
    render(
      <ApprovalPanel
        {...baseProps}
        operations={[
          { code: 'pass', name: '通过' },
          { code: 'reject', name: '拒绝' },
        ]}
        submitting
        submittingOperation="pass"
      />,
    );

    const buttonOf = (text: string) =>
      screen.getByText(text).closest('button') as HTMLButtonElement;
    // antd 的 loading 态落在 ant-btn-loading 上
    expect(buttonOf('通 过').className).toContain('ant-btn-loading');
    expect(buttonOf('拒 绝').className).not.toContain('ant-btn-loading');
    // 提交这几秒里再点一个就是第二个请求，得按不住
    expect(buttonOf('拒 绝').disabled).toBe(true);
  });

  it('设计器只配一个按钮时居中且宽度加一半', () => {
    const { container } = render(
      <ApprovalPanel
        {...baseProps}
        operations={[
          { code: 'pass', name: '通过' },
          { code: 'transfer', name: '转办', builtin: true },
          { code: 'delegate', name: '代办', builtin: true },
        ]}
      />,
    );

    // antd 两个汉字按钮的可访问名会带空格（「通过」→「通 过」）
    const btn = screen.getByRole('button', { name: '通 过' });
    expect(btn.style.width).toBe('75%');
    expect(btn.parentElement?.style.gridTemplateColumns).toBe('1fr');
    expect(btn.parentElement?.style.justifyItems).toBe('center');

    // 后端附加按钮多列时保持原样
    const transfer = screen.getByRole('button', { name: '转 办' });
    expect(transfer.style.width).toBe('');
    expect(container.querySelectorAll('hr')).toHaveLength(4);
  });

  it('只有一组按钮时不画分组分割线', () => {
    const { container } = render(
      <ApprovalPanel
        {...baseProps}
        operations={[{ code: 'pass', name: '办理完成（交回）', builtin: true }]}
      />,
    );

    expect(container.querySelectorAll('hr')).toHaveLength(0);
    expect(screen.queryByText('系统操作')).toBeNull();
  });

  it('展示当前处理人与审批意见输入区', () => {
    render(<ApprovalPanel {...baseProps} />);

    expect(screen.getByText('zhaoliu')).toBeTruthy();
    expect(screen.getByText('待你审批')).toBeTruthy();
    expect(screen.getByText('审批意见')).toBeTruthy();
  });

  it('按钮由 operations 驱动，不自己枚举动作', () => {
    render(<ApprovalPanel {...baseProps} />);

    // 快捷语里也有「…予以通过」，按按钮文案整体比对，避免子串命中
    const labels = screen
      .getAllByRole('button')
      .map((item) => item.textContent);
    expect(labels).toContain('通过');
    expect(labels).not.toContain('拒绝');
  });

  it('必填未填完时给出提示', () => {
    const { container } = render(
      <ApprovalPanel {...baseProps} requiredMissing={2} />,
    );

    expect(container.textContent).toContain('2 项必填未填完');
  });

  it('代办中展示交回提示，按钮只渲染后端给的操作', () => {
    render(
      <ApprovalPanel
        {...baseProps}
        delegated
        delegatedOwner="wangwu"
        operations={[{ code: 'pass', name: '办理完成（交回）' }]}
      />,
    );

    expect(screen.getByText('代办中 · 原处理人 wangwu')).toBeTruthy();
    expect(screen.getByText(/提交后任务会交回原处理人/)).toBeTruthy();
    expect(
      screen.getAllByRole('button').map((item) => item.textContent),
    ).toContain('办理完成（交回）');
  });
});
