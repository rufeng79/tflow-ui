/**
 * 人员与组织
 *
 * 转办 / 代办要选人，和 Web 端审批页用同一套接口：
 *   GET /api/sys-server/users?displayName=xxx&deptId=&page=&size=
 *   GET /api/sys-server/depts       部门树（左侧筛选）
 *
 * 移动端不做岗位维度，只保留「关键字 + 部门」，够选到人。
 */

import { request } from './request';
import type { PageData, SysDeptNode, SysUser } from './types';

/** 用户列表：displayName 后端是 like 匹配，输入姓名片段即可 */
export function listUsers(params: {
  page?: number;
  size?: number;
  displayName?: string;
  deptId?: number | null;
}): Promise<PageData<SysUser>> {
  return request<PageData<SysUser>>({
    url: '/api/sys-server/users',
    params: { ...params },
  });
}

/** 部门树 */
export function listDeptTree(): Promise<SysDeptNode[]> {
  return request<SysDeptNode[]>({ url: '/api/sys-server/depts' });
}
