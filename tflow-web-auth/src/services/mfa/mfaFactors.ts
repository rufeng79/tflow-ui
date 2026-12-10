import { request } from '@umijs/max';

/** 列出当前用户已绑定的 MFA 因子 GET /api/mfa-server/factors
 *  接口只返回 status=1 的因子；某类型不在响应里即为「未绑定」。 */
export async function listFactors(options?: { [key: string]: any }) {
  return request<{ data: Mfa.Factor[] }>('/api/mfa-server/factors', {
    method: 'GET',
    ...(options || {}),
  });
}

/** 发起绑定 POST /api/mfa-server/enroll
 *  TOTP → 返回 secret + 二维码 URI
 *  EMAIL / PHONE → 自动以用户邮箱/手机为目标发送验证码（mock 直接返回 devCode） */
export async function startEnroll(
  body: { type: Mfa.FactorType; target?: string },
  options?: { [key: string]: any },
) {
  return request<{ data: Mfa.EnrollStart }>('/api/mfa-server/enroll', {
    method: 'POST',
    data: body,
    ...(options || {}),
  });
}

/** 校验 6 位码完成绑定 POST /api/mfa-server/enroll/verify */
export async function verifyEnroll(
  body: Mfa.EnrollVerifyPayload,
  options?: { [key: string]: any },
) {
  return request<{ data: Mfa.Factor }>('/api/mfa-server/enroll/verify', {
    method: 'POST',
    data: body,
    ...(options || {}),
  });
}

/** 解绑前发送验证码 POST /api/mfa-server/unbind/send-code */
export async function unbindSendCode(
  body: { type: Mfa.FactorType },
  options?: { [key: string]: any },
) {
  return request<{ data: Mfa.UnbindSendCode }>('/api/mfa-server/unbind/send-code', {
    method: 'POST',
    data: body,
    ...(options || {}),
  });
}

/** 校验验证码并删除该类型已绑定因子 POST /api/mfa-server/unbind */
export async function unbind(
  body: Mfa.UnbindConfirmPayload,
  options?: { [key: string]: any },
) {
  return request<{ data: { factorType: Mfa.FactorType; removedId: number } }>(
    '/api/mfa-server/unbind',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}

/** 管理员查询指定用户已绑定的 MFA 因子（用户管理 → 解绑 MFA 弹框的候选项） */
export async function adminListMfaFactors(
  userId: number,
  options?: { [key: string]: any },
) {
  return request<{ data: Mfa.Factor[] }>(
    `/api/mfa-server/admin/users/${userId}/factors`,
    {
      method: 'GET',
      ...(options || {}),
    },
  );
}

/** 管理员解绑指定用户的 MFA（用户管理 → 更多 → 解绑 MFA）
 *  传 factorId 时只解绑弹框选中的因子；不传则解绑全部。无需动态码。 */
export async function adminUnbindMfa(
  userId: number,
  factorId?: number,
  options?: { [key: string]: any },
) {
  return request<{
    success: boolean;
    data: { userId: number; removedCount: number };
  }>(`/api/mfa-server/admin/users/${userId}/factors`, {
    method: 'DELETE',
    params: factorId === undefined ? undefined : { factorId },
    ...(options || {}),
  });
}

/** 15.1 二次校验 TOTP POST /api/auth-server/oauth2/mfa/totp/verify
 *
 * 同一端点承担两种用途（API.md §15.1）：
 *  - `enroll=false`（默认）：用户已绑定 TOTP 时提交 BOUND factorId + 6 位动态码，仅校验。
 *  - `enroll=true`：用户未绑定 TOTP 时，先调 §15.2 enroll 拿到 PENDING factorId，
 *    再以 enroll=true 把"激活 + 二次校验"合并为一次调用。
 *
 * 前提：调用前已先 POST /api/login 通过用户名密码，后端把 pending-login 状态写入会话。
 * 成功返回 { success: true, data: redirectUrl } —— data 为 SavedRequest URL（无 SavedRequest 时为空串），
 * 与 §1.3 登录成功响应同形。前端拿到后 `window.location.href = data || '/'`。 */
export async function verifyLoginTotp(
  body: Mfa.LoginVerifyPayload,
  options?: { [key: string]: any },
) {
  return request<{ data: string }>('/api/auth-server/oauth2/mfa/totp/verify', {
    method: 'POST',
    data: body,
    ...(options || {}),
  });
}

/** 15.2 登录流程代理因子绑定 POST /api/auth-server/oauth2/mfa/factors/enroll
 *
 * 仅用于 OAuth2 授权链路（[§15 OAuth2 授权 + MFA 强制](#15-oauth2-授权--mfa-强制-apioauth2)）：
 * /api/login 返回 MFA-TOTP-SETUP-REQUIRED 时，前端调本端点拿到 PENDING factorId + secret
 * + otpauthUri，渲染二维码后调 §15.1 (enroll=true) 完成绑定 + 二次校验合一。
 *
 * 与 §14.2 POST /api/mfa-server/enroll 行为一致；§15.2 把所有 OAuth2 链路上的 MFA 端点
 * 集中在 /api/auth-server/oauth2/mfa/** 命名空间下，便于网关层 / 前端拦截器统一处理。 */
export async function startLoginEnroll(
  body: { type: Mfa.FactorType; target?: string },
  options?: { [key: string]: any },
) {
  return request<{ data: Mfa.EnrollStart }>(
    '/api/auth-server/oauth2/mfa/factors/enroll',
    {
      method: 'POST',
      data: body,
      ...(options || {}),
    },
  );
}
