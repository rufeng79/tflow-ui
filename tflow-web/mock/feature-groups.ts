import type { Request, Response } from 'express';
import { waitTime } from './utils';

type BizGroupRow = {
  id: number;
  groupCode: string;
  groupName: string;
  createBy: number;
  createByName: string;
  updateBy: number;
  updateByName: string;
  createTime: string;
  updateTime: string;
};

const seed: BizGroupRow[] = [
  {
    id: 1,
    groupCode: 'user_center',
    groupName: '用户中心',
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'system',
    createTime: '2026-01-01T09:00:00+08:00',
    updateTime: '2026-08-01T09:00:00+08:00',
  },
  {
    id: 2,
    groupCode: 'content_ops',
    groupName: '内容运营',
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-02-15T10:30:00+08:00',
    updateTime: '2026-08-02T10:30:00+08:00',
  },
  {
    id: 3,
    groupCode: 'data_analytics',
    groupName: '数据分析',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-03-10T14:20:00+08:00',
    updateTime: '2026-08-03T14:20:00+08:00',
  },
];

const store: BizGroupRow[] = [...seed];

let nextId = store.reduce((max, g) => Math.max(max, g.id), 0) + 1;
const newId = () => nextId++;

export default {
  /** GET /api/biz-groups — 分页 + 过滤 */
  'GET /api/biz-groups': async (req: Request, res: Response) => {
    await waitTime(200);
    const {
      page = '1',
      size = '10',
      groupName,
      groupCode,
    } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);

    let rows = store;
    if (groupName) rows = rows.filter((g) => g.groupName.includes(groupName));
    if (groupCode) rows = rows.filter((g) => g.groupCode.includes(groupCode));

    const total = rows.length;
    const start = (p - 1) * s;
    const list = rows.slice(start, start + s);

    res.send({ success: true, data: { list, page: p, size: s, total } });
  },

  /** GET /api/biz-groups/all — 列出全部业务组（不分页） */
  'GET /api/biz-groups/all': async (req: Request, res: Response) => {
    await waitTime(150);
    res.send({ success: true, data: [...store] });
  },

  /** GET /api/biz-group/:id */
  'GET /api/biz-group/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = store.find((g) => g.id === id);
    if (!row) {
      res.send({
        success: false,
        errorCode: 'BG-404',
        errorMessage: '业务组不存在',
        showType: 2,
      });
      return;
    }
    res.send({ success: true, data: row });
  },

  /** POST /api/biz-group — 新建 */
  'POST /api/biz-group': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as Partial<BizGroupRow>;
    if (!body.groupName || !body.groupCode) {
      res.send({
        success: false,
        errorCode: 'BG-400',
        errorMessage: '业务组名称和编码不能为空',
        showType: 2,
      });
      return;
    }
    if (store.some((g) => g.groupCode === body.groupCode)) {
      res.send({
        success: false,
        errorCode: 'BG-409',
        errorMessage: '业务组编码已存在',
        showType: 2,
      });
      return;
    }
    const now = new Date().toISOString();
    const row: BizGroupRow = {
      id: newId(),
      groupCode: body.groupCode,
      groupName: body.groupName,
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

  /** PUT /api/biz-group/:id — 更新 */
  'PUT /api/biz-group/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = store.findIndex((g) => g.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'BG-404',
        errorMessage: '业务组不存在',
        showType: 2,
      });
      return;
    }
    const body = req.body as Partial<BizGroupRow>;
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

  /** DELETE /api/biz-group/:id */
  'DELETE /api/biz-group/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = store.findIndex((g) => g.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'BG-404',
        errorMessage: '业务组不存在',
        showType: 2,
      });
      return;
    }
    const [removed] = store.splice(idx, 1);
    res.send({ success: true, data: removed });
  },
};
