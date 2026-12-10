import { request } from '@umijs/max';

/**
 * 扫码登录（PC 端）— 对应 docs/API.md §1.5~1.7、§1.10
 *
 * 流程：
 *   1. generateQrTicket()           → 1.6 拿 ticket
 *   2. 拼成 `tjava://scancode?ticket={ticket}` 渲染成 QR
 *   3. pollQrStatus(ticket) 每 2s    → 1.7 推 WAITING → SCANNED → CONFIRMED
 *   4. status === CONFIRMED 时
 *      exchangeAuthCode(authCode)    → 1.10 服务端 Set-Cookie: JSESSIONID
 *
 * 1.8 / 1.9 由移动端仓库实现，本仓库不调用。
 */

/** 1.6 生成扫码登录 ticket */
export async function generateQrTicket(): Promise<User.QrTicketPayload> {
  const res = await request<{ data: User.QrTicketPayload }>('/api/qr/generate', {
    method: 'POST',
  });
  return res.data;
}

/** 1.7 轮询扫码登录状态 */
export async function pollQrStatus(ticket: string): Promise<User.QrStatusResponse> {
  const res = await request<{ data: User.QrStatusResponse }>(
    `/api/qr/${encodeURIComponent(ticket)}/status`,
  );
  return res.data;
}

/** 1.10 用 authCode 兑换登录态（服务端 Set-Cookie: JSESSIONID，不需要返回值） */
export async function exchangeAuthCode(authCode: string): Promise<void> {
  await request(`/api/login/qr-code?authCode=${encodeURIComponent(authCode)}`, {
    method: 'POST',
  });
}