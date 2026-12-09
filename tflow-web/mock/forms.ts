import type { Request, Response } from 'express';
import { waitTime } from './utils';

/**
 * 流程版本下的"表单"列表。
 *
 * 一个 FlowVersion 可以挂多个表单（如请假流程有"申请单""审批意见单"）；
 * 当前仅承载元数据，schema 由表单设计器维护（本次未持久化）。
 */

type FormItemRow = {
  id: number;
  formKey: string;
  name: string;
  description?: string;
  flowId: number;
  versionId: number;
  formSchema?: string;
  createBy: number;
  createByName: string;
  updateBy: number;
  updateByName: string;
  createTime: string;
  updateTime: string;
};

/**
 * 费用报销单已有的表单 schema（设计器加载时的初始值）。
 *
 * 这里的结构与表单设计器（qiankun-form-designer）保存的产物一致：
 * `{ form: 表单布局属性, schema: formily ISchema }`。
 */
const EXPENSE_FORM_SCHEMA = {
  form: {
    labelCol: 6,
    wrapperCol: 12,
    layout: 'vertical',
  },
  schema: {
    type: 'object',
    properties: {
      applicant: {
        type: 'string',
        title: '申请人',
        'x-decorator': 'FormItem',
        'x-component': 'Input',
        'x-component-props': { placeholder: '请输入申请人姓名' },
        'x-validator': [{ triggerType: 'onInput', required: true }],
        name: 'applicant',
      },
      amount: {
        type: 'number',
        title: '报销金额',
        'x-decorator': 'FormItem',
        'x-component': 'NumberPicker',
        'x-component-props': { placeholder: '请输入报销金额' },
        'x-validator': [{ triggerType: 'onInput', required: true }],
        name: 'amount',
      },
      reason: {
        type: 'string',
        title: '报销事由',
        'x-decorator': 'FormItem',
        'x-component': 'Input.TextArea',
        'x-component-props': { placeholder: '请输入报销事由', rows: 3 },
        'x-validator': [{ triggerType: 'onInput', required: true }],
        name: 'reason',
      },
    },
  },
};

/**
 * 请假申请单的表单 schema（版本 10 的初始表单）。
 *
 * 结构与设计器保存的产物一致：`{ form: 表单布局属性, schema: formily ISchema }`。
 * 字段名与 runtime mock 里的审批表单保持一致，实例详情页才能正确回显。
 */
const LEAVE_REQUEST_FORM_SCHEMA = {
  form: {
    labelCol: 6,
    wrapperCol: 12,
    layout: 'vertical',
  },
  schema: {
    type: 'object',
    properties: {
      applicant: {
        type: 'string',
        title: '申请人',
        'x-decorator': 'FormItem',
        'x-component': 'Input',
        'x-component-props': { placeholder: '请输入申请人姓名' },
        'x-validator': [{ triggerType: 'onInput', required: true }],
        name: 'applicant',
      },
      days: {
        type: 'number',
        title: '请假天数',
        'x-decorator': 'FormItem',
        'x-component': 'NumberPicker',
        'x-component-props': { placeholder: '请输入天数' },
        'x-validator': [{ triggerType: 'onInput', required: true }],
        name: 'days',
      },
      reason: {
        type: 'string',
        title: '请假事由',
        'x-decorator': 'FormItem',
        'x-component': 'Input.TextArea',
        'x-component-props': { placeholder: '请输入事由', rows: 3 },
        'x-validator': [{ triggerType: 'onInput', required: true }],
        name: 'reason',
      },
    },
  },
};

/** 内存数据 */
let nextId = 4;
const forms: FormItemRow[] = [
  {
    id: 1,
    formKey: 'leave_request',
    name: '请假申请单',
    description: '员工提交请假的申请表单',
    flowId: 1,
    versionId: 10,
    formSchema: JSON.stringify(LEAVE_REQUEST_FORM_SCHEMA, null, 2),
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-08-10T10:00:00+08:00',
    updateTime: '2026-08-10T10:00:00+08:00',
  },
  {
    id: 2,
    formKey: 'leave_approval_opinion',
    name: '审批意见单',
    description: '主管审批时填写的意见',
    flowId: 1,
    versionId: 10,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-08-11T11:00:00+08:00',
    updateTime: '2026-08-12T15:00:00+08:00',
  },
  {
    id: 3,
    formKey: 'expense_form',
    name: '费用报销单',
    description: '员工提交报销的申请表单',
    flowId: 2,
    versionId: 21,
    formSchema: JSON.stringify(EXPENSE_FORM_SCHEMA, null, 2),
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-08-12T09:00:00+08:00',
    updateTime: '2026-08-12T09:00:00+08:00',
  },
];

/** 某流程某版本下的表单（供流程 mock 校验「初始表单属于当前版本」） */
export const listFormsByVersion = (flowId: number, versionId: number) =>
  forms.filter((f) => f.flowId === flowId && f.versionId === versionId);

export default {
  /** GET /api/bpm-server/flow/:flowId/version/:versionId/forms — 列出指定版本下的表单 */
  'GET /api/bpm-server/flow/:flowId/version/:versionId/forms': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(220);
    const { flowId, versionId } = req.params as {
      flowId: string;
      versionId: string;
    };
    const { page = '1', size = '10' } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);
    const rows = forms.filter(
      (f) =>
        String(f.versionId) === versionId && String(f.flowId) === flowId,
    );
    const total = rows.length;
    const start = (p - 1) * s;
    const list = rows.slice(start, start + s);
    res.send({ success: true, data: { list, page: p, size: s, total } });
  },

  /** GET /api/bpm-server/flow/:flowId/version/:versionId/forms/all — 全量表单列表（不分页） */
  'GET /api/bpm-server/flow/:flowId/version/:versionId/forms/all': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(220);
    const { flowId, versionId } = req.params as {
      flowId: string;
      versionId: string;
    };
    const list = forms.filter(
      (f) =>
        String(f.versionId) === versionId && String(f.flowId) === flowId,
    );
    res.send({ success: true, data: list });
  },

  /** GET /api/form/:id — 表单详情 */
  'GET /api/form/:id': (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const found = forms.find((f) => String(f.id) === id);
    if (!found) {
      res.send({ success: false, data: undefined });
      return;
    }
    res.send({ success: true, data: found });
  },

  /** POST /api/bpm-server/flow/:flowId/version/:versionId/form — 在指定版本下创建表单 */
  'POST /api/bpm-server/flow/:flowId/version/:versionId/form': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(300);
    const { flowId, versionId } = req.params as {
      flowId: string;
      versionId: string;
    };
    const { formKey, name, description } = req.body as {
      formKey: string;
      name: string;
      description?: string;
    };
    const now = new Date().toISOString();
    const newRow: FormItemRow = {
      id: nextId++,
      formKey,
      name,
      description,
      flowId: Number(flowId),
      versionId: Number(versionId),
      createBy: 1,
      createByName: 'admin',
      updateBy: 1,
      updateByName: 'admin',
      createTime: now,
      updateTime: now,
    };
    forms.push(newRow);
    res.send({ success: true, data: newRow });
  },

  /** PUT /api/form/:id — 更新表单元数据 */
  'PUT /api/form/:id': async (req: Request, res: Response) => {
    await waitTime(300);
    const { id } = req.params as { id: string };
    const idx = forms.findIndex((f) => String(f.id) === id);
    if (idx < 0) {
      res.send({ success: false, data: undefined });
      return;
    }
    const { formKey, name, description } = req.body as {
      formKey?: string;
      name?: string;
      description?: string;
    };
    const prev = forms[idx];
    const updated: FormItemRow = {
      ...prev,
      ...(formKey !== undefined ? { formKey } : {}),
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
      updateTime: new Date().toISOString(),
    };
    forms[idx] = updated;
    res.send({ success: true, data: updated });
  },

  /** DELETE /api/form/:id — 删除表单 */
  'DELETE /api/form/:id': async (req: Request, res: Response) => {
    await waitTime(220);
    const { id } = req.params as { id: string };
    const idx = forms.findIndex((f) => String(f.id) === id);
    if (idx < 0) {
      res.send({ success: false, data: undefined });
      return;
    }
    forms.splice(idx, 1);
    res.send({ success: true, data: undefined });
  },

  /** PUT /api/form/:id/schema — 保存表单设计器产出的设计属性（仅 id + type/fields/steps/layout/column） */
  'PUT /api/form/:id/schema': async (req: Request, res: Response) => {
    await waitTime(300);
    const { id } = req.params as { id: string };
    const idx = forms.findIndex((f) => String(f.id) === id);
    if (idx < 0) {
      res.send({ success: false, errorMessage: '表单不存在', showType: 2 });
      return;
    }
    const schema = req.body;
    if (!schema || typeof schema !== 'object') {
      res.send({ success: false, errorMessage: 'schema 必须为对象', showType: 2 });
      return;
    }
    if (schema.id !== undefined && String(schema.id) !== id) {
      res.send({
        success: false,
        errorMessage: 'schema.id 必须与 URL :id 一致',
        showType: 2,
      });
      return;
    }
    const now = new Date().toISOString();
    forms[idx] = {
      ...forms[idx],
      formSchema: JSON.stringify({ ...schema, id }, null, 2),
      updateBy: 1,
      updateByName: 'admin',
      updateTime: now,
    };
    res.send({ success: true, data: forms[idx] });
  },
};