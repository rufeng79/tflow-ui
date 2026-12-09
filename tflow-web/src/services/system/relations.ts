// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

// ─────────────────── 用户-岗位 user_post ───────────────────

/** GET /api/sys-server/user-posts?userId= */
export async function listUserPosts(
  userId: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.UserPost[] }>(
    '/api/sys-server/user-posts',
    {
      method: 'GET',
      params: { userId },
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/user-post — 给用户分配岗位 */
export async function createUserPost(
  body: {
    userId: number;
    postId: number;
    startAt?: string;
    endAt?: string | null;
    status?: number;
    /** 设为默认岗位（后台口径，不改变用户当前登录岗位） */
    isDefault?: boolean;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.UserPost }>(
    '/api/sys-server/user-post',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** PUT /api/sys-server/user-post/:id/default — 设为默认岗位 */
export async function setDefaultUserPost(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.UserPost }>(
    `/api/sys-server/user-post/${id}/default`,
    {
      method: 'PUT',
      ...(options || {}),
    },
  );
}

/** GET /api/sys-server/currentUser/posts — 当前登录用户的在岗岗位 */
export async function listMyPosts(options?: { [key: string]: any }) {
  return request<{ success: boolean; data?: Sys.UserPost[] }>(
    '/api/sys-server/currentUser/posts',
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/**
 * PUT /api/sys-server/currentUser/current-post — 切换自己当前的登录岗位
 *
 * 只改 `user_post.is_current`，默认岗位不受影响。调用成功后必须再
 * `refreshToken()` 换一张 token，新的 token 才会带上新岗位的部门 / 公司 / 岗位角色。
 */
export async function switchCurrentPost(
  postId: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.UserPost }>(
    '/api/sys-server/currentUser/current-post',
    {
      method: 'PUT',
      data: { postId },
      ...(options || {}),
    },
  );
}

/** PUT /api/sys-server/user-post/:id — 更新任职记录 */
export async function updateUserPost(
  id: number,
  body: { startAt?: string; endAt?: string | null; status?: number },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.UserPost }>(
    `/api/sys-server/user-post/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/user-post/:id — 取消岗位 */
export async function deleteUserPost(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.UserPost }>(
    `/api/sys-server/user-post/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

// ─────────────────── 岗位-角色 post_role ───────────────────

/** GET /api/sys-server/post-roles?postId= */
export async function listPostRoles(
  postId: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.PostRole[] }>(
    '/api/sys-server/post-roles',
    {
      method: 'GET',
      params: { postId },
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/post-role — 给岗位绑定角色 */
export async function createPostRole(
  body: {
    postId: number;
    roleId: number;
    /** 不传按 SELF（仅本人） */
    dataScope?: string;
    /** 部门，选填；填了就在范围基础上再限定 */
    dataScopeDeptIds?: number[];
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.PostRole }>(
    '/api/sys-server/post-role',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** PUT /api/sys-server/post-role/:id — 修改这条绑定的数据权限范围 */
export async function updatePostRole(
  id: number,
  body: { dataScope: string; dataScopeDeptIds?: number[] },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.PostRole }>(
    `/api/sys-server/post-role/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/post-role/:id — 解除绑定 */
export async function deletePostRole(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.PostRole }>(
    `/api/sys-server/post-role/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

// ─────────────────── 用户-额外角色 user_extra_role ───────────────────

/** GET /api/sys-server/user-extra-roles?userId= */
export async function listUserExtraRoles(
  userId: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.UserExtraRole[] }>(
    '/api/sys-server/user-extra-roles',
    {
      method: 'GET',
      params: { userId },
      ...(options || {}),
    },
  );
}

/** POST /api/sys-server/user-extra-role */
export async function createUserExtraRole(
  body: {
    userId: number;
    /** 授权岗位，必填 */
    postId: number;
    roleId: number;
    /** 不传表示不覆盖，沿用该角色在 post_role 上的配置 */
    dataScope?: string | null;
    dataScopeDeptIds?: number[];
    expireAt?: string | null;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.UserExtraRole }>(
    '/api/sys-server/user-extra-role',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** PUT /api/sys-server/user-extra-role/:id */
export async function updateUserExtraRole(
  id: number,
  body: {
    postId?: number;
    /** 传 null 表示取消覆盖 */
    dataScope?: string | null;
    dataScopeDeptIds?: number[];
    expireAt?: string | null;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.UserExtraRole }>(
    `/api/sys-server/user-extra-role/${id}`,
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** DELETE /api/sys-server/user-extra-role/:id */
export async function deleteUserExtraRole(
  id: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.UserExtraRole }>(
    `/api/sys-server/user-extra-role/${id}`,
    {
      method: 'DELETE',
      ...(options || {}),
    },
  );
}

// ─────────────────── 角色-权限 role_perm ───────────────────

/** GET /api/sys-server/role-perms?roleId= */
export async function listRolePerms(
  roleId: number,
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.RolePerm[] }>(
    '/api/sys-server/role-perms',
    {
      method: 'GET',
      params: { roleId },
      ...(options || {}),
    },
  );
}

/**
 * PUT /api/sys-server/role-perm — 批量保存角色权限。
 *
 * 覆盖式同步：`permIds` 就是保存后该角色应拥有的权限全集，
 * 服务端删掉多余的绑定、补上缺失的绑定。
 */
export async function saveRolePerms(
  body: { roleId: number; permIds: number[] },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data?: Sys.RolePerm[] }>(
    '/api/sys-server/role-perm',
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}
