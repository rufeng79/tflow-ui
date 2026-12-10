import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import UserSelectModal from './UserSelectModal';

vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: (
      { defaultMessage }: { defaultMessage?: string },
      values?: Record<string, unknown>,
    ) =>
      (defaultMessage ?? '').replace(/\{(\w+)\}/g, (_, key: string) =>
        String(values?.[key] ?? ''),
      ),
  }),
}));

vi.mock('@/services/system/depts', () => ({
  listDeptTree: () => Promise.resolve({ data: [] }),
}));

vi.mock('@/services/system/posts', () => ({
  listAllPosts: () => Promise.resolve({ data: [] }),
}));

vi.mock('@/services/system/users', () => ({
  listUsers: () =>
    Promise.resolve({
      data: {
        total: 3,
        list: [
          {
            id: 1,
            username: 'lisi',
            displayName: '李四',
            status: 1,
            postNames: '',
          },
          {
            id: 2,
            username: 'wangwu',
            displayName: '王五',
            status: 1,
            postNames: '',
          },
          {
            id: 3,
            username: 'disabled',
            displayName: '停用用户',
            status: 0,
            postNames: '',
          },
        ],
      },
    }),
}));

const okButton = () =>
  screen.getByRole('button', {
    name: (name) => name.replace(/\s/g, '') === '确认',
  });

describe('UserSelectModal（单选模式）', () => {
  it('当前处理人和停用账号不可选，必须选中一人才能确认', async () => {
    const onOk = vi.fn();
    render(
      <UserSelectModal
        open
        multiple={false}
        requireSelection
        title="转办给"
        excludeUsername="lisi"
        onOk={onOk}
        onCancel={vi.fn()}
      />,
    );

    expect(await screen.findByText('王五')).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);

    const disabledRow = screen.getByText('李四').closest('tr');
    const stoppedRow = screen.getByText('停用用户').closest('tr');
    expect(
      disabledRow?.querySelector<HTMLInputElement>('input[type="radio"]')
        ?.disabled,
    ).toBe(true);
    expect(
      stoppedRow?.querySelector<HTMLInputElement>('input[type="radio"]')
        ?.disabled,
    ).toBe(true);

    expect(okButton()).toBeDisabled();

    const wangwuRadio = screen
      .getByText('王五')
      .closest('tr')
      ?.querySelector<HTMLInputElement>('input[type="radio"]');
    expect(wangwuRadio).toBeTruthy();
    fireEvent.click(wangwuRadio as HTMLInputElement);

    await waitFor(() => expect(okButton()).not.toBeDisabled());
    fireEvent.click(okButton());
    expect(onOk).toHaveBeenCalledWith(['wangwu']);
  });
});
