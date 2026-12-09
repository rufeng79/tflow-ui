import type { Request, Response } from 'express';
import { waitTime } from './utils';

type DepartmentRow = {
  id: number;
  parentId: number;
  deptName: string;
  deptCode: string;
  sort: number;
  leaderUserId?: number;
  leaderUserName?: string;
  createBy: number;
  createByName: string;
  updateBy: number;
  updateByName: string;
  createTime: string;
  updateTime: string;
};

type DepartmentTreeNode = DepartmentRow & { children: DepartmentTreeNode[] };

const buildTree = (rows: DepartmentRow[]): DepartmentTreeNode[] => {
  const byId = new Map<number, DepartmentTreeNode>();
  rows.forEach((r) => byId.set(r.id, { ...r, children: [] }));
  const roots: DepartmentTreeNode[] = [];
  byId.forEach((node) => {
    if (node.parentId === 0 || !byId.has(node.parentId)) {
      roots.push(node);
    } else {
      byId.get(node.parentId)!.children.push(node);
    }
  });
  const sortRec = (list: DepartmentTreeNode[]) => {
    list.sort((a, b) => a.sort - b.sort || a.id - b.id);
    list.forEach((n) => sortRec(n.children));
  };
  sortRec(roots);
  return roots;
};

const seed: DepartmentRow[] = [
  {
    id: 1,
    parentId: 0,
    deptName: '总公司',
    deptCode: 'ROOT',
    sort: 1,
    leaderUserId: 1,
    leaderUserName: 'admin',
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'system',
    createTime: '2026-01-01T09:00:00+08:00',
    updateTime: '2026-08-01T09:00:00+08:00',
  },
  {
    id: 2,
    parentId: 1,
    deptName: '研发中心',
    deptCode: 'RND',
    sort: 1,
    leaderUserId: 3,
    leaderUserName: 'zhangsan',
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-02-15T10:30:00+08:00',
    updateTime: '2026-08-02T10:30:00+08:00',
  },
  {
    id: 3,
    parentId: 1,
    deptName: '综合部',
    deptCode: 'ADMIN',
    sort: 2,
    leaderUserId: 4,
    leaderUserName: 'lisi',
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-03-10T14:20:00+08:00',
    updateTime: '2026-08-03T14:20:00+08:00',
  },
  {
    id: 4,
    parentId: 2,
    deptName: '前端组',
    deptCode: 'RND_FE',
    sort: 1,
    leaderUserId: 5,
    leaderUserName: 'wangwu',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-04-05T11:15:00+08:00',
    updateTime: '2026-08-03T11:15:00+08:00',
  },
  {
    id: 5,
    parentId: 2,
    deptName: '后端组',
    deptCode: 'RND_BE',
    sort: 2,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-05-20T16:45:00+08:00',
    updateTime: '2026-08-04T16:45:00+08:00',
  },
  {
    id: 6,
    parentId: 2,
    deptName: '设计组',
    deptCode: 'RND_DESIGN',
    sort: 3,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-06-01T08:30:00+08:00',
    updateTime: '2026-08-04T08:30:00+08:00',
  },
  {
    id: 7,
    parentId: 3,
    deptName: '人力资源组',
    deptCode: 'HR',
    sort: 1,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-07-01T10:00:00+08:00',
    updateTime: '2026-08-05T10:00:00+08:00',
  },
];

const store: DepartmentRow[] = [...seed];

let nextId = store.reduce((max, r) => Math.max(max, r.id), 0) + 1;
const newId = () => nextId++;

const error = (res: Response, code: string, msg: string) => {
  res.send({ success: false, errorCode: code, errorMessage: msg, showType: 2 });
};

export default {
  /** GET /api/department/:id — 详情 */
  'GET /api/department/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = store.find((r) => r.id === id);
    if (!row) {
      error(res, 'DEPT-404', '部门不存在');
      return;
    }
    res.send({ success: true, data: row });
  },

  /** GET /api/departments/tree — 部门树（不分页） */
  'GET /api/departments/tree': async (_req: Request, res: Response) => {
    await waitTime(180);
    res.send({ success: true, data: buildTree(store) });
  },

  /** POST /api/department — 新建 */
  'POST /api/department': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as Partial<DepartmentRow>;
    if (!body.deptName || !body.deptCode) {
      error(res, 'DEPT-400', '部门名称和编码不能为空');
      return;
    }
    if (store.some((r) => r.deptCode === body.deptCode)) {
      error(res, 'DEPT-409', '部门编码已存在');
      return;
    }
    if (
      body.parentId !== undefined &&
      body.parentId !== 0 &&
      !store.find((r) => r.id === body.parentId)
    ) {
      error(res, 'DEPT-400', '父部门不存在');
      return;
    }
    const now = new Date().toISOString();
    const row: DepartmentRow = {
      id: newId(),
      parentId: body.parentId ?? 0,
      deptName: body.deptName,
      deptCode: body.deptCode,
      sort: body.sort ?? 0,
      leaderUserId: body.leaderUserId,
      leaderUserName: body.leaderUserName,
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

  /** PUT /api/department/:id — 更新 */
  'PUT /api/department/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = store.findIndex((r) => r.id === id);
    if (idx < 0) {
      error(res, 'DEPT-404', '部门不存在');
      return;
    }
    const body = req.body as Partial<DepartmentRow>;
    if (
      body.parentId !== undefined &&
      body.parentId !== 0 &&
      !store.find((r) => r.id === body.parentId)
    ) {
      error(res, 'DEPT-400', '父部门不存在');
      return;
    }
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

  /** DELETE /api/department/:id */
  'DELETE /api/department/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = store.findIndex((r) => r.id === id);
    if (idx < 0) {
      error(res, 'DEPT-404', '部门不存在');
      return;
    }
    if (store.some((r) => r.parentId === id)) {
      error(res, 'DEPT-409', '部门存在下级，无法删除');
      return;
    }
    const [removed] = store.splice(idx, 1);
    res.send({ success: true, data: removed });
  },
};