import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import InstanceStatusTag from './InstanceStatusTag';

// 组件只用到 intl.formatMessage，直接回落到 defaultMessage
vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage: string }) =>
      defaultMessage,
  }),
}));

describe('InstanceStatusTag', () => {
  it('running / completed / rejected 各自渲染中文文案', () => {
    const { rerender } = render(<InstanceStatusTag status="running" />);
    expect(screen.getByText('进行中')).toBeTruthy();

    rerender(<InstanceStatusTag status="completed" />);
    expect(screen.getByText('已完成')).toBeTruthy();

    rerender(<InstanceStatusTag status="rejected" />);
    expect(screen.getByText('已拒绝')).toBeTruthy();
  });

  it('未识别的取值原样透出，不静默吞掉', () => {
    render(<InstanceStatusTag status="suspended" />);
    expect(screen.getByText('suspended')).toBeTruthy();
  });

  it('没有状态时不渲染', () => {
    const { container } = render(<InstanceStatusTag status={null} />);
    expect(container.innerHTML).toBe('');
  });
});
