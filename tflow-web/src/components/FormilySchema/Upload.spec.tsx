import { Form, FormItem } from '@formily/antd-v5';
import { createForm } from '@formily/core';
import { createSchemaField } from '@formily/react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { App } from 'antd';
import { describe, expect, it, vi } from 'vitest';
import { toFormFile, Upload } from './Upload';

// 组件只用到 intl.formatMessage，直接回落到 defaultMessage（顺带做 {size} 插值）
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

const SchemaField = createSchemaField({ components: { FormItem, Upload } });

/** 只含一个 Upload 字段的表单 */
const schema = {
  type: 'object' as const,
  properties: {
    attachments: {
      type: 'array' as const,
      title: '附件',
      'x-decorator': 'FormItem',
      'x-component': 'Upload',
    },
  },
};

const renderSchema = (values: Record<string, unknown>, readPretty = false) => {
  const form = createForm({ values, readPretty });
  return render(
    <App>
      <Form form={form}>
        <SchemaField schema={schema} />
      </Form>
    </App>,
  );
};

describe('toFormFile', () => {
  it('上传成功的 response 能取出附件 id 与下载地址', () => {
    const file = toFormFile(
      {
        uid: 'rc-1',
        name: '合同.pdf',
        status: 'done',
        size: 2048,
        response: { success: true, data: { id: 12, name: '合同.pdf' } },
      },
      0,
    );

    expect(file).toMatchObject({
      uid: 'rc-1',
      name: '合同.pdf',
      status: 'done',
      id: '12',
      url: '/api/bpm-server/files/12/content',
      size: 2048,
    });
  });

  it('已经归一化过的值原样保留', () => {
    const file = toFormFile(
      { uid: '12', name: 'a.png', id: '12', status: 'done', ext: 'png' },
      0,
    );

    expect(file.id).toBe('12');
    expect(file.url).toBe('/api/bpm-server/files/12/content');
    expect(file.ext).toBe('png');
  });

  it('老数据里直接存 URL 字符串时也能渲染', () => {
    const file = toFormFile('https://cdn.example.com/reports/q3.pdf', 2);

    expect(file.uid).toBe('2');
    expect(file.name).toBe('q3.pdf');
    expect(file.url).toBe('https://cdn.example.com/reports/q3.pdf');
    expect(file.status).toBe('done');
  });
});

describe('Upload 表单控件', () => {
  it('注册形态带 Upload.Dragger（设计器 schema 里有 Upload.Dragger）', () => {
    expect(typeof (Upload as any).Dragger).toBeTruthy();
  });

  it('编辑态渲染上传按钮与文件选择框', () => {
    const { container } = renderSchema({});
    const input = container.querySelector('input[type="file"]');

    expect(input).toBeTruthy();
    expect(screen.getByText('点击上传')).toBeTruthy();
  });

  it('设计器产出的 Upload.Dragger 也能解析到拖拽区', () => {
    const form = createForm();
    const { container } = render(
      <App>
        <Form form={form}>
          <SchemaField
            schema={{
              type: 'object',
              properties: {
                attachments: {
                  type: 'array',
                  'x-decorator': 'FormItem',
                  'x-component': 'Upload.Dragger',
                },
              },
            }}
          />
        </Form>
      </App>,
    );

    expect(container.querySelector('.ant-upload-drag')).toBeTruthy();
  });

  it('设计器默认的英文文案 Upload 不直接渲染，回落到当前语言', () => {
    const form = createForm();
    render(
      <App>
        <Form form={form}>
          <SchemaField
            schema={{
              type: 'object',
              properties: {
                attachments: {
                  type: 'array',
                  'x-decorator': 'FormItem',
                  'x-component': 'Upload',
                  'x-component-props': { textContent: 'Upload' },
                },
              },
            }}
          />
        </Form>
      </App>,
    );

    expect(screen.queryByText('Upload')).toBeNull();
    expect(screen.getByText('点击上传')).toBeTruthy();
  });

  it('设计器里自定义的文案原样渲染', () => {
    const form = createForm();
    render(
      <App>
        <Form form={form}>
          <SchemaField
            schema={{
              type: 'object',
              properties: {
                attachments: {
                  type: 'array',
                  'x-decorator': 'FormItem',
                  'x-component': 'Upload',
                  'x-component-props': { textContent: '上传合同' },
                },
              },
            }}
          />
        </Form>
      </App>,
    );

    expect(screen.getByText('上传合同')).toBeTruthy();
  });

  it('只读态点击文件名弹预览框，标题栏带下载按钮', () => {
    renderSchema(
      {
        attachments: [
          { uid: '12', name: '截图.png', id: '12', size: 2 * 1024 * 1024 },
          { uid: '13', name: '说明.txt', id: '13', size: 4096 },
        ],
      },
      true,
    );

    // 大小与附件页同一套格式化：MB 保留一位、不足 1MB 走 KB
    expect(screen.getByText('2.0 MB')).toBeTruthy();
    expect(screen.getByText('4 KB')).toBeTruthy();

    fireEvent.click(screen.getByText('截图.png'));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('截图.png')).toBeTruthy();
    // 图片直接走内联地址
    expect(dialog.querySelector('img')?.getAttribute('src')).toBe(
      '/api/bpm-server/files/12/content?inline=true',
    );
    expect(within(dialog).getByRole('button', { name: /下载/ })).toBeTruthy();
  });

  it('浏览器渲染不了的类型（xlsx）点击后直接下载，不弹框', () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    renderSchema(
      { attachments: [{ uid: '20', name: '台账.xlsx', id: '20', size: 1024 }] },
      true,
    );
    fireEvent.click(screen.getByText('台账.xlsx'));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(click).toHaveBeenCalledTimes(1);
    const anchor = click.mock.instances[0] as unknown as HTMLAnchorElement;
    expect(anchor.getAttribute('href')).toBe(
      '/api/bpm-server/files/20/content',
    );

    click.mockRestore();
  });
});
