import type { IFormLayoutProps } from '@formily/antd-v5';
import {
  ArrayCards,
  ArrayTable,
  Cascader,
  Checkbox,
  DatePicker,
  Editable,
  Form,
  FormButtonGroup,
  FormCollapse,
  FormGrid,
  FormItem,
  FormLayout,
  FormStep,
  FormTab,
  Input,
  NumberPicker,
  Password,
  PreviewText,
  Radio,
  Reset,
  Select,
  Space,
  Submit,
  Switch,
  TimePicker,
  Transfer,
  TreeSelect,
} from '@formily/antd-v5';
import type { Form as FormInstance } from '@formily/core';
import { createForm } from '@formily/core';
import type { ISchema } from '@formily/react';
import { createSchemaField } from '@formily/react';
import { useIntl } from '@umijs/max';
import { Card, Rate, Slider } from 'antd';
import React, { forwardRef, useImperativeHandle, useMemo } from 'react';
import { Upload } from './Upload';
import { syncValidateLanguage } from './validateLocale';

/**
 * 静态文本组件（设计器里的「文本」字段）。
 *
 * 与 qiankun-form-designer 的 Text 组件保持一致：按 mode 渲染成不同标签，
 * 文案取 value（表单值）或 content（设计器里写死的内容）。
 */
const Text: React.FC<{
  value?: string;
  content?: string;
  mode?: 'normal' | 'h1' | 'h2' | 'h3' | 'p';
}> = ({ value, mode, content, ...props }) => {
  const tagName = mode === 'normal' || !mode ? 'div' : mode;
  return React.createElement(tagName, props, value || content);
};

/**
 * SchemaField 组件表。
 *
 * 这里的组件名必须与表单设计器（qiankun-form-designer）产出的 `x-component` 一一对应，
 * 少注册一个就会在运行时抛「找不到组件」。
 * `Input.TextArea` / `Radio.Group` 这类带点的名字靠组件对象上的子属性解析，
 * 所以注册的是 `Input` / `Radio` 本身。
 *
 * `Upload` 换成 ./Upload 里的自定义实现（`Upload` + `Upload.Dragger`）：
 * 设计器产出的 Upload 只带 action，直接渲染会绕过鉴权自己发 XHR，
 * 这里统一走 `POST /api/bpm-server/files`，字段值是 `{ id, name, url, size }` 这类可 JSON 化的附件引用。
 */
const SchemaField = createSchemaField({
  components: {
    ArrayCards,
    ArrayTable,
    Card,
    Cascader,
    Checkbox,
    DatePicker,
    Editable,
    FormButtonGroup,
    FormCollapse,
    FormGrid,
    FormItem,
    FormLayout,
    FormStep,
    FormTab,
    Input,
    NumberPicker,
    Password,
    PreviewText,
    Radio,
    Rate,
    Reset,
    Select,
    Slider,
    Space,
    Submit,
    Switch,
    Text,
    TimePicker,
    Transfer,
    TreeSelect,
    Upload,
  },
});

export type FormilyFormRef = FormInstance;

type FormilyFormProps = {
  /** 表单设计器产出的 ISchema */
  schema: ISchema;
  /** 表单布局属性（设计器 Form 节点产出：labelCol / wrapperCol / layout ...） */
  formProps?: Partial<IFormLayoutProps>;
  /**
   * 只读预览：schema 原样渲染，但所有输入组件换成 `PreviewText` 展示。
   * 用于审批页的历史节点快照，避免另写一套只读 DTO。
   */
  readPretty?: boolean;
  /** 只读/预填值；仅在内部自建表单实例时生效 */
  initialValues?: Record<string, unknown>;
  /**
   * 受控表单实例。
   *
   * 审批页需要在表单外部校验并取值（提交按钮在右侧面板），由父组件
   * 用 `createForm()` 建好传进来；不传时组件内部自建一个。
   */
  form?: FormInstance;
};

/**
 * 按 formily schema 渲染表单。
 *
 * 设计器产出的是 formily 结构（`type/properties/x-component`），
 * 与 ProComponents 的 `fields/columns` 完全不同，必须用 formily 渲染。
 */
const FormilyForm = forwardRef<FormilyFormRef, FormilyFormProps>(
  ({ schema, formProps, readPretty = false, initialValues, form }, ref) => {
    const intl = useIntl();
    // formily 的校验提示默认走 en-US（`The field value is required`），
    // 这里跟着应用语言切换；切换语言时 useIntl 会触发重渲染，重新同步一次即可。
    syncValidateLanguage(intl.locale);

    // 自建实例只在挂载时创建一次。readPretty / initialValues 在这两个场景里
    // 都是挂载即确定（历史快照、发起表单），换数据时父组件用 key 重挂即可。
    const ownForm = useMemo(
      () =>
        createForm({
          validateFirst: true,
          readPretty,
          values: initialValues,
        }),
      [],
    );
    const instance = form ?? ownForm;

    useImperativeHandle(ref, () => instance, [instance]);

    return (
      // 只读态空值统一显示「-」，避免 formily 默认的 N/A 混进中文界面
      <Form form={instance} previewTextPlaceholder="-" {...formProps}>
        <SchemaField schema={schema} />
      </Form>
    );
  },
);

export default FormilyForm;
