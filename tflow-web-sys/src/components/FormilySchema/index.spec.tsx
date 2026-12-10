import type { Field, Form } from '@formily/core';
import { createForm } from '@formily/core';
import type { ISchema } from '@formily/react';
import { act, render } from '@testing-library/react';
import { App } from 'antd';
import { describe, expect, it, vi } from 'vitest';
import FormilyForm from './index';

const intlState = vi.hoisted(() => ({ locale: 'zh-CN' }));

// 表单只用到 intl.locale 来同步 formily 的校验语言
vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    locale: intlState.locale,
    formatMessage: ({ defaultMessage }: { defaultMessage?: string }) =>
      defaultMessage ?? '',
  }),
}));

const schema: ISchema = {
  type: 'object',
  properties: {
    name: {
      type: 'string',
      title: '姓名',
      required: true,
      'x-decorator': 'FormItem',
      'x-component': 'Input',
    },
  },
};

const renderForm = () => {
  const form = createForm({ validateFirst: true });
  const view = render(
    <App>
      <FormilyForm schema={schema} form={form} />
    </App>,
  );
  return { form, view };
};

/** 当前字段上的校验错误文案 */
const fieldErrors = (form: Form) =>
  (form.query('name').take() as Field).selfErrors;

describe('FormilyForm 校验文案', () => {
  it('必填提示跟随当前语言，切换语言后重新校验也是新语言', async () => {
    intlState.locale = 'zh-CN';
    const { form, view } = renderForm();

    // 校验会写回 field.errors，得包在 act 里才是同步的
    await act(async () => {
      await form.validate().catch(() => {});
    });
    expect(fieldErrors(form)).toEqual(['该字段是必填字段']);

    intlState.locale = 'en-US';
    view.rerender(
      <App>
        <FormilyForm schema={schema} form={form} />
      </App>,
    );

    await act(async () => {
      await form.validate().catch(() => {});
    });
    expect(fieldErrors(form)).toEqual(['The field value is required']);

    view.unmount();
  });
});
