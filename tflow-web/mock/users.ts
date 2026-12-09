import type { Request, Response } from 'express';
import { waitTime } from './utils';

type UserRow = {
  id: number;
  username: string;
  email: string;
  phone?: string;
  status: number;
  deptId?: number;
  deptName?: string;
  leaderUserId?: number;
  leaderUserName?: string;
  createBy: number;
  createByName: string;
  updateBy: number;
  updateByName: string;
  createTime: string;
  updateTime: string;
};

const seed: UserRow[] = [
  {
    id: 1,
    username: 'admin',
    email: 'admin@tjava.local',
    phone: '13800138000',
    status: 1,
    deptId: 1,
    deptName: '总公司',
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'system',
    createTime: '2026-01-01T09:00:00+08:00',
    updateTime: '2026-08-01T09:00:00+08:00',
  },
  {
    id: 2,
    username: 'user',
    email: 'user@tjava.local',
    phone: '13800138001',
    status: 1,
    deptId: 1,
    deptName: '总公司',
    leaderUserId: 1,
    leaderUserName: 'admin',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-02-15T10:30:00+08:00',
    updateTime: '2026-08-02T10:30:00+08:00',
  },
  {
    id: 3,
    username: 'zhangsan',
    email: 'zhangsan@tjava.local',
    phone: '13800138002',
    status: 1,
    deptId: 2,
    deptName: '研发中心',
    leaderUserId: 1,
    leaderUserName: 'admin',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-03-10T14:20:00+08:00',
    updateTime: '2026-08-03T14:20:00+08:00',
  },
  {
    id: 4,
    username: 'lisi',
    email: 'lisi@tjava.local',
    phone: '13800138003',
    status: 0,
    deptId: 3,
    deptName: '综合部',
    leaderUserId: 1,
    leaderUserName: 'admin',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-04-05T11:15:00+08:00',
    updateTime: '2026-08-03T11:15:00+08:00',
  },
  {
    id: 5,
    username: 'wangwu',
    email: 'wangwu@tjava.local',
    phone: '13800138004',
    status: 1,
    deptId: 4,
    deptName: '前端组',
    leaderUserId: 3,
    leaderUserName: 'zhangsan',
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-05-20T16:45:00+08:00',
    updateTime: '2026-08-04T16:45:00+08:00',
  },
];

const store: UserRow[] = [...seed];

let nextId = store.reduce((max, u) => Math.max(max, u.id), 0) + 1;
const newId = () => nextId++;

export default {
  /** GET /api/users — 分页 + 过滤 */
  'GET /api/users': async (req: Request, res: Response) => {
    await waitTime(300);
    const {
      page = '1',
      size = '10',
      username,
      email,
      phone,
      status,
      deptId,
      leaderUserId,
    } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);

    let rows = store;
    if (username) rows = rows.filter((u) => u.username.includes(username));
    if (email) rows = rows.filter((u) => u.email.includes(email));
    if (phone) rows = rows.filter((u) => u.phone?.includes(phone));
    if (status !== undefined && status !== '') {
      rows = rows.filter((u) => String(u.status) === String(status));
    }
    if (deptId !== undefined && deptId !== '') {
      rows = rows.filter((u) => String(u.deptId) === String(deptId));
    }
    if (leaderUserId !== undefined && leaderUserId !== '') {
      rows = rows.filter((u) => String(u.leaderUserId) === String(leaderUserId));
    }

    const total = rows.length;
    const start = (p - 1) * s;
    const list = rows.slice(start, start + s);

    res.send({ success: true, data: { list, page: p, size: s, total } });
  },

  /** GET /api/users/search — 按 username 做左模糊匹配（用于下拉搜索） */
  'GET /api/users/search': async (req: Request, res: Response) => {
    await waitTime(180);
    const { username = '' } = req.query as Record<string, string>;
    const kw = String(username).toLowerCase();
    // 左模糊；空关键词返回全部启用用户（ProFormSelect 首次挂载时用空 kw 拉初始选项）
    const list = store.filter((u) => {
      if (u.status !== 1) return false;
      return kw ? u.username.toLowerCase().startsWith(kw) : true;
    });
    res.send({ success: true, data: list });
  },

  /** GET /api/user/:id */
  'GET /api/user/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = store.find((u) => u.id === id);
    if (!row) {
      res.send({
        success: false,
        errorCode: 'USER-404',
        errorMessage: '用户不存在',
        showType: 2,
      });
      return;
    }
    res.send({ success: true, data: row });
  },

  /** POST /api/user — 新建 */
  'POST /api/user': async (req: Request, res: Response) => {
    await waitTime(300);
    const body = req.body as Partial<UserRow>;
    if (!body.username || !body.email) {
      res.send({
        success: false,
        errorCode: 'USER-400',
        errorMessage: '用户名和邮箱不能为空',
        showType: 2,
      });
      return;
    }
    if (store.some((u) => u.username === body.username)) {
      res.send({
        success: false,
        errorCode: 'USER-409',
        errorMessage: '用户名已存在',
        showType: 2,
      });
      return;
    }
    if (store.some((u) => u.email === body.email)) {
      res.send({
        success: false,
        errorCode: 'USER-409',
        errorMessage: '邮箱已存在',
        showType: 2,
      });
      return;
    }
    const now = new Date().toISOString();
    const row: UserRow = {
      id: newId(),
      username: body.username,
      email: body.email,
      phone: body.phone,
      status: body.status ?? 1,
      deptId: body.deptId,
      deptName: body.deptName,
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

  /** PUT /api/user/:id — 更新 */
  'PUT /api/user/:id': async (req: Request, res: Response) => {
    await waitTime(300);
    const id = Number(req.params.id);
    const idx = store.findIndex((u) => u.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'USER-404',
        errorMessage: '用户不存在',
        showType: 2,
      });
      return;
    }
    const body = req.body as Partial<UserRow>;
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

  /** DELETE /api/user/:id */
  'DELETE /api/user/:id': async (req: Request, res: Response) => {
    await waitTime(300);
    const id = Number(req.params.id);
    const idx = store.findIndex((u) => u.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'USER-404',
        errorMessage: '用户不存在',
        showType: 2,
      });
      return;
    }
    const [removed] = store.splice(idx, 1);
    res.send({ success: true, data: removed });
  },
};