import { clearToken, getToken, request, setToken } from './request';
import type { CurrentUser, MobileLoginResult } from './types';

/**
 * 移动端登录
 *
 * ⚠️ 后端待实现：POST /api/auth-server/mobile/login
 *
 * 现有 POST /api/auth-server/login 是 Spring Security formLogin：
 * 登录成功后只把 Authentication 写进 HttpSession，返回 MFA 状态码，
 * token 要再走一次 /oauth2/authorize 授权码链、通过 Set-Cookie 下发。
 * H5 跨域部署时这条路不通（也是小程序走不通的原因），需要一个
 * 「从响应体直接返回 token」的端点。
 */
export async function login(params: {
  username: string;
  password: string;
  tenantCode?: string;
  /** 已绑定 TOTP 的用户必填；服务端返回 MFA-TOTP-REQUIRED 时提示用户补输 */
  totpCode?: string;
}): Promise<MobileLoginResult> {
  const result = await request<MobileLoginResult>({
    url: '/api/auth-server/mobile/login',
    method: 'POST',
    data: params,
    auth: false,
  });
  setToken(result.access_token, result.refresh_token);
  return result;
}

export async function getCurrentUser(): Promise<CurrentUser> {
  return request<CurrentUser>({ url: '/api/sys-server/currentUser' });
}

export function isLoggedIn(): boolean {
  return Boolean(getToken());
}

export function logout(): void {
  clearToken();
}
