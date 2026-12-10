import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AssigneePicker from './AssigneePicker';

const POSITIONS = [
  { id: 7, posName: 'HR主管', posCode: 'hr_supervisor' },
  { id: 9, posName: 'HR专员', posCode: 'hr_staff' },
];

vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: (
      descriptor: { defaultMessage?: string },
      values?: Record<string, unknown>,
    ) => {
      const text = descriptor?.defaultMessage ?? '';
      return text.replace(/\{(\w+)\}/g, (_, key) =>
        String(values?.[key] ?? ''),
      );
    },
  }),
}));

vi.mock('@/services/system/positions', () => ({
  listAllPositions: () => Promise.resolve({ data: POSITIONS }),
  listPositionLevels: () => Promise.resolve({ data: [] }),
}));

vi.mock('@/services/system/roles', () => ({
  listAllRoles: () => Promise.resolve({ data: [] }),
}));

vi.mock('@/services/system/users', () => ({
  listAllUsers: () => Promise.resolve({ data: [] }),
}));

describe('AssigneePicker（候选职务）', () => {
  it('按 id 回显「职务名称（职务编码）」', async () => {
    render(<AssigneePicker source="position" multiple value="7,9" />);

    expect(await screen.findByText('HR主管（hr_supervisor）')).toBeTruthy();
    expect(await screen.findByText('HR专员（hr_staff）')).toBeTruthy();
  });

  it('老流程存的 posCode 也能翻出名称，并提示重新选择', async () => {
    render(
      <AssigneePicker source="position" multiple value="hr_supervisor,9" />,
    );

    expect(await screen.findByText('HR主管（hr_supervisor）')).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText(/old code/)).toBeTruthy();
    });
    // 已经是 id 的那个不该被算成旧数据
    expect(screen.getByText(/old code/).textContent).toContain('hr_supervisor');
    expect(screen.getByText(/old code/).textContent).not.toContain('hr_staff');
  });
});
