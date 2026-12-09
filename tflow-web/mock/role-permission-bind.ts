import type { Request, Response } from 'express';
import { waitTime } from './utils';

type PermissionItem = {
  id: number;
  bizFunctionId: number;
  permissionName: string;
  permissionCode: string;
  resourceType: 'menu' | 'button' | 'api' | 'data';
};

/** 全部权限（与 mock/permissions.ts seed 对齐） */
const allPermissions: Record<number, PermissionItem> = {
  1: {
    id: 1,
    bizFunctionId: 1,
    permissionName: '查看用户',
    permissionCode: 'user:read',
    resourceType: 'menu',
  },
  2: {
    id: 2,
    bizFunctionId: 1,
    permissionName: '编辑用户',
    permissionCode: 'user:update',
    resourceType: 'button',
  },
  3: {
    id: 3,
    bizFunctionId: 2,
    permissionName: '删除用户',
    permissionCode: 'user:delete',
    resourceType: 'button',
  },
  4: {
    id: 4,
    bizFunctionId: 1,
    permissionName: '用户接口',
    permissionCode: 'GET /api/users',
    resourceType: 'api',
  },
  5: {
    id: 5,
    bizFunctionId: 3,
    permissionName: '文章发布',
    permissionCode: 'article:publish',
    resourceType: 'button',
  },
  6: {
    id: 6,
    bizFunctionId: 5,
    permissionName: '本部门数据',
    permissionCode: 'data:dept',
    resourceType: 'data',
  },
};

/** 角色-权限绑定存储：roleId -> permissionIds（与 mock/roles.ts 的 id 对齐） */
const rolePermissionMap: Record<number, number[]> = {
  1: [1, 2],
  2: [4],
};

export default {
  /** GET /api/role-permission?roleId= */
  'GET /api/role-permission': async (req: Request, res: Response) => {
    await waitTime(150);
    const { roleId } = req.query as { roleId?: string };
    const id = roleId ? Number(roleId) : 0;
    if (!id) {
      res.send({
        success: true,
        data: { roleId: 0, permissions: [] },
      });
      return;
    }
    const ids = rolePermissionMap[id] ?? [];
    const permissions = ids
      .map((pid) => allPermissions[pid])
      .filter(Boolean)
      .map((p) => ({
        permissionId: p.id,
        permissionName: p.permissionName,
        permissionCode: p.permissionCode,
        permissionType: p.resourceType,
        bizFunctionId: p.bizFunctionId,
      }));
    res.send({
      success: true,
      data: { roleId: id, permissions },
    });
  },

  /** POST /api/role-permission — 覆盖式保存 */
  'POST /api/role-permission': async (req: Request, res: Response) => {
    await waitTime(150);
    const { roleId, permissionIds } = req.body as {
      roleId: number;
      permissionIds: number[];
    };
    const known = (permissionIds ?? []).filter((pid) => !!allPermissions[pid]);
    rolePermissionMap[roleId] = known;
    res.send({ success: true, data: { saved: known.length } });
  },
};
