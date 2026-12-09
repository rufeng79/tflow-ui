// @ts-ignore
/* eslint-disable */
import { request } from '@umijs/max';

/** 获取当前的用户 GET /api/sys-server/currentUser */
export async function currentUser(options?: { [key: string]: any }) {
  return request<{ data: User.CurrentUser }>('/api/sys-server/currentUser', {
    method: 'GET',
    ...(options || {}),
  });
}

/** 退出登录接口 POST /api/login/outLogin */
export async function outLogin(options?: { [key: string]: any }) {
  return request<Record<string, any>>('/api/sys-server/logout', {
    method: 'POST',
    ...(options || {}),
  });
}

/** 更新当前登录用户的基本信息 PUT /api/sys-server/currentUser（API.md §1.12）
 *  用户名是登录标识，不可修改；姓名 / 邮箱 / 手机号可改。 */
export async function updateCurrentUser(
  body: {
    displayName?: string;
    email?: string;
    phone?: string | null;
  },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data: User.CurrentUser }>(
    '/api/sys-server/currentUser',
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** 修改当前登录用户的密码 PUT /api/sys-server/currentUser/password（API.md §1.13） */
export async function changeCurrentUserPassword(
  body: { oldPassword: string; newPassword: string },
  options?: { [key: string]: any },
) {
  return request<{ success: boolean; data: null }>(
    '/api/sys-server/currentUser/password',
    {
      method: 'PUT',
      data: body,
      ...(options || {}),
    },
  );
}

/** 登录接口 POST /api/login */
export async function login(
  body: User.LoginParams,
  options?: { [key: string]: any },
) {

  const formData = new URLSearchParams();
  Object.entries(body).forEach(([key, val]) => {
    formData.append(key, String(val));
  });

  return request('/api/auth-server/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    data: formData,
    ...(options || {}),
  });
}

/** 1.11 Refresh Token 续签 PUT /api/sys-server/refreshToken
 *
 * 浏览器会通过 cookie（path=/api/sys-server/refreshToken 的 refresh_token）自动带上；
 * 也可通过 `options.headers['X-RefreshToken']` 显式传入（移动端常用）。
 * 服务端响应同时 Set-Cookie 写入新的 access_token / refresh_token。
 */
export async function refreshToken(options?: { [key: string]: any }) {
  return request<{ data: User.RefreshTokenResponse }>('/api/sys-server/refreshToken', {
    method: 'PUT',
    ...(options || {}),
    skipErrorHandler: true
  });
}