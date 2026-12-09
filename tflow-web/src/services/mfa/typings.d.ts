// @ts-ignore
/* eslint-disable */

declare namespace Mfa {
  /** 当前支持的 MFA 因子类型。前端按这三种固定渲染列表。 */
  type FactorType = 'TOTP' | 'EMAIL' | 'PHONE';

  /**
   * MFA 因子（GET /api/mfa-server/factors 响应中的 data 元素）。
   *
   * 该接口只返回当前用户已启用（status=1）的因子；
   * 若某种类型不在响应里，则该类型视为「未绑定」。
   */
  type Factor = {
    id: number;
    factorType: FactorType;
    /** 因子展示名（如 "iPhone 15"、"邮箱验证码"） */
    factorName: string;
    /** EMAIL/PHONE 时为目标邮箱/手机号；TOTP 时为 Authenticator 设备名 */
    target?: string;
    enrolledAt?: string;
    lastUsedAt?: string;
    createTime: string;
    updateTime: string;
  };

  /** 绑定入口：POST /api/mfa-server/enroll 响应 data */
  type EnrollStart = {
    /** 待激活的因子记录 id；verify 时回传 */
    factorId: number;
    factorType: FactorType;
    /** 邮箱 / 手机号（实际收到验证码的目标）；TOTP 时为 'Authenticator' */
    target?: string;
    /** Base32 共享密钥（TOTP 专用，用户可手动录入 Authenticator） */
    secret?: string;
    /** otpauth://totp/... URI（TOTP 专用，供 qrcode.react 渲染） */
    otpauthUri?: string;
    /** 演示环境：EMAIL/PHONE 时返回「已发送」的验证码，生产环境不应返回 */
    devCode?: string;
  };

  /** 绑定激活：POST /api/mfa-server/enroll/verify 请求体 */
  type EnrollVerifyPayload = {
    factorId: number;
    /** 用户在 Authenticator / 邮箱 / 短信中看到的 6 位码 */
    code: string;
  };

  /** 解绑发送验证码：POST /api/mfa-server/unbind/send-code 响应 data */
  type UnbindSendCode = {
    factorType: FactorType;
    /** 验证码发送目标邮箱 / 手机号；TOTP 时为 'Authenticator' */
    sentTo: string;
    /** 演示环境返回，方便前端在 UI 上展示（生产环境不应返回） */
    devCode?: string;
  };

  /** 解绑确认：POST /api/mfa-server/unbind 请求体 */
  type UnbindConfirmPayload = {
    factorType: FactorType;
    code: string;
  };

  /** 登录二步校验：POST /api/auth-server/oauth2/mfa/totp/verify 请求体（API.md §15.1）
   *
   * 同一端点承担两种用途：
   *  - `enroll=false`（默认）：用户已绑定 TOTP 时提交 BOUND 因子 ID + 6 位动态码
   *  - `enroll=true`：用户未绑定 TOTP 时，先调 §14.2 enroll 拿到 PENDING factorId，再以 enroll=true
   *    把"激活 + 二次校验"合并为一次调用 */
  type LoginVerifyPayload = {
    /** 因子主键。`enroll=true` 时来自 §14.2 enroll（PENDING 因子）；`enroll=false` 时来自 §14.1 factors（BOUND 因子） */
    factorId: number;
    /** Authenticator 当前 6 位动态码 */
    code: string;
    /** 标识此次 verify 是否为 enroll 流程。`true` = 把 PENDING 因子激活并写入 TOTP_VERIFIED；`false` = 仅校验已有 BOUND 因子 */
    enroll?: boolean;
  };
}
