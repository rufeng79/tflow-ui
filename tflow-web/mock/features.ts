import type { Request, Response } from 'express';
import { waitTime } from './utils';

type BizFunctionRow = {
  id: number;
  bizGroupId: number;
  functionCode: string;
  functionName: string;
  createBy: number;
  createByName: string;
  updateBy: number;
  updateByName: string;
  createTime: string;
  updateTime: string;
};

const seed: BizFunctionRow[] = [
  {
    id: 1,
    bizGroupId: 1,
    functionCode: 'user:query',
    functionName: '用户查询',
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-01-01T09:00:00+08:00',
    updateTime: '2026-08-01T09:00:00+08:00',
  },
  {
    id: 2,
    bizGroupId: 1,
    functionCode: 'role:manage',
    functionName: '角色管理',
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-02-15T10:30:00+08:00',
    updateTime: '2026-08-02T10:30:00+08:00',
  },
  {
    id: 3,
    bizGroupId: 2,
    functionCode: 'article:publish',
    functionName: '文章发布',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-03-10T14:20:00+08:00',
    updateTime: '2026-08-03T14:20:00+08:00',
  },
  {
    id: 4,
    bizGroupId: 2,
    functionCode: 'comment:review',
    functionName: '评论审核',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-04-05T11:15:00+08:00',
    updateTime: '2026-08-03T11:15:00+08:00',
  },
  {
    id: 5,
    bizGroupId: 3,
    functionCode: 'data:dashboard',
    functionName: '数据看板',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-05-20T16:45:00+08:00',
    updateTime: '2026-08-04T16:45:00+08:00',
  },
];

const store: BizFunctionRow[] = [...seed];

let nextId = store.reduce((max, f) => Math.max(max, f.id), 0) + 1;
const newId = () => nextId++;

export default {
  /** GET /api/biz-functions — 分页 + 过滤 */
  'GET /api/biz-functions': async (req: Request, res: Response) => {
    await waitTime(200);
    const {
      page = '1',
      size = '10',
      functionName,
      functionCode,
      bizGroupId,
    } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);

    let rows = store;
    if (functionName)
      rows = rows.filter((f) => f.functionName.includes(functionName));
    if (functionCode)
      rows = rows.filter((f) => f.functionCode.includes(functionCode));
    if (bizGroupId !== undefined && bizGroupId !== '') {
      rows = rows.filter((f) => String(f.bizGroupId) === String(bizGroupId));
    }

    const total = rows.length;
    const start = (p - 1) * s;
    const list = rows.slice(start, start + s);

    res.send({ success: true, data: { list, page: p, size: s, total } });
  },

  /** GET /api/biz-functions/all — 列出全部业务功能（不分页） */
  'GET /api/biz-functions/all': async (req: Request, res: Response) => {
    await waitTime(150);
    res.send({ success: true, data: [...store] });
  },

  /** GET /api/biz-function/:id */
  'GET /api/biz-function/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = store.find((f) => f.id === id);
    if (!row) {
      res.send({
        success: false,
        errorCode: 'BF-404',
        errorMessage: '业务功能不存在',
        showType: 2,
      });
      return;
    }
    res.send({ success: true, data: row });
  },

  /** POST /api/biz-function — 新建 */
  'POST /api/biz-function': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as Partial<BizFunctionRow>;
    if (
      !body.functionName ||
      !body.functionCode ||
      body.bizGroupId === undefined
    ) {
      res.send({
        success: false,
        errorCode: 'BF-400',
        errorMessage: '业务功能名称、编码和所属业务组不能为空',
        showType: 2,
      });
      return;
    }
    if (store.some((f) => f.functionCode === body.functionCode)) {
      res.send({
        success: false,
        errorCode: 'BF-409',
        errorMessage: '业务功能编码已存在',
        showType: 2,
      });
      return;
    }
    const now = new Date().toISOString();
    const row: BizFunctionRow = {
      id: newId(),
      bizGroupId: body.bizGroupId,
      functionCode: body.functionCode,
      functionName: body.functionName,
      createBy: 1,
      createByName: 'admin',
      updateBy: 1,
      updateByName: 'admin',
      createTime: now,
      updateTime: now,
    };
    store.unshift(row);
    res.send({ success: true, data: row });
  },

  /** PUT /api/biz-function/:id — 更新 */
  'PUT /api/biz-function/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = store.findIndex((f) => f.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'BF-404',
        errorMessage: '业务功能不存在',
        showType: 2,
      });
      return;
    }
    const body = req.body as Partial<BizFunctionRow>;
    store[idx] = {
      ...store[idx],
      ...body,
      id: store[idx].id,
      updateBy: 1,
      updateByName: 'admin',
      updateTime: new Date().toISOString(),
    };
    res.send({ success: true, data: store[idx] });
  },

  /** DELETE /api/biz-function/:id */
  'DELETE /api/biz-function/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = store.findIndex((f) => f.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'BF-404',
        errorMessage: '业务功能不存在',
        showType: 2,
      });
      return;
    }
    const [removed] = store.splice(idx, 1);
    res.send({ success: true, data: removed });
  },
};
