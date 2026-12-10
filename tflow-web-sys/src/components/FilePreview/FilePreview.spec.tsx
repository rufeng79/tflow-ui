import { fireEvent, render, screen } from '@testing-library/react';
import { App } from 'antd';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import FilePreview, { type PreviewFile } from './index';

// 组件只用到 intl.formatMessage，直接回落到 defaultMessage
vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage?: string }) =>
      defaultMessage ?? '',
  }),
}));

const createObjectURL = vi.fn(() => 'blob:preview');
const revokeObjectURL = vi.fn();

// jsdom 不实现 blob URL
beforeAll(() => {
  Object.defineProperty(URL, 'createObjectURL', {
    writable: true,
    configurable: true,
    value: createObjectURL,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    writable: true,
    configurable: true,
    value: revokeObjectURL,
  });
});

const renderPreview = (file: PreviewFile) =>
  render(
    <App>
      <FilePreview file={file} onClose={() => {}} />
    </App>,
  );

const noop = () => {};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('FilePreview', () => {
  it('图片用 img 内联预览，标题栏有下载按钮', () => {
    renderPreview({ name: '截图.png', fileId: '7' });

    // 弹框走 portal，挂在 body 上，用 role 取容器
    const img = screen.getByRole('dialog').querySelector('img');
    expect(img?.getAttribute('src')).toBe(
      '/api/bpm-server/files/7/content?inline=true',
    );
    expect(screen.getByRole('button', { name: /下载/ })).toBeTruthy();
  });

  it('文本文件 fetch 出正文渲染', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('hello world'),
    });
    vi.stubGlobal('fetch', fetchMock);

    renderPreview({ name: 'note.txt', fileId: '9' });

    expect(await screen.findByText('hello world')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/bpm-server/files/9/content?inline=true',
      { credentials: 'include' },
    );
  });

  it('文本读不出来时给出提示与下载入口', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 403 }),
    );

    renderPreview({ name: 'note.txt', fileId: '9' });

    expect(
      await screen.findByText('无法预览该文件，请下载后查看'),
    ).toBeTruthy();
  });

  it('下载按钮请求默认地址（后端按 attachment 返回）', () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(noop);

    renderPreview({ name: '截图.png', fileId: '7' });
    fireEvent.click(screen.getByRole('button', { name: /下载/ }));

    const anchor = click.mock.instances[0] as unknown as HTMLAnchorElement;
    expect(anchor.getAttribute('href')).toBe('/api/bpm-server/files/7/content');
  });

  it('PDF 先取成 blob 再交给内置查看器（直连会被 X-Frame-Options 拦）', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      blob: () =>
        Promise.resolve(new Blob(['%PDF-1.7'], { type: 'application/pdf' })),
    });
    vi.stubGlobal('fetch', fetchMock);

    renderPreview({ name: '创建一个新的项目.pdf', fileId: '12' });

    await screen.findByTitle('创建一个新的项目.pdf');
    expect(
      screen.getByRole('dialog').querySelector('iframe')?.getAttribute('src'),
    ).toBe('blob:preview');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/bpm-server/files/12/content?inline=true',
      { credentials: 'include' },
    );
  });

  it('PDF 接口返回的不是 PDF（比如未登录的 JSON）时走兜底提示', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        blob: () =>
          Promise.resolve(new Blob(['{}'], { type: 'application/json' })),
      }),
    );

    renderPreview({ name: 'a.pdf', fileId: '12' });

    expect(
      await screen.findByText('无法预览该文件，请下载后查看'),
    ).toBeTruthy();
  });

  it('放大按钮把弹框铺满视口，再点还原回普通大小', () => {
    renderPreview({ name: '截图.png', fileId: '7' });

    fireEvent.click(screen.getByRole('button', { name: /放大/ }));

    // 放大后按钮变「还原」，容器撑满 100vh
    expect(screen.getByRole('button', { name: /还原/ })).toBeTruthy();
    const container = document.querySelector('.ant-modal-container');
    expect((container as HTMLElement).style.height).toBe('100vh');

    fireEvent.click(screen.getByRole('button', { name: /还原/ }));
    expect(screen.getByRole('button', { name: /放大/ })).toBeTruthy();
    expect((container as HTMLElement).style.height).toBe('');
  });

  it('只有完整地址的老数据按 url 取流', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('q3 report'),
    });
    vi.stubGlobal('fetch', fetchMock);

    renderPreview({ name: 'q3.txt', url: 'https://cdn.example.com/q3.txt' });

    expect(await screen.findByText('q3 report')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith('https://cdn.example.com/q3.txt', {
      credentials: 'include',
    });
  });
});
