import { useIntl } from '@umijs/max';
import { createForm } from '@formily/core';
import { Empty } from 'antd';
import { useMemo } from 'react';
import FormilyForm from '@/components/FormilySchema';
import { hasSchemaFields, parseFormSchema } from './schemaUtils';

type Props = {
  /** 该节点的 formSchema（JSON 字符串，formily 结构） */
  formSchema?: string | null;
  /** 该节点提交的变量快照 */
  variables?: Record<string, unknown>;
};

/**
 * 只读快照的布局：**不使用**设计器的 `labelCol / wrapperCol`。
 *
 * 设计器那套横向栅格是给「填写」用的，标签列占掉 1/4 宽、控件再占一半，
 * 渲染成只读时整块内容会明显右移、右侧还空一大片。只读改成竖直排列，
 * 标签在上、值在下，一律靠左，长标签也不会被栅格宽度挤断。
 */
const READONLY_LAYOUT = {
  // layout: 'vertical' as const,
  // labelAlign: 'left' as const,
  // // 竖直排列时标签后的冒号是多余的
  // colon: false,
};

/**
 * 已提交节点的表单只读渲染。
 *
 * schema 是 formily 结构，直接交给 formily 渲染，用 `readPretty` 模式把
 * 输入组件换成 `PreviewText` —— 与设计器预览态一致，不需要另写一套只读组件。
 */
const NodeFormHistory: React.FC<Props> = ({ formSchema, variables }) => {
  const intl = useIntl();
  const parsed = useMemo(() => parseFormSchema(formSchema), [formSchema]);

  // 快照数据变了要重建表单实例（readPretty 的取值在挂载时一次性灌入）
  const valuesKey = useMemo(() => JSON.stringify(variables ?? {}), [variables]);

  const form = useMemo(
    () => createForm({ readPretty: true, values: JSON.parse(valuesKey) }),
    [valuesKey],
  );

  if (!parsed || !hasSchemaFields(parsed.schema)) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={intl.formatMessage({
          id: 'pages.nodeFormHistory.noForm',
          defaultMessage: '该节点未配置表单',
        })}
      />
    );
  }

  return (
    <FormilyForm
      form={form}
      schema={parsed.schema}
      formProps={READONLY_LAYOUT}
      readPretty
    />
  );
};

export default NodeFormHistory;
