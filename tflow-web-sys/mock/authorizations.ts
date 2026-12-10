import type { Request, Response } from 'express';
import { waitTime } from './utils';

/**
 * 用户 ↔ 角色 授权绑定记录。
 *
 * 持久化字段仅保留 userId / roleId / remark / grantedBy / grantedAt；
 * 前端展示用的 username / email / roleName / roleCode 由服务端在列表查询时
 * JOIN sys_user / sys_role 动态拼装，不在表中冗余存储。
 */
type AuthorizationRow = {
  id: number;
  userId: number;
  roleId: number;
  remark: string;
  grantedBy: number;
  grantedByName: string;
  grantedAt: string;
};

/** 列表响应行（JOIN 后的展示字段，可选） */
type AuthorizationListItem = AuthorizationRow & {
  username?: string;
  email?: string;
  roleName?: string;
  roleCode?: string;
};

/** 与 mock/users.ts 的 seed 对齐 */
const userSnapshot: Record<number, { username: string; email: string }> = {
  1: { username: 'admin', email: 'admin@tjava.local' },
  2: { username: 'user', email: 'user@tjava.local' },
  3: { username: 'zhangsan', email: 'zhangsan@tjava.local' },
  5: { username: 'wangwu', email: 'wangwu@tjava.local' },
};

/** 与 mock/roles.ts 的 seed 对齐 */
const roleSnapshot: Record<
  number,
  { roleName: string; roleCode: string }
> = {
  1: { roleName: '超级管理员', roleCode: 'super_admin' },
  2: { roleName: '普通管理员', roleCode: 'admin' },
  3: { roleName: '普通用户', roleCode: 'user' },
  4: { roleName: '访客', roleCode: 'guest' },
  5: { roleName: '审计员', roleCode: 'auditor' },
};

const seed: AuthorizationRow[] = [
  {
    id: 1,
    userId: 1,
    roleId: 1,
    remark: '系统初始授权',
    grantedBy: 1,
    grantedByName: 'system',
    grantedAt: '2026-01-01T09:00:00+08:00',
  },
  {
    id: 2,
    userId: 2,
    roleId: 3,
    remark: '默认只读',
    grantedBy: 1,
    grantedByName: 'admin',
    grantedAt: '2026-02-15T10:30:00+08:00',
  },
  {
    id: 3,
    userId: 3,
    roleId: 2,
    remark: '',
    grantedBy: 1,
    grantedByName: 'admin',
    grantedAt: '2026-03-10T14:20:00+08:00',
  },
  {
    id: 4,
    userId: 5,
    roleId: 5,
    remark: '负责日志审计',
    grantedBy: 1,
    grantedByName: 'admin',
    grantedAt: '2026-05-20T16:45:00+08:00',
  },
];

const store: AuthorizationRow[] = [...seed];

let nextId = store.reduce((max, r) => Math.max(max, r.id), 0) + 1;

/** 服务端 JOIN：list 查询时拼装展示字段 */
const enrich = (row: AuthorizationRow): AuthorizationListItem => ({
  ...row,
  username: userSnapshot[row.userId]?.username,
  email: userSnapshot[row.userId]?.email,
  roleName: roleSnapshot[row.roleId]?.roleName,
  roleCode: roleSnapshot[row.roleId]?.roleCode,
});

export default {
  /** GET /api/authorization — 分页 */
  'GET /api/authorization': async (req: Request, res: Response) => {
    await waitTime(200);
    const { page = '1', size = '10', username, roleCode } = req.query as Record<
      string,
      string
    >;
    const p = Number(page);
    const s = Number(size);

    let filtered = store;
    if (username) {
      const keyword = username.toLowerCase();
      filtered = filtered.filter(
        (r) => userSnapshot[r.userId]?.username === keyword,
      );
    }
    if (roleCode) {
      const keyword = roleCode.toLowerCase();
      filtered = filtered.filter(
        (r) => roleSnapshot[r.roleId]?.roleCode === keyword,
      );
    }

    const total = filtered.length;
    const start = (p - 1) * s;
    const list = filtered.slice(start, start + s).map(enrich);

    res.send({ success: true, data: { list, page: p, size: s, total } });
  },

  /** POST /api/authorization/grant — 批量授权 */
  'POST /api/authorization/grant': async (req: Request, res: Response) => {
    await waitTime(200);
    const { userIds, roleIds, remark } = req.body as {
      userIds?: number[];
      roleIds?: number[];
      remark?: string;
    };

    if (!Array.isArray(userIds) || userIds.length === 0) {
      res.send({
        success: false,
        errorCode: 'AUTH-400',
        errorMessage: '请至少选择一个用户',
        showType: 2,
      });
      return;
    }
    if (!Array.isArray(roleIds) || roleIds.length === 0) {
      res.send({
        success: false,
        errorCode: 'AUTH-400',
        errorMessage: '请至少选择一个角色',
        showType: 2,
      });
      return;
    }

    let created = 0;
    for (const uid of userIds) {
      for (const rid of roleIds) {
        // 去重：同一用户+角色不重复授权
        const exists = store.some(
          (r) => r.userId === uid && r.roleId === rid,
        );
        if (exists) continue;
        store.unshift({
          id: nextId++,
          userId: uid,
          roleId: rid,
          remark: remark ?? '',
          grantedBy: 1,
          grantedByName: 'admin',
          grantedAt: new Date().toISOString(),
        });
        created += 1;
      }
    }

    res.send({ success: true, data: { created } });
  },

  /** POST /api/authorization/revoke — 解除授权 */
  'POST /api/authorization/revoke': async (req: Request, res: Response) => {
    await waitTime(200);
    const { ids } = req.body as { ids?: number[] };
    if (!Array.isArray(ids) || ids.length === 0) {
      res.send({
        success: false,
        errorCode: 'AUTH-400',
        errorMessage: '请至少选择一条授权',
        showType: 2,
      });
      return;
    }
    let removed = 0;
    for (const id of ids) {
      const idx = store.findIndex((r) => r.id === id);
      if (idx >= 0) {
        store.splice(idx, 1);
        removed += 1;
      }
    }
    res.send({ success: true, data: { removed } });
  },
};
