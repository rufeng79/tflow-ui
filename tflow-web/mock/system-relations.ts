import type { Request, Response } from 'express';
import { waitTime } from './utils';
import {
  findPermission,
  findPosition,
  findRole,
  findUser,
  nextPositionRoleId,
  nextRolePermId,
  nextUserExtraRoleId,
  nextUserPositionId,
  positionRoleStore,
  rolePermStore,
  userExtraRoleStore,
  userPositionStore,
} from './system-data';

const error = (res: Response, code: string, msg: string) => {
  res.send({ success: false, errorCode: code, errorMessage: msg, showType: 2 });
};

const now = () => new Date().toISOString();

export default {
  // ─────────────────── 用户-职务 user_position ───────────────────

  /** GET /api/sys-server/user-positions?userId= — 用户持有的职务 */
  'GET /api/sys-server/user-positions': async (req: Request, res: Response) => {
    await waitTime(200);
    const { userId } = req.query as { userId?: string };
    const id = userId ? Number(userId) : 0;
    const list = userPositionStore
      .filter((up) => up.userId === id)
      .map((up) => {
        const pos = findPosition(up.positionId);
        return {
          ...up,
          posName: pos?.posName ?? '-',
          posCode: pos?.posCode ?? '-',
        };
      });
    res.send({ success: true, data: list });
  },

  /** POST /api/sys-server/user-position — 分配职务 */
  'POST /api/sys-server/user-position': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as {
      userId?: number;
      positionId?: number;
      startAt?: string;
      endAt?: string | null;
      status?: number;
    };
    if (!body.userId || !findUser(body.userId)) {
      error(res, 'USER-POSITION-400', '用户不存在');
      return;
    }
    if (!body.positionId || !findPosition(body.positionId)) {
      error(res, 'USER-POSITION-400', '职务不存在');
      return;
    }
    if (
      userPositionStore.some(
        (up) => up.userId === body.userId && up.positionId === body.positionId,
      )
    ) {
      error(res, 'USER-POSITION-409', '该用户已拥有此职务');
      return;
    }
    const row = {
      id: nextUserPositionId(),
      userId: body.userId,
      positionId: body.positionId,
      startAt: body.startAt ?? now(),
      endAt: body.endAt ?? null,
      status: body.status ?? 1,
    };
    userPositionStore.push(row);
    res.send({ success: true, data: row });
  },

  /** PUT /api/sys-server/user-position/:id — 更新任职状态 / 离任日期 */
  'PUT /api/sys-server/user-position/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = userPositionStore.findIndex((up) => up.id === id);
    if (idx < 0) {
      error(res, 'USER-POSITION-404', '任职记录不存在');
      return;
    }
    const body = req.body as {
      startAt?: string;
      endAt?: string | null;
      status?: number;
    };
    userPositionStore[idx] = { ...userPositionStore[idx], ...body, id };
    res.send({ success: true, data: userPositionStore[idx] });
  },

  /** DELETE /api/sys-server/user-position/:id — 取消职务 */
  'DELETE /api/sys-server/user-position/:id': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = userPositionStore.findIndex((up) => up.id === id);
    if (idx < 0) {
      error(res, 'USER-POSITION-404', '任职记录不存在');
      return;
    }
    const [removed] = userPositionStore.splice(idx, 1);
    res.send({ success: true, data: removed });
  },

  // ─────────────────── 职务-角色 position_role ───────────────────

  /** GET /api/sys-server/position-roles?positionId= — 职务拥有的角色 */
  'GET /api/sys-server/position-roles': async (req: Request, res: Response) => {
    await waitTime(200);
    const { positionId } = req.query as { positionId?: string };
    const id = positionId ? Number(positionId) : 0;
    const list = positionRoleStore
      .filter((pr) => pr.positionId === id)
      .map((pr) => {
        const role = findRole(pr.roleId);
        return {
          ...pr,
          roleName: role?.roleName ?? '-',
          roleCode: role?.roleCode ?? '-',
          remark: role?.remark ?? '',
        };
      });
    res.send({ success: true, data: list });
  },

  /** POST /api/sys-server/position-role — 给职务分配角色 */
  'POST /api/sys-server/position-role': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as { positionId?: number; roleId?: number };
    if (!body.positionId || !findPosition(body.positionId)) {
      error(res, 'POSITION-ROLE-400', '职务不存在');
      return;
    }
    if (!body.roleId || !findRole(body.roleId)) {
      error(res, 'POSITION-ROLE-400', '角色不存在');
      return;
    }
    if (
      positionRoleStore.some(
        (pr) => pr.positionId === body.positionId && pr.roleId === body.roleId,
      )
    ) {
      error(res, 'POSITION-ROLE-409', '该职务已拥有此角色');
      return;
    }
    const row = {
      id: nextPositionRoleId(),
      positionId: body.positionId,
      roleId: body.roleId,
    };
    positionRoleStore.push(row);
    res.send({ success: true, data: row });
  },

  /** DELETE /api/sys-server/position-role/:id — 移除职务上的角色 */
  'DELETE /api/sys-server/position-role/:id': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = positionRoleStore.findIndex((pr) => pr.id === id);
    if (idx < 0) {
      error(res, 'POSITION-ROLE-404', '绑定记录不存在');
      return;
    }
    const [removed] = positionRoleStore.splice(idx, 1);
    res.send({ success: true, data: removed });
  },

  // ─────────────────── 用户-额外角色 user_extra_role ───────────────────

  /** GET /api/sys-server/user-extra-roles?userId= — 用户的额外角色 */
  'GET /api/sys-server/user-extra-roles': async (req: Request, res: Response) => {
    await waitTime(200);
    const { userId } = req.query as { userId?: string };
    const id = userId ? Number(userId) : 0;
    const list = userExtraRoleStore
      .filter((ur) => ur.userId === id)
      .map((ur) => {
        const role = findRole(ur.roleId);
        return {
          ...ur,
          roleName: role?.roleName ?? '-',
          roleCode: role?.roleCode ?? '-',
          remark: role?.remark ?? '',
        };
      });
    res.send({ success: true, data: list });
  },

  /** POST /api/sys-server/user-extra-role — 给用户加额外角色 */
  'POST /api/sys-server/user-extra-role': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as {
      userId?: number;
      roleId?: number;
      expireAt?: string | null;
    };
    if (!body.userId || !findUser(body.userId)) {
      error(res, 'USER-EXTRA-ROLE-400', '用户不存在');
      return;
    }
    if (!body.roleId || !findRole(body.roleId)) {
      error(res, 'USER-EXTRA-ROLE-400', '角色不存在');
      return;
    }
    if (
      userExtraRoleStore.some(
        (ur) => ur.userId === body.userId && ur.roleId === body.roleId,
      )
    ) {
      error(res, 'USER-EXTRA-ROLE-409', '该用户已拥有此额外角色');
      return;
    }
    const row = {
      id: nextUserExtraRoleId(),
      userId: body.userId,
      roleId: body.roleId,
      expireAt: body.expireAt ?? null,
    };
    userExtraRoleStore.push(row);
    res.send({ success: true, data: row });
  },

  /** PUT /api/sys-server/user-extra-role/:id — 修改额外角色过期时间 */
  'PUT /api/sys-server/user-extra-role/:id': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = userExtraRoleStore.findIndex((ur) => ur.id === id);
    if (idx < 0) {
      error(res, 'USER-EXTRA-ROLE-404', '绑定记录不存在');
      return;
    }
    const body = req.body as { expireAt?: string | null };
    userExtraRoleStore[idx] = { ...userExtraRoleStore[idx], ...body, id };
    res.send({ success: true, data: userExtraRoleStore[idx] });
  },

  /** DELETE /api/sys-server/user-extra-role/:id — 移除额外角色 */
  'DELETE /api/sys-server/user-extra-role/:id': async (
    req: Request,
    res: Response,
  ) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = userExtraRoleStore.findIndex((ur) => ur.id === id);
    if (idx < 0) {
      error(res, 'USER-EXTRA-ROLE-404', '绑定记录不存在');
      return;
    }
    const [removed] = userExtraRoleStore.splice(idx, 1);
    res.send({ success: true, data: removed });
  },

  // ─────────────────── 角色-权限 role_perm ───────────────────

  /** GET /api/sys-server/role-perms?roleId= — 角色拥有的权限 */
  'GET /api/sys-server/role-perms': async (req: Request, res: Response) => {
    await waitTime(200);
    const { roleId } = req.query as { roleId?: string };
    const id = roleId ? Number(roleId) : 0;
    const list = rolePermStore
      .filter((rp) => rp.roleId === id)
      .map((rp) => {
        const perm = findPermission(rp.permId);
        return {
          ...rp,
          permCode: perm?.permCode ?? '-',
          permName: perm?.permName ?? '-',
          permType: perm?.permType ?? 'menu',
        };
      });
    res.send({ success: true, data: list });
  },

  /** POST /api/sys-server/role-perm — 给角色分配权限 */
  'POST /api/sys-server/role-perm': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as { roleId?: number; permId?: number };
    if (!body.roleId || !findRole(body.roleId)) {
      error(res, 'ROLE-PERM-400', '角色不存在');
      return;
    }
    if (!body.permId || !findPermission(body.permId)) {
      error(res, 'ROLE-PERM-400', '权限不存在');
      return;
    }
    if (
      rolePermStore.some(
        (rp) => rp.roleId === body.roleId && rp.permId === body.permId,
      )
    ) {
      error(res, 'ROLE-PERM-409', '该角色已拥有此权限');
      return;
    }
    const row = {
      id: nextRolePermId(),
      roleId: body.roleId,
      permId: body.permId,
    };
    rolePermStore.push(row);
    res.send({ success: true, data: row });
  },

  /** DELETE /api/sys-server/role-perm/:id — 移除角色的权限 */
  'DELETE /api/sys-server/role-perm/:id': async (req: Request, res: Response) => {
    await waitTime(200);
    const id = Number(req.params.id);
    const idx = rolePermStore.findIndex((rp) => rp.id === id);
    if (idx < 0) {
      error(res, 'ROLE-PERM-404', '绑定记录不存在');
      return;
    }
    const [removed] = rolePermStore.splice(idx, 1);
    res.send({ success: true, data: removed });
  },

  /**
   * PUT /api/sys-server/role-perm — 批量保存角色权限（覆盖式同步）。
   *
   * permIds 就是保存后该角色应拥有的权限全集：
   * 多余的绑定删掉，缺失的绑定补上。
   */
  'PUT /api/sys-server/role-perm': async (req: Request, res: Response) => {
    await waitTime(200);
    const body = req.body as { roleId?: number; permIds?: number[] };
    if (!body.roleId || !findRole(body.roleId)) {
      error(res, 'ROLE-PERM-400', '角色不存在');
      return;
    }
    const permIds = body.permIds ?? [];
    if (permIds.some((permId) => !findPermission(permId))) {
      error(res, 'ROLE-PERM-400', '权限不存在');
      return;
    }
    // 删掉不在目标集合里的绑定
    for (let i = rolePermStore.length - 1; i >= 0; i -= 1) {
      const rp = rolePermStore[i];
      if (rp.roleId === body.roleId && !permIds.includes(rp.permId)) {
        rolePermStore.splice(i, 1);
      }
    }
    // 补上缺失的绑定
    const owned = new Set(
      rolePermStore
        .filter((rp) => rp.roleId === body.roleId)
        .map((rp) => rp.permId),
    );
    for (const permId of permIds) {
      if (owned.has(permId)) continue;
      rolePermStore.push({ id: nextRolePermId(), roleId: body.roleId, permId });
      owned.add(permId);
    }
    const list = rolePermStore
      .filter((rp) => rp.roleId === body.roleId)
      .map((rp) => {
        const perm = findPermission(rp.permId);
        return {
          ...rp,
          permCode: perm?.permCode ?? '-',
          permName: perm?.permName ?? '-',
          permType: perm?.permType ?? 'menu',
        };
      });
    res.send({ success: true, data: list });
  },
};
