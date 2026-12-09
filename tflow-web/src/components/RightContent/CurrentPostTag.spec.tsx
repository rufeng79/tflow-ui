import { render, screen, waitFor } from '@testing-library/react';
import { App } from 'antd';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CurrentPostTag from './CurrentPostTag';

const mockListMyPosts = vi.fn();

// 组件只用到 intl.formatMessage，直接回落到 defaultMessage
vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage?: string }) =>
      defaultMessage ?? '',
  }),
}));

vi.mock('@/services/system/relations', () => ({
  listMyPosts: () => mockListMyPosts(),
}));

const post = (overrides: Partial<Sys.UserPost>) => ({
  id: 1,
  userId: 1,
  postId: 1,
  postName: '-',
  postCode: '-',
  deptName: '-',
  posName: '-',
  startAt: '2026-01-01T00:00:00.000Z',
  endAt: null,
  status: 1,
  isDefault: 0,
  isCurrent: 0,
  ...overrides,
});

const renderTag = () =>
  render(
    <App>
      <CurrentPostTag />
    </App>,
  );

describe('CurrentPostTag', () => {
  beforeEach(() => {
    mockListMyPosts.mockReset();
  });

  it('展示 is_current 的岗位，而不是 is_default', async () => {
    mockListMyPosts.mockResolvedValue({
      data: [
        post({
          id: 1,
          postId: 10,
          deptName: '总裁办',
          postName: '董事长',
          isDefault: 1,
        }),
        post({
          id: 2,
          postId: 11,
          deptName: '研发部',
          postName: '工程师',
          isCurrent: 1,
        }),
      ],
    });

    renderTag();

    expect(await screen.findByText('研发部 / 工程师')).toBeTruthy();
    expect(screen.queryByText('总裁办 / 董事长')).toBeNull();
  });

  it('没有当前岗位时展示「未分配岗位」占位', async () => {
    mockListMyPosts.mockResolvedValue({
      data: [
        post({ id: 1, deptName: '总裁办', postName: '董事长', isDefault: 1 }),
      ],
    });

    renderTag();

    expect(await screen.findByText('未分配岗位')).toBeTruthy();
  });

  it('接口失败时不占位', async () => {
    mockListMyPosts.mockRejectedValue(new Error('boom'));

    const { container } = renderTag();

    await waitFor(() => expect(mockListMyPosts).toHaveBeenCalled());
    expect(container.textContent).toBe('');
  });
});
