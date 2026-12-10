import type { Request, Response } from 'express';
import { waitTime } from './utils';

type RoleRow = {
  id: number;
  roleName: string;
  roleCode: string;
  description: string;
  status: number;
  createBy: number;
  createByName: string;
  updateBy: number;
  updateByName: string;
  createTime: string;
  updateTime: string;
};

const seed: RoleRow[] = [
  {
    id: 1,
    roleName: '超级管理员',
    roleCode: 'super_admin',
    description: '拥有系统全部权限',
    status: 1,
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'system',
    createTime: '2026-01-01T09:00:00+08:00',
    updateTime: '2026-08-01T09:00:00+08:00',
  },
  {
    id: 2,
    roleName: '普通管理员',
    roleCode: 'admin',
    description: '负责日常运营管理',
    status: 1,
    createBy: 1,
    createByName: 'system',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-02-15T10:30:00+08:00',
    updateTime: '2026-08-02T10:30:00+08:00',
  },
  {
    id: 3,
    roleName: '普通用户',
    roleCode: 'user',
    description: '只能查看基础页面',
    status: 1,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-03-10T14:20:00+08:00',
    updateTime: '2026-08-03T14:20:00+08:00',
  },
  {
    id: 4,
    roleName: '访客',
    roleCode: 'guest',
    description: '只读访客角色',
    status: 0,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-04-05T11:15:00+08:00',
    updateTime: '2026-08-03T11:15:00+08:00',
  },
  {
    id: 5,
    roleName: '审计员',
    roleCode: 'auditor',
    description: '查看日志和审计记录',
    status: 1,
    createBy: 1,
    createByName: 'admin',
    updateBy: 1,
    updateByName: 'admin',
    createTime: '2026-05-20T16:45:00+08:00',
    updateTime: '2026-08-04T16:45:00+08:00',
  },
];

const store: RoleRow[] = [...seed];

let nextId = store.reduce((max, r) => Math.max(max, r.id), 0) + 1;
const newId = () => nextId++;

export default {
  /** GET /api/roles — 分页 + 过滤 */
  'GET /api/roles': async (req: Request, res: Response) => {
    await waitTime(300);
    const {
      page = '1',
      size = '10',
      roleName,
      roleCode,
      status,
    } = req.query as Record<string, string>;
    const p = Number(page);
    const s = Number(size);

    let rows = store;
    if (roleName) rows = rows.filter((r) => r.roleName.includes(roleName));
    if (roleCode) rows = rows.filter((r) => r.roleCode.includes(roleCode));
    if (status !== undefined && status !== '') {
      rows = rows.filter((r) => String(r.status) === String(status));
    }

    const total = rows.length;
    const start = (p - 1) * s;
    const list = rows.slice(start, start + s);

    res.send({ success: true, data: { list, page: p, size: s, total } });
  },

  /** GET /api/role/:id */
  'GET /api/role/:id': (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const row = store.find((r) => r.id === id);
    if (!row) {
      res.send({
        success: false,
        errorCode: 'ROLE-404',
        errorMessage: '角色不存在',
        showType: 2,
      });
      return;
    }
    res.send({ success: true, data: row });
  },

  /** POST /api/role — 新建 */
  'POST /api/role': async (req: Request, res: Response) => {
    await waitTime(300);
    const body = req.body as Partial<RoleRow>;
    if (!body.roleName || !body.roleCode) {
      res.send({
        success: false,
        errorCode: 'ROLE-400',
        errorMessage: '角色名称和角色编码不能为空',
        showType: 2,
      });
      return;
    }
    if (store.some((r) => r.roleCode === body.roleCode)) {
      res.send({
        success: false,
        errorCode: 'ROLE-409',
        errorMessage: '角色编码已存在',
        showType: 2,
      });
      return;
    }
    const now = new Date().toISOString();
    const row: RoleRow = {
      id: newId(),
      roleName: body.roleName,
      roleCode: body.roleCode,
      description: body.description ?? '',
      status: body.status ?? 1,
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

  /** PUT /api/role/:id — 更新 */
  'PUT /api/role/:id': async (req: Request, res: Response) => {
    await waitTime(300);
    const id = Number(req.params.id);
    const idx = store.findIndex((r) => r.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'ROLE-404',
        errorMessage: '角色不存在',
        showType: 2,
      });
      return;
    }
    const body = req.body as Partial<RoleRow>;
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

  /** DELETE /api/role/:id */
  'DELETE /api/role/:id': async (req: Request, res: Response) => {
    await waitTime(300);
    const id = Number(req.params.id);
    const idx = store.findIndex((r) => r.id === id);
    if (idx < 0) {
      res.send({
        success: false,
        errorCode: 'ROLE-404',
        errorMessage: '角色不存在',
        showType: 2,
      });
      return;
    }
    const [removed] = store.splice(idx, 1);
    res.send({ success: true, data: removed });
  },
};