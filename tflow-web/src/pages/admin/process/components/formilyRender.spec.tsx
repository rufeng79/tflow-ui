import { createForm } from '@formily/core';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import FormilyForm from '@/components/FormilySchema';
import NodeFormHistory from './NodeFormHistory';

const ADVICE = JSON.stringify({
  form: { labelCol: 6, wrapperCol: 12 },
  schema: {
    type: 'object',
    properties: {
      director_advice: {
        type: 'string',
        title: '直接主管意见',
        'x-decorator': 'FormItem',
        'x-component': 'Input.TextArea',
        'x-component-props': { rows: 3, placeholder: '请输入审批意见' },
      },
    },
  },
});

const REQUEST = JSON.stringify({
  form: { labelCol: 6, wrapperCol: 12 },
  schema: {
    type: 'object',
    properties: {
      applicant: {
        type: 'string',
        title: '申请人',
        required: true,
        'x-decorator': 'FormItem',
        'x-component': 'Input',
        'x-component-props': { placeholder: '请输入申请人姓名' },
      },
      reason: {
        type: 'string',
        title: '请假事由',
        'x-decorator': 'FormItem',
        'x-component': 'Input.TextArea',
      },
    },
  },
});

describe('审批页表单渲染（formily）', () => {
  it('只读快照渲染出 label 与值', async () => {
    render(
      <NodeFormHistory
        formSchema={ADVICE}
        variables={{ director_advice: '同意，注意交接' }}
      />,
    );
    await waitFor(() => {
      expect(screen.getByText('直接主管意见')).toBeInTheDocument();
    });
    expect(screen.getByText('同意，注意交接')).toBeInTheDocument();
  });

  it('旧版 ProComponents schema 降级为空态而不是崩溃', () => {
    render(
      <NodeFormHistory
        formSchema={JSON.stringify({ type: 'normal', fields: [] })}
      />,
    );
    expect(screen.getByText('该节点未配置表单')).toBeInTheDocument();
  });

  it('可编辑表单能渲染控件，且必填校验拦得住', async () => {
    const form = createForm({ validateFirst: true });
    render(
      <FormilyForm
        form={form}
        schema={JSON.parse(REQUEST).schema}
        formProps={JSON.parse(REQUEST).form}
      />,
    );
    await waitFor(() => {
      expect(
        screen.getByPlaceholderText('请输入申请人姓名'),
      ).toBeInTheDocument();
    });

    await expect(form.validate()).rejects.toBeTruthy();
    form.setValues({ applicant: '张三' });
    // 必填齐了应放行（validate 成功时 resolve，不抛错）
    let rejected = false;
    try {
      await form.validate();
    } catch {
      rejected = true;
    }
    expect(rejected).toBe(false);
    expect(form.values).toMatchObject({ applicant: '张三' });
  });
});
