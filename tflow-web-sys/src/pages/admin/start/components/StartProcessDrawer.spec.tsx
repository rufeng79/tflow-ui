import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from 'antd';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StartProcessDrawer from './StartProcessDrawer';

const { startProcess, getFlowVersion } = vi.hoisted(() => ({
  startProcess: vi.fn(),
  getFlowVersion: vi.fn(),
}));

vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage?: string }) =>
      defaultMessage ?? '',
  }),
  history: { push: vi.fn() },
}));

vi.mock('@/services/flow/flows', () => ({ getFlowVersion }));

vi.mock('@/services/runtime/runtime', () => ({
  startProcess,
  uploadFile: vi.fn(),
  deleteFile: vi.fn(),
}));

// 这里只关心「没有初始表单」的路径，表单渲染和附件收集都替掉，
// 免得为了一个按钮的 loading 把 formily 整条链路拉起来
vi.mock('@/components/FormilySchema', () => ({ default: () => null }));
vi.mock('@/components/FormilySchema/uploadValue', () => ({
  collectUploadFileIds: () => [],
}));

const record = {
  id: 18,
  flowKey: 'uel',
  name: 'UEL',
  deployedVersionId: 9,
} as unknown as Runtime.StartableProcess;

const sendButton = () =>
  screen.getByRole('button', { name: /发\s*送/ }) as HTMLButtonElement;

/** 组件里用 App.useApp() 拿 message，得用 <App> 包一层才有真实实例 */
const renderDrawer = (onClose = vi.fn()) =>
  render(
    <App>
      <StartProcessDrawer record={record} onClose={onClose} />
    </App>,
  );

describe('StartProcessDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('版本没配初始表单时，点「发送」也要转圈', async () => {
    getFlowVersion.mockResolvedValue({ data: { initialFormId: null } });
    // 请求挂着不返回，模拟网络慢
    let resolveStart: (value: unknown) => void = () => {};
    startProcess.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveStart = resolve;
        }),
    );

    renderDrawer();

    // 表单加载完（没有初始表单 → 直接可发起）
    await waitFor(() => expect(sendButton().disabled).toBe(false));

    fireEvent.click(sendButton());

    // 这条路径原来把 setSubmitting 写在了 if (!form) 之后，永远走不到，
    // 于是请求在飞的时候按钮仍是可点的，连点就会发起出多个实例
    await waitFor(() =>
      expect(sendButton().className).toContain('ant-btn-loading'),
    );
    expect(startProcess).toHaveBeenCalledTimes(1);

    resolveStart({ success: false });
    await waitFor(() =>
      expect(sendButton().className).not.toContain('ant-btn-loading'),
    );
  });

  it('版本没配初始表单时把备注和附件一起提交', async () => {
    getFlowVersion.mockResolvedValue({ data: { initialFormId: null } });
    startProcess.mockResolvedValue({ success: true, data: { id: 'PROC-1' } });

    renderDrawer();
    await waitFor(() => expect(sendButton().disabled).toBe(false));

    fireEvent.click(sendButton());

    await waitFor(() => expect(startProcess).toHaveBeenCalledTimes(1));
    expect(startProcess.mock.calls[0][0]).toMatchObject({
      flowDefinitionId: 18,
      flowVersionId: 9,
      formId: null,
      variables: null,
      attachmentIds: [],
      extAttachmentIds: [],
    });
  });
});
